<!--
  SocleToaster.vue
  Notifications : messages courts et temporaires, empilés dans un coin de l'écran.
  Prérequis : Vue >= 3.5, Tailwind CSS v4, socle-ui (tokens de couleur).

  À monter une seule fois (en fin de composant racine, par exemple), puis appeler `toast()` :

    <SocleToaster position="bottom-right" />

    import { toast } from 'socle-ui-extra'
    toast('Modifications enregistrées', { variant: 'success' })

  - API Popover : `popover="manual"`, toujours ouvert (top layer : au-dessus du contenu et des
    popovers). Ramené au premier plan à chaque nouvelle notification. Le conteneur laisse passer
    le pointeur hors des notifications.
  - Boîte de dialogue modale : tout ce qui est hors d'elle est inerte (ni clic, ni annonce). Le
    conteneur est donc déplacé dans la boîte tant qu'elle est ouverte, puis remis à sa place.
  - Annonces : deux régions live présentes en permanence (role="status" ; role="alert" pour
    `danger`) reçoivent le texte de chaque nouvelle notification.
  - WCAG 2.2.1 (réglage du délai) : le délai est suspendu tant que le pointeur ou le focus est
    sur les notifications, et tant que l'onglet est masqué.
  - Clavier : bouton de fermeture sur chaque notification ; `Échap` ferme celle qui a le focus.
    Le focus passe à la notification suivante, ou revient là où il était avant.

  - position   : coin (ou milieu d'un bord) où s'empilent les notifications.
  - max        : nombre de notifications affichées ; au-delà, les plus anciennes sont fermées.
  - label      : nom de la région (landmark) ; closeLabel : nom du bouton de fermeture.
  - class/style : appliqués au conteneur.
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { dismissToast, toasts, type ToastItem } from './toast'

export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

// La racine du template est un <Teleport> : les attributs sont posés à la main sur le conteneur.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Coin (ou milieu d'un bord) de l'écran où s'empilent les notifications. */
    position?: ToastPosition
    /** Nombre maximal de notifications affichées ; au-delà, les plus anciennes sont fermées. */
    max?: number
    /** Nom accessible de la région des notifications. */
    label?: string
    /** Nom accessible du bouton de fermeture. */
    closeLabel?: string
  }>(),
  {
    position: 'bottom-right',
    max: 3,
    label: 'Notifications',
    closeLabel: 'Fermer la notification',
  },
)

const root = ref<HTMLElement | null>(null)

/* ---------- Annonces (régions live) ---------- */
/** Messages présents dans les régions live. Chacun y est ajouté (aria-atomic="false") : plusieurs
 *  notifications simultanées, ou deux messages identiques, sont toutes annoncées. */
const announced = ref<ToastItem[]>([])
const polite = computed(() => announced.value.filter((t) => t.variant !== 'danger'))
const assertive = computed(() => announced.value.filter((t) => t.variant === 'danger'))

/** Une fois lu, le message est retiré : il ferait doublon avec la notification affichée. */
const ANNOUNCE_DURATION = 3000
const announceTimers = new Set<ReturnType<typeof setTimeout>>()

async function announce(items: ToastItem[]) {
  await nextTick() // la région doit exister avant son contenu
  announced.value = [...announced.value, ...items]
  const timer = setTimeout(() => {
    announceTimers.delete(timer)
    announced.value = announced.value.filter((t) => !items.includes(t))
  }, ANNOUNCE_DURATION)
  announceTimers.add(timer)
}

/* ---------- Délais, suspendus au survol, au focus et onglet masqué ---------- */
type Timer = { remaining: number; start: number; handle?: ReturnType<typeof setTimeout> }
const timers = new Map<number, Timer>()

let hovered = false
let focused = false
const isPaused = () => hovered || focused || document.hidden

function start(id: number, timer: Timer) {
  timer.start = Date.now()
  timer.handle = setTimeout(() => dismissToast(id), timer.remaining)
}

function pause() {
  for (const timer of timers.values()) {
    if (timer.handle === undefined) continue
    clearTimeout(timer.handle)
    timer.handle = undefined
    timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.start))
  }
}

