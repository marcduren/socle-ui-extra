<script setup lang="ts">
/*
  Démo de socle-ui-extra : infobulles sur des boutons (texte et icônes), les quatre placements,
  une infobulle dans un SoclePopover et une infobulle pilotée par v-model ; notifications
  (quatre variantes, sans délai, positions) ; saisie d'une heure (bornes, pas, états).
*/
import { computed, ref, watchEffect } from 'vue'
import { SoclePopover, SocleSelect } from 'socle-ui'
import {
  SocleTimeInput,
  SocleToaster,
  SocleTooltip,
  clearToasts,
  toast,
  type ToastPosition,
  type ToastVariant,
  type TooltipPlacement,
} from 'socle-ui-extra'

const card = 'rounded-socle-lg border border-socle-border-subtle bg-socle-surface p-6 shadow-sm'

/* ---------- Thème clair / sombre, mémorisé ---------- */
const dark = ref(localStorage.getItem('socle-extra-demo-theme') === 'dark')
watchEffect(() => {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  localStorage.setItem('socle-extra-demo-theme', dark.value ? 'dark' : 'light')
})

const placements: TooltipPlacement[] = ['top', 'right', 'bottom', 'left']

const tools = [
  { label: 'Gras', icon: 'B' },
  { label: 'Italique', icon: 'I' },
  { label: 'Souligné', icon: 'U' },
  { label: 'Barré', icon: 'S' },
]

const manual = ref(false)
const disabled = ref(false)

/* ---------- Notifications ---------- */
// SocleSelect peut renvoyer null (aucune option choisie) : repli sur bottom-right.
const toastPosition = ref<ToastPosition | null>('bottom-right')
const positions: { value: ToastPosition; label: string }[] = [
  { value: 'top-left', label: 'En haut à gauche' },
  { value: 'top-center', label: 'En haut au centre' },
  { value: 'top-right', label: 'En haut à droite' },
  { value: 'bottom-left', label: 'En bas à gauche' },
  { value: 'bottom-center', label: 'En bas au centre' },
  { value: 'bottom-right', label: 'En bas à droite' },
]

// Classe du bouton : socle-button-danger pour celui qui déclenche une erreur.
const samples: { variant: ToastVariant; label: string; message: string; button: string }[] = [
  { variant: 'info', label: 'Information', message: 'Une nouvelle version est disponible.', button: 'socle-button' },
  { variant: 'success', label: 'Succès', message: 'Modifications enregistrées.', button: 'socle-button' },
  { variant: 'warning', label: 'Avertissement', message: 'La connexion est lente : l\'envoi peut prendre du temps.', button: 'socle-button' },
  { variant: 'danger', label: 'Erreur', message: 'Échec de l\'enregistrement. Réessayez.', button: 'socle-button-danger' },
]

/* ---------- Saisie d'une heure ---------- */
const meeting = ref<string | null>('14:30')
const slot = ref<string | null>(null)
const slotError = computed(() => (slot.value ? undefined : 'Choisissez un créneau.'))
const timeDisabled = ref(false)
</script>

