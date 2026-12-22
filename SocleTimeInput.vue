<!--
  SocleTimeInput.vue
  Saisie d'une heure, en heures et minutes (pas de secondes), toujours au format 24 h.
  Prérequis : Vue >= 3.5 (useId, defineModel), Tailwind CSS v4, socle-ui (SocleField,
  utilitaire socle-field-box, tokens de couleur).

    <SocleTimeInput
      v-model="start"
      label="Heure de début"
      name="start"
      min="08:00"
      max="18:30"
      :step="15"
      hint="Créneaux d'un quart d'heure."
      :error="errors.start"
      required
    />

  - v-model : chaîne "HH:MM" (ou null tant que l'heure est incomplète). Une valeur "HH:MM:SS"
              est acceptée en entrée : les secondes sont ignorées.
  - Deux segments (heures, minutes), chacun un <input role="spinbutton"> : clavier numérique
    sur mobile, et format 24 h quelle que soit la langue du navigateur (un <input type="time">
    natif affiche AM/PM selon le système).
  - Clavier : chiffres (passage automatique aux minutes), ↑/↓, Début/Fin, ←/→ ou « : » / « h »
              pour changer de segment, Retour arrière / Suppr pour vider.
  - min / max / step : bornes "HH:MM" incluses et pas en minutes. Les flèches les respectent ;
              une heure tapée hors bornes est ramenée dans les bornes quand le focus quitte le champ,
              ou sur Entrée. Une valeur que l'utilisateur n'a pas modifiée n'est jamais corrigée.
  - Erreur, hint, required, disabled : comme SocleInput. La validation reste à faire côté
              appelant (le <input type="hidden"> rendu avec `name` n'est jamais validé).
-->
<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { SocleField } from 'socle-ui'

export interface TimeInputLabels {
  hours: string
  minutes: string
  empty: string
}

const defaultLabels: TimeInputLabels = {
  hours: 'Heures',
  minutes: 'Minutes',
  empty: 'vide',
}

const props = withDefaults(
  defineProps<{
    label?: string
    /** Si défini, un <input type="hidden"> (valeur "HH:MM") est rendu pour les formulaires classiques. */
    name?: string
    /** Nom accessible quand il n'y a pas de `label` visible. */
    ariaLabel?: string
    /** Texte d'aide sous le champ (remplacé par `error` si présent). */
    hint?: string
    /** Message d'erreur : met le champ en erreur. */
    error?: string
    disabled?: boolean
    readonly?: boolean
    required?: boolean
    /** Heures limites incluses, au format "HH:MM". */
    min?: string
    max?: string
    /** Pas des minutes (5 → 00, 05, 10…). */
    step?: number
    labels?: Partial<TimeInputLabels>
  }>(),
  { step: 1 },
)

const model = defineModel<string | null>({ default: null })

const t = computed(() => ({ ...defaultLabels, ...props.labels }))

/* ---------- Identifiants ---------- */
const uid = useId()
const groupId = `${uid}-group`
const hoursId = `${uid}-hours`
const minutesId = `${uid}-minutes`

/* ---------- Conversion ---------- */
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/

function parse(v: string | null | undefined): { h: number; m: number } | null {
  const match = v ? TIME_RE.exec(v) : null
  return match ? { h: Number(match[1]), m: Number(match[2]) } : null
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Minutes depuis minuit, ou null si la borne est absente ou invalide. */
function toMinutes(v: string | undefined): number | null {
  const p = parse(v)
  return p ? p.h * 60 + p.m : null
}

const minT = computed(() => toMinutes(props.min) ?? 0)
const maxT = computed(() => toMinutes(props.max) ?? 23 * 60 + 59)
const stepM = computed(() => Math.min(59, Math.max(1, Math.round(props.step) || 1)))

/** Première heure permise (bornes et pas) en partant de `from`, ou `from` si la plage n'en contient aucune. */
function allowed(from: number, dir: 1 | -1): number {
  for (let v = from; v >= minT.value && v <= maxT.value; v += dir) if ((v % 60) % stepM.value === 0) return v
  return from
}

const firstT = computed(() => allowed(minT.value, 1))
const lastT = computed(() => allowed(maxT.value, -1))

/* ---------- État ----------
  Les segments vivent indépendamment du modèle : tant qu'un seul est rempli, le modèle vaut null
  mais la saisie partielle reste affichée. */
const hour = ref<number | null>(null)
const minute = ref<number | null>(null)

const compose = () => (hour.value != null && minute.value != null ? `${pad(hour.value)}:${pad(minute.value)}` : null)

function commit() {
  const v = compose()
  if (v !== model.value) model.value = v
}

watch(
  model,
  (v) => {
    if (v === compose()) return
    const p = parse(v)
    hour.value = p?.h ?? null
    minute.value = p?.m ?? null
  },
  { immediate: true },
)

/* ---------- Plages permises ---------- */
type Segment = 'hours' | 'minutes'

/** Plus petite et plus grande valeur permise pour un segment, compte tenu des bornes et du pas. */
function range(seg: Segment): [number, number] {
  const minH = Math.floor(firstT.value / 60)
  const maxH = Math.floor(lastT.value / 60)
  if (seg === 'hours') return [minH, maxH]
  const lo = hour.value === minH ? firstT.value % 60 : 0
  const hi = hour.value === maxH ? lastT.value % 60 : 59
  const s = stepM.value
  const first = Math.ceil(lo / s) * s
  const last = Math.floor(hi / s) * s
  // Bornes plus serrées que le pas (ex. 10:01–10:04 avec un pas de 5) : on garde les bornes.
  return first <= last ? [first, last] : [lo, hi]
}

function get(seg: Segment) {
  return seg === 'hours' ? hour.value : minute.value
}

/** Modifié par l'utilisateur depuis la dernière correction : sinon, traverser le champ ne change rien. */
let edited = false

function set(seg: Segment, v: number | null) {
  edited = true
  if (seg === 'hours') hour.value = v
  else minute.value = v
  commit()
}

/** Flèches, Début / Fin : change le segment ; aux heures limites, les minutes restent dans les bornes. */
function setWithin(seg: Segment, v: number) {
  if (seg === 'hours' && minute.value != null) {
    hour.value = v
    const [first, last] = range('minutes')
    minute.value = Math.min(last, Math.max(first, minute.value))
  }
  set(seg, v)
}

/** Flèches : valeur suivante ou précédente, en boucle dans la plage permise. */
function spin(seg: Segment, dir: 1 | -1) {
  const [first, last] = range(seg)
  const cur = get(seg)
  const s = seg === 'minutes' ? stepM.value : 1
  if (cur == null) return setWithin(seg, dir > 0 ? first : last)
  let next = dir > 0 ? Math.floor(cur / s) * s + s : Math.ceil(cur / s) * s - s
  if (next > last) next = first
  if (next < first) next = last
  setWithin(seg, next)
}

/** Ramène une heure complète, modifiée par l'utilisateur, dans les bornes et sur le pas
 *  (au départ du focus, ou sur Entrée avant l'envoi du formulaire). */
function normalize() {
  if (!edited || props.readonly) return
  edited = false
  if (hour.value == null || minute.value == null) return
  const s = stepM.value
  let total = hour.value * 60 + Math.floor(minute.value / s) * s
  total = Math.min(lastT.value, Math.max(firstT.value, total))
  hour.value = Math.floor(total / 60)
  minute.value = total % 60
  commit()
}

/* ---------- Saisie au clavier ---------- */
const hoursEl = ref<HTMLInputElement | null>(null)
const minutesEl = ref<HTMLInputElement | null>(null)
const el = (seg: Segment) => (seg === 'hours' ? hoursEl.value : minutesEl.value)

function setEl(seg: Segment, r: unknown) {
  const input = r instanceof HTMLInputElement ? r : null
  if (seg === 'hours') hoursEl.value = input
  else minutesEl.value = input
}

/** Premier chiffre tapé dans le segment, en attente du second. */
let pending = ''

function focusSegment(seg: Segment) {
  el(seg)?.focus()
}

function onFocus() {
  pending = ''
}

/** Un chiffre tapé : « 1 » attend un second chiffre, « 7 » (heures) est complet tout de suite. */
function typeDigit(seg: Segment, d: number) {
  const limit = seg === 'hours' ? 23 : 59
  const two = pending ? Number(pending + d) : NaN
  let complete: boolean
  if (pending && two <= limit) {
    set(seg, two)
    complete = true
  } else {
    // Premier chiffre, ou second chiffre qui dépasserait (« 2 » puis « 7 » → 07).
    set(seg, d)
    complete = d * 10 > limit
  }
  pending = complete ? '' : String(d)
  if (complete && seg === 'hours') focusSegment('minutes')
}

function typeText(seg: Segment, text: string) {
  // Collage d'une heure complète (« 14:30 »).
  const p = parse(text.trim())
  if (p) {
    hour.value = p.h
    minute.value = p.m
    pending = ''
    edited = true
    return commit()
  }
  for (const c of text) {
    if (c >= '0' && c <= '9') typeDigit(seg, Number(c))
    else if (seg === 'hours' && /[:.hH ]/.test(c)) focusSegment('minutes')
    seg = document.activeElement === minutesEl.value ? 'minutes' : seg
  }
}

function clear(seg: Segment) {
  pending = ''
  set(seg, null)
}

function onKeydown(seg: Segment, e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const editable = !props.readonly
  switch (e.key) {
    case 'ArrowUp':
    case 'ArrowDown':
      if (editable) spin(seg, e.key === 'ArrowUp' ? 1 : -1)
      pending = ''
      break
    case 'Home':
    case 'End':
      if (editable) setWithin(seg, range(seg)[e.key === 'Home' ? 0 : 1])
      pending = ''
      break
    case 'ArrowLeft':
      if (seg === 'minutes') focusSegment('hours')
      break
    case 'ArrowRight':
      if (seg === 'hours') focusSegment('minutes')
      break
    case 'Backspace':
    case 'Delete':
      if (!editable) return
      if (seg === 'minutes' && minute.value == null && e.key === 'Backspace') focusSegment('hours')
      else clear(seg)
      break
    case 'Enter':
      // Le navigateur envoie le formulaire ensuite, avec l'heure corrigée.
      normalize()
      return
    default:
      return
  }
  e.preventDefault()
}

/** Toute modification du texte passe par ici : le champ n'affiche que ce que le modèle permet. */
function onBeforeInput(seg: Segment, e: InputEvent) {
  // Entrée : n'insère rien dans un <input>, mais l'annuler empêcherait l'envoi du formulaire.
  if (e.inputType === 'insertLineBreak') return
  e.preventDefault()
  if (e.inputType.startsWith('delete')) clear(seg)
  else if (e.data) typeText(seg, e.data)
  else if (e.dataTransfer) typeText(seg, e.dataTransfer.getData('text/plain'))
}

/** Repli si `beforeinput` n'a pas pu être annulé (certains claviers virtuels) : on rétablit l'affichage. */
function onInput(seg: Segment, e: Event) {
  const target = e.target as HTMLInputElement
  const data = (e as InputEvent).data
  target.value = display(seg)
  if (data) typeText(seg, data)
  else if (target.value === '') clear(seg)
}

function display(seg: Segment) {
  const v = get(seg)
  return v == null ? '' : pad(v)
}

/** Clic dans le cadre, hors segment : focus sur le premier segment vide. */
function onBoxPointerdown(e: PointerEvent) {
  if (props.disabled || e.target instanceof HTMLInputElement) return
  e.preventDefault()
  focusSegment(hour.value == null || minute.value != null ? 'hours' : 'minutes')
}

const box = ref<HTMLElement | null>(null)

function onFocusout(e: FocusEvent) {
  if (box.value?.contains(e.relatedTarget as Node | null)) return
  pending = ''
  normalize()
}

/* ---------- Accessibilité ---------- */
/** Nom des segments : libellé du champ suivi de « Heures » / « Minutes ». */
function labelledBy(segId: string, labelId: string) {
  if (props.label) return `${labelId} ${segId}`
  if (props.ariaLabel) return `${groupId} ${segId}`
  return segId
}

const segments = computed(() =>
  (['hours', 'minutes'] as const).map((seg) => {
    const v = get(seg)
    return {
      seg,
      id: seg === 'hours' ? hoursId : minutesId,
      label: t.value[seg],
      value: display(seg),
      max: seg === 'hours' ? 23 : 59,
      now: v ?? undefined,
      text: v == null ? t.value.empty : pad(v),
    }
  }),
)

const boxClass = computed(() => [
  props.readonly ? 'bg-socle-surface-muted' : 'bg-socle-surface',
  props.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-text',
])

/** Vide les deux segments. Seul moyen d'effacer une saisie partielle : le modèle vaut déjà null,
 *  et le remettre à null ne déclenche rien. */
function reset() {
  pending = ''
  edited = false
  hour.value = null
  minute.value = null
  commit()
}

defineExpose({ focus: () => focusSegment('hours'), clear: reset })
</script>

<template>
  <SocleField
    v-slot="{ labelId, describedBy }"
    :control-id="hoursId"
    :label="label"
    :required="required"
    :hint="hint"
    :error="error"
  >
    <div
      :id="groupId"
      ref="box"
      role="group"
      :aria-labelledby="label ? labelId : undefined"
      :aria-label="label ? undefined : ariaLabel"
      :aria-invalid="error ? true : undefined"
      class="socle-field-box flex items-center gap-0.5 py-1.5"
      :class="boxClass"
      @pointerdown="onBoxPointerdown"
      @focusout="onFocusout"
    >
      <svg
        class="me-1.5 size-4 shrink-0 text-socle-text-subtle"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>

      <template v-for="(s, i) in segments" :key="s.seg">
        <span v-if="i > 0" class="text-socle-text-subtle" aria-hidden="true">:</span>
        <input
          :id="s.id"
          :ref="(r: unknown) => setEl(s.seg, r)"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          spellcheck="false"
          role="spinbutton"
          :aria-label="s.label"
          :aria-labelledby="labelledBy(s.id, labelId)"
          :aria-describedby="describedBy"
          :aria-valuemin="0"
          :aria-valuemax="s.max"
          :aria-valuenow="s.now"
          :aria-valuetext="s.text"
          :aria-required="required || undefined"
          :aria-invalid="error ? true : undefined"
          :value="s.value"
          placeholder="--"
          :disabled="disabled"
          :readonly="readonly"
          class="box-content w-[2ch] rounded-sm bg-transparent px-0.5 py-0.5 text-center tabular-nums caret-transparent outline-none placeholder:text-socle-placeholder focus:bg-socle-accent focus:text-socle-on-accent focus:placeholder:text-socle-on-accent disabled:cursor-not-allowed"
          @focus="onFocus"
          @keydown="onKeydown(s.seg, $event)"
          @beforeinput="onBeforeInput(s.seg, $event as InputEvent)"
          @input="onInput(s.seg, $event)"
        />
      </template>

      <input v-if="name" type="hidden" :name="name" :value="compose() ?? ''" :disabled="disabled" />
    </div>
  </SocleField>
</template>