function resume() {
  if (isPaused()) return
  for (const [id, timer] of timers) if (timer.handle === undefined) start(id, timer)
}

function onVisibilityChange() {
  if (document.hidden) pause()
  else resume()
}

/* ---------- Premier plan ---------- */
/** Rouvre le conteneur pour le remettre au sommet du top layer.
 *  Pas quand il a le focus : le fermer le lui ferait perdre. */
function raise() {
  const el = root.value
  if (!el?.isConnected) return
  if (el.matches(':popover-open')) {
    if (el.contains(document.activeElement)) return
    el.hidePopover()
  }
  el.showPopover()
}

/* ---------- Boîte de dialogue modale ---------- */
/** Boîte modale qui accueille le conteneur ; null : il est à sa place d'origine. */
const host = shallowRef<HTMLDialogElement | null>(null)
/** Boîtes ouvertes, dans l'ordre d'ouverture : la dernière est au premier plan. */
let opened: HTMLDialogElement[] = []

function updateHost() {
  let top: HTMLDialogElement | null = null
  for (const d of document.querySelectorAll<HTMLDialogElement>('dialog:modal')) {
    if (!top || opened.indexOf(d) >= opened.indexOf(top)) top = d
  }
  host.value = top
}

/** `toggle` et `close` ne remontent pas : écoutés sur le document en phase de capture. */
function onDialogChange(e: Event) {
  const d = e.target
  if (!(d instanceof HTMLDialogElement)) return
  opened = opened.filter((o) => o !== d && o.isConnected)
  if (d.open) opened.push(d)
  updateHost()
}

/** Une boîte retirée du DOM (v-if) n'émet pas `close`, et emporterait les notifications. */
let removal: MutationObserver | undefined

watch(
  host,
  (d) => {
    removal?.disconnect()
    if (d) {
      removal = new MutationObserver(() => {
        if (!d.isConnected) updateHost()
      })
      removal.observe(document, { childList: true, subtree: true })
    }
    // Déplacé, le conteneur s'est fermé, et le pointeur ou le focus a pu le quitter sans événement.
    raise()
    hovered = root.value?.matches(':hover') ?? false
    focused = root.value?.contains(document.activeElement) ?? false
    if (isPaused()) pause()
    else resume()
  },
  { flush: 'post' },
)

/* ---------- Arrivées et départs ---------- */
/** Notifications déjà prises en charge (délai lancé, message annoncé). */
const known = new Set<number>()

function sync() {
  // Trop de notifications : les plus anciennes partent (le watcher repassera, sans effet).
  const excess = toasts.length - props.max
  for (const t of toasts.slice(0, Math.max(0, excess))) dismissToast(t.id)

  const current = new Set(toasts.map((t) => t.id))
  for (const id of known) {
    if (current.has(id)) continue
    clearTimeout(timers.get(id)?.handle)
    timers.delete(id)
    known.delete(id)
  }

  const added = toasts.filter((t) => !known.has(t.id))
  for (const item of added) {
    known.add(item.id)
    if (item.duration > 0) {
      const timer: Timer = { remaining: item.duration, start: 0 }
      timers.set(item.id, timer)
      if (!isPaused()) start(item.id, timer)
    }
  }
  if (added.length) {
    announce(added)
    if (root.value) updateHost()
    raise()
  }
}

watch([() => toasts.map((t) => t.id), () => props.max], sync, { immediate: true })

/* ---------- Pointeur et focus ---------- */
/** Élément qui avait le focus avant qu'il n'entre dans les notifications. */
let returnFocus: HTMLElement | null = null

function onPointerenter() {
  hovered = true
  pause()
}

function onPointerleave() {
  hovered = false
  resume()
}

function onFocusin(e: FocusEvent) {
  const from = e.relatedTarget as HTMLElement | null
  if (!root.value?.contains(from)) {
    if (from || !focused) returnFocus = from
  }
  focused = true
  pause()
}

function onFocusout(e: FocusEvent) {
  if (root.value?.contains(e.relatedTarget as Node | null)) return
  focused = false
  resume()
}