<template>
  <main class="mx-auto flex max-w-3xl flex-col gap-6 p-8">
    <header class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold">socle-ui-extra</h1>
      <button type="button" class="socle-button" @click="dark = !dark">
        {{ dark ? 'Thème clair' : 'Thème sombre' }}
      </button>
    </header>

    <section :class="card" class="flex flex-col gap-4">
      <div class="flex items-baseline justify-between gap-4">
        <h2 class="text-lg font-semibold">SocleTooltip</h2>
        <a
          href="https://github.com/marcduren/socle-ui-extra/blob/master/docs/SocleTooltip.md"
          target="_blank"
          rel="noopener noreferrer"
          class="socle-button-link p-0"
        >
          Documentation sur GitHub
        </a>
      </div>

      <p class="text-sm text-socle-text-muted">Description d'un bouton (aria-describedby) :</p>
      <div class="flex flex-wrap gap-3">
        <SocleTooltip text="Enregistre sans fermer le formulaire" :disabled>
          <template #trigger="{ props }">
            <button v-bind="props" type="button" class="socle-button-primary">Enregistrer</button>
          </template>
        </SocleTooltip>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="disabled" type="checkbox" /> Désactiver l'infobulle
        </label>
      </div>

      <p class="text-sm text-socle-text-muted">Barre d'outils : boutons-icônes nommés par l'infobulle (label) ; passer de l'un à l'autre l'affiche sans délai.</p>
      <div class="flex gap-1">
        <SocleTooltip v-for="tool in tools" :key="tool.label" :text="tool.label" label>
          <template #trigger="{ props }">
            <button v-bind="props" type="button" class="socle-button w-9 px-0 font-serif">
              <span aria-hidden="true">{{ tool.icon }}</span>
            </button>
          </template>
        </SocleTooltip>
      </div>

      <p class="text-sm text-socle-text-muted">Placements (retournés si la place manque) :</p>
      <div class="flex flex-wrap gap-3">
        <SocleTooltip v-for="p in placements" :key="p" :text="`Infobulle ${p}`" :placement="p">
          <template #trigger="{ props }">
            <button v-bind="props" type="button" class="socle-button">{{ p }}</button>
          </template>
        </SocleTooltip>
        <SocleTooltip placement="bottom" :arrow="false">
          <template #trigger="{ props }">
            <button v-bind="props" type="button" class="socle-button">Sans flèche, texte long</button>
          </template>
          Une infobulle plus longue revient à la ligne au-delà de sa largeur maximale, fixée par
          --socle-tooltip-max-width.
        </SocleTooltip>
      </div>

      <p class="text-sm text-socle-text-muted">Dans un SoclePopover (l'infobulle ne le ferme pas) et pilotée par v-model :</p>
      <div class="flex flex-wrap items-center gap-3">
        <SoclePopover placement="bottom" align="start" role="dialog" aria-label="Options" class="w-64">
          <template #trigger="{ props }">
            <button v-bind="props" type="button" class="socle-button">Options</button>
          </template>
          <div class="flex flex-col items-start gap-2">
            <p>Survolez le bouton ci-dessous.</p>
            <SocleTooltip text="Réinitialise les options" placement="right">
              <template #trigger="{ props }">
                <button v-bind="props" type="button" class="socle-button-link p-0">Réinitialiser</button>
              </template>
            </SocleTooltip>
          </div>
        </SoclePopover>

        <SocleTooltip v-model="manual" text="Affichée par le v-model">
          <template #trigger="{ props }">
            <span v-bind="props" class="text-sm underline decoration-dotted">Cible</span>
          </template>
        </SocleTooltip>
        <button type="button" class="socle-button" @click="manual = !manual">
          {{ manual ? 'Masquer' : 'Afficher' }}
        </button>
      </div>
    </section>

    <section :class="card" class="flex flex-col gap-4">
      <div class="flex items-baseline justify-between gap-4">
        <h2 class="text-lg font-semibold">SocleToaster</h2>
        <a
          href="https://github.com/marcduren/socle-ui-extra/blob/master/docs/SocleToaster.md"
          target="_blank"
          rel="noopener noreferrer"
          class="socle-button-link p-0"
        >
          Documentation sur GitHub
        </a>
      </div>

      <p class="text-sm text-socle-text-muted">Variantes (5 s ; le délai est suspendu au survol et au focus) :</p>
      <div class="flex flex-wrap gap-3">
        <button
          v-for="s in samples"
          :key="s.variant"
          type="button"
          :class="s.button"
          @click="toast(s.message, { variant: s.variant })"
        >
          {{ s.label }}
        </button>
      </div>

      <p class="text-sm text-socle-text-muted">Sans délai (reste jusqu'à sa fermeture) ; au-delà de trois, les plus anciennes partent :</p>
      <div class="flex flex-wrap gap-3">
        <button type="button" class="socle-button" @click="toast('Ce message reste affiché.', { duration: 0 })">
          Permanente
        </button>
        <button type="button" class="socle-button-link" @click="clearToasts()">Tout fermer</button>
      </div>

      <SocleSelect v-model="toastPosition" label="Position" :options="positions" class="w-56" />
    </section>

    <section :class="card" class="flex flex-col gap-4">
      <div class="flex items-baseline justify-between gap-4">
        <h2 class="text-lg font-semibold">SocleTimeInput</h2>
        <a
          href="https://github.com/marcduren/socle-ui-extra/blob/master/docs/SocleTimeInput.md"
          target="_blank"
          rel="noopener noreferrer"
          class="socle-button-link p-0"
        >
          Documentation sur GitHub
        </a>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <SocleTimeInput
          v-model="meeting"
          label="Heure du rendez-vous"
          hint="Tapez « 1430 » ou « 14h30 » ; ↑ / ↓ pour ajuster."
          :disabled="timeDisabled"
        />
        <SocleTimeInput
          v-model="slot"
          label="Créneau"
          min="08:00"
          max="18:30"
          :step="15"
          :error="slotError"
          hint="De 8 h à 18 h 30, par quart d'heure."
          required
          :disabled="timeDisabled"
        />
        <SocleTimeInput model-value="09:15:42" label="Lecture seule (secondes ignorées)" readonly />
      </div>

      <div class="flex flex-wrap items-center gap-3 text-sm">
        <span>Valeurs : <code>{{ meeting ?? 'null' }}</code>, <code>{{ slot ?? 'null' }}</code></span>
        <button type="button" class="socle-button" @click="meeting = null">Vider</button>
        <label class="flex items-center gap-2">
          <input v-model="timeDisabled" type="checkbox" /> Désactiver
        </label>
      </div>
    </section>

    <SocleToaster :position="toastPosition ?? 'bottom-right'" />
  </main>
</template>
