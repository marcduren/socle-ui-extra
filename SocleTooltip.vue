<!--
  SocleTooltip.vue
  Infobulle : courte description textuelle d'un élément, affichée au survol et au focus clavier.
  Prérequis : Vue >= 3.5 (useId), Tailwind CSS v4, socle-ui (tokens de couleur).

    <SocleTooltip text="Supprimer la ligne" label>
      <template #trigger="{ props }">
        <button v-bind="props" type="button"><IconTrash aria-hidden="true" /></button>
      </template>
    </SocleTooltip>

  Pour un simple texte, la directive v-tooltip (tooltip.ts) évite le slot `trigger`.

  - API Popover : `popover="hint"` (top layer ; n'interfère pas avec les popovers « auto »
    ouverts, comme un SoclePopover) ; repli sur `popover="manual"` si le navigateur l'ignore.
  - CSS Anchor Positioning : `position-area`, `position-try-fallbacks` (retournement quand la
    place manque), `position-visibility` (masquée si le déclencheur sort de la vue).
  - Requêtes de conteneur ancré : la flèche suit le retournement.
  - WCAG 1.4.13 (contenu au survol ou au focus) : fermeture par Échap sans déplacer le
    pointeur ni le focus ; le pointeur peut passer sur l'infobulle sans qu'elle disparaisse ;
    elle reste affichée tant que le pointeur ou le focus est là.

  - Slot `trigger` : reçoit `props` à lier sur le déclencheur (v-bind), et `open`.
  - text / slot par défaut : contenu de l'infobulle (texte seul, rien d'interactif).
  - label       : l'infobulle donne son nom au déclencheur (bouton-icône) au lieu de le décrire.
  - placement   : côté du déclencheur où elle s'affiche ; delay / hideDelay en ms.
  - v-model     : affichée / masquée (facultatif).
  - class/style : appliqués à l'infobulle.
-->
<script lang="ts">
/*
  Requêtes de conteneur ancré : la flèche suit le retournement de l'infobulle.
  Hors de tailwind.css car les minifieurs CSS (Lightning CSS, utilisé par Vite) ne
  connaissent pas encore `anchored(…)`. Injectées une seule fois, si le navigateur les comprend.
*/
const anchoredCss = `
  @container anchored(fallback: flip-block) { .socle-tooltip-arrow { --_fy: 1; } }
  @container anchored(fallback: flip-inline) { .socle-tooltip-arrow { --_fx: 1; } }
`

let anchoredInstalled = false

function installAnchoredCss() {
  if (anchoredInstalled || typeof document === 'undefined') return
  anchoredInstalled = true
  if (!CSS.supports('container-type', 'anchored')) return
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(anchoredCss)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
}

/** `popover="hint"` est-il reconnu ? Sinon la propriété renvoie "manual". */
function supportsHint() {
  const el = document.createElement('div')
  el.setAttribute('popover', 'hint')
  return el.popover === 'hint'
}

/** Une seule infobulle à la fois : fonction de fermeture de celle qui est affichée. */
let current: (() => void) | null = null
/** Fermeture de la dernière infobulle : juste après, la suivante s'affiche sans délai. */
let lastHiddenAt = 0
const WARM_DELAY = 300
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

/** Props du slot `trigger`, à lier sur le déclencheur. */
export type TooltipTriggerProps = {
  'aria-describedby'?: string
  'aria-labelledby'?: string
  style: Record<string, string>
  onPointerenter: (e: PointerEvent) => void
  onPointerleave: () => void
  onPointerdown: () => void
  onFocusin: (e: FocusEvent) => void
  onFocusout: () => void
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Texte de l'infobulle (ou slot par défaut). */
    text?: string
    /** L'infobulle sert de nom accessible au déclencheur (aria-labelledby), pour un bouton
     *  sans texte visible. Sinon elle le décrit (aria-describedby). */
    label?: boolean
    /** Côté du déclencheur où s'affiche l'infobulle (retournée si la place manque). */
    placement?: TooltipPlacement
    /** Petite flèche pointant vers le déclencheur. */
    arrow?: boolean
    /** Délai d'affichage, en millisecondes. */
    delay?: number
    /** Délai de masquage, en millisecondes : laisse le temps d'amener le pointeur sur l'infobulle. */
    hideDelay?: number
    /** Désactive l'infobulle, v-model compris (le lien ARIA reste en place). */
    disabled?: boolean
  }>(),
  { label: false, placement: 'top', arrow: true, delay: 400, hideDelay: 150, disabled: false },
)

const open = defineModel<boolean>({ default: false })

defineSlots<{
  trigger?(props: { props: TooltipTriggerProps; open: boolean }): unknown
  default?(): unknown
}>()

/* ---------- Identifiants ---------- */
const uid = useId()
const tooltipId = `${uid}-tooltip`
const anchorName = `--tooltip-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`