/** Ferme une notification qui a le focus : au clavier, il passe à la suivante ; à la souris, ou
 *  s'il n'y en a plus, il revient d'où il venait (sur la suivante, il suspendrait son délai). */
async function close(id: number, keyboard: boolean) {
  const hadFocus = root.value?.contains(document.activeElement) ?? false
  const index = toasts.findIndex((t) => t.id === id)
  dismissToast(id)
  if (!hadFocus) return
  await nextTick()
  const buttons = root.value?.querySelectorAll<HTMLElement>('li:not(.socle-toast-leave-active) [data-close]')
  const next = keyboard ? buttons?.[Math.min(index, buttons.length - 1)] : undefined
  if (next) return next.focus()
  if (returnFocus?.isConnected) returnFocus.focus()
  // Rien à qui le rendre (ou élément inerte, désactivé…) : il quitte au moins celle qui s'efface.
  if (root.value?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
  focused = false
  resume()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  const li = (e.target as Element).closest<HTMLElement>('[data-toast-id]')
  if (!li) return
  e.preventDefault()
  e.stopPropagation()
  close(Number(li.dataset.toastId), true)
}

onMounted(() => {
  raise()
  updateHost()
  document.addEventListener('visibilitychange', onVisibilityChange)
  document.addEventListener('toggle', onDialogChange, true)
  document.addEventListener('close', onDialogChange, true)
})

onBeforeUnmount(() => {
  for (const timer of timers.values()) clearTimeout(timer.handle)
  timers.clear()
  for (const timer of announceTimers) clearTimeout(timer)
  removal?.disconnect()
  document.removeEventListener('visibilitychange', onVisibilityChange)
  document.removeEventListener('toggle', onDialogChange, true)
  document.removeEventListener('close', onDialogChange, true)
})

/** La région n'apparaît dans la liste des repères que lorsqu'elle a du contenu. */
const regionAttrs = computed(() =>
  toasts.length ? { role: 'region', 'aria-label': props.label } : {},
)
</script>

<template>
  <Teleport :to="host ?? 'body'" :disabled="!host">
    <div
      ref="root"
      popover="manual"
      class="socle-toaster"
      :data-position="position"
      v-bind="{ ...regionAttrs, ...$attrs }"
      @pointerenter="onPointerenter"
      @pointerleave="onPointerleave"
      @focusin="onFocusin"
      @focusout="onFocusout"
      @keydown="onKeydown"
    >
      <div class="sr-only" role="status" aria-atomic="false">
        <p v-for="t in polite" :key="t.id">{{ t.message }}</p>
      </div>
      <div class="sr-only" role="alert" aria-atomic="false">
        <p v-for="t in assertive" :key="t.id">{{ t.message }}</p>
      </div>

      <TransitionGroup tag="ol" name="socle-toast" class="socle-toaster-list">
        <li
          v-for="t in toasts"
          :key="t.id"
          :data-toast-id="t.id"
          :data-variant="t.variant"
          class="socle-toast flex items-start gap-3 rounded-socle border border-socle-border-subtle bg-socle-surface py-3 ps-3 pe-2 text-sm text-socle-text shadow-lg"
        >
          <svg
            class="socle-toast-icon mt-px size-5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <template v-if="t.variant === 'success'">
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12.5 2.5 2.5L16 9.5" />
            </template>
            <template v-else-if="t.variant === 'warning'">
              <path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
              <path d="M12 9.5v4M12 17h.01" />
            </template>
            <template v-else-if="t.variant === 'danger'">
              <circle cx="12" cy="12" r="9" />
              <path d="m9 9 6 6m0-6-6 6" />
            </template>
            <template v-else>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </template>
          </svg>

          <p class="min-w-0 flex-1 py-px break-words">{{ t.message }}</p>

          <button
            type="button"
            data-close
            :aria-label="closeLabel"
            class="-my-0.5 shrink-0 cursor-pointer rounded-socle-sm p-1 text-socle-text-subtle outline-none hover:bg-socle-surface-hover hover:text-socle-text focus-visible:ring-2 focus-visible:ring-socle-accent/50"
            @click="close(t.id, $event.detail === 0)"
          >
            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </li>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