/* ---------- État ---------- */
const tooltip = ref<HTMLElement | null>(null)
const mode = ref<'hint' | 'manual'>('manual')

let hovered = false // pointeur sur le déclencheur
let tipHovered = false // pointeur sur l'infobulle
let focused = false // focus clavier dans le déclencheur
let dismissed = false // fermée par Échap ou par un clic : attend que pointeur et focus partent
let showTimer: ReturnType<typeof setTimeout> | undefined
let hideTimer: ReturnType<typeof setTimeout> | undefined

const isOpen = () => tooltip.value?.matches(':popover-open') ?? false

function clearTimers() {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
}

function show() {
  clearTimers()
  if (props.disabled) {
    open.value = false
    return
  }
  if (!tooltip.value || isOpen()) return
  if (current && current !== hide) current()
  tooltip.value.showPopover()
  current = hide
}

function hide() {
  clearTimers()
  if (isOpen()) tooltip.value?.hidePopover()
}

/** Recalcule ce qu'il faut afficher après un changement de pointeur, de focus ou de props. */
function update() {
  if (!hovered && !tipHovered && !focused) dismissed = false
  const wanted = !props.disabled && !dismissed && (hovered || tipHovered || focused)
  clearTimers()
  if (wanted && !isOpen()) {
    const wait = Date.now() - lastHiddenAt < WARM_DELAY ? 0 : props.delay
    showTimer = setTimeout(show, wait)
  } else if (!wanted && isOpen()) {
    hideTimer = setTimeout(hide, props.hideDelay)
  }
}

/* ---------- Déclencheur ---------- */
const triggerProps = computed<TooltipTriggerProps>(() => ({
  [props.label ? 'aria-labelledby' : 'aria-describedby']: tooltipId,
  style: { 'anchor-name': anchorName },
  onPointerenter(e: PointerEvent) {
    // Au toucher, le focus suffit : pas d'infobulle qui s'ouvre sous le doigt.
    if (e.pointerType === 'touch') return
    hovered = true
    update()
  },
  onPointerleave() {
    hovered = false
    update()
  },
  // Un clic sur le déclencheur masque l'infobulle jusqu'à ce que pointeur et focus partent.
  onPointerdown() {
    dismissed = true
    hide()
  },
  // Focus clavier seulement : un clic qui donne le focus ne laisse pas l'infobulle derrière lui.
  onFocusin(e: FocusEvent) {
    if (!(e.target as Element).matches(':focus-visible')) return
    focused = true
    update()
  },
  onFocusout() {
    focused = false
    update()
  },
}))

/* ---------- Infobulle ---------- */
function onTipEnter() {
  tipHovered = true
  update()
}

function onTipLeave() {
  tipHovered = false
  update()
}

/** Échap ferme l'infobulle, et seulement elle (pas la boîte de dialogue qui la contient). */
function onEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented || !isOpen()) return
  e.preventDefault()
  e.stopPropagation()
  dismissed = true
  hide()
}

/** Ouverture / fermeture, y compris native (Échap, clic extérieur en mode hint). */
function onToggle(e: Event) {
  const opened = (e as ToggleEvent).newState === 'open'
  open.value = opened
  if (opened) {
    document.addEventListener('keydown', onEscape, true)
  } else {
    document.removeEventListener('keydown', onEscape, true)
    if (current === hide) current = null
    lastHiddenAt = Date.now()
    // Fermée par le navigateur (light dismiss) alors que pointeur ou focus est encore là.
    if (hovered || tipHovered || focused) dismissed = true
  }
}

watch(open, (v) => (v ? show() : hide()), { flush: 'post' })
watch(() => props.disabled, update)

onMounted(async () => {
  installAnchoredCss()
  if (supportsHint()) {
    mode.value = 'hint'
    // Changer l'attribut `popover` ferme l'infobulle : on attend qu'il soit posé pour l'ouvrir.
    await nextTick()
  }
  if (open.value) show()
})

onBeforeUnmount(() => {
  clearTimers()
  document.removeEventListener('keydown', onEscape, true)
  if (current === hide) current = null
})

defineExpose({ show, hide })
</script>

<template>
  <slot name="trigger" :props="triggerProps" :open="open" />

  <div
    :id="tooltipId"
    ref="tooltip"
    :popover="mode"
    role="tooltip"
    :data-placement="placement"
    :data-arrow="arrow || undefined"
    class="socle-tooltip rounded-socle-sm bg-socle-tooltip px-2 py-1 text-xs text-socle-on-tooltip shadow-md"
    :style="{ '--socle-anchor': anchorName }"
    v-bind="$attrs"
    @toggle="onToggle"
    @pointerenter="onTipEnter"
    @pointerleave="onTipLeave"
  >
    <span v-if="arrow" class="socle-tooltip-arrow" aria-hidden="true" />
    <slot>{{ text }}</slot>
  </div>
</template>
