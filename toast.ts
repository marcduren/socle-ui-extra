/*
  toast.ts — file des notifications affichées par SocleToaster.
  Partagée par toute l'application : `toast()` s'appelle de n'importe où (composant, store,
  intercepteur HTTP…), le SocleToaster monté une seule fois les affiche.

    import { toast } from 'socle-ui-extra'
    toast('Modifications enregistrées', { variant: 'success' })
*/
import { reactive, readonly } from 'vue'

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger'

export interface ToastOptions {
  /** Nature du message : couleur, icône, et annonce immédiate pour `danger`. */
  variant?: ToastVariant
  /** Durée d'affichage en millisecondes ; 0 ou Infinity : reste jusqu'à sa fermeture. */
  duration?: number
}

export interface ToastItem {
  id: number
  message: string
  variant: ToastVariant
  duration: number
}

/** Durée par défaut : laisse le temps de lire un message court. */
export const TOAST_DURATION = 5000

/** Au-delà (ou Infinity), setTimeout se déclencherait aussitôt : la notification reste affichée. */
const MAX_DURATION = 2 ** 31 - 1

const items = reactive<ToastItem[]>([])
let nextId = 1

/** Notifications affichées, de la plus ancienne à la plus récente (lecture seule). */
export const toasts = readonly(items)

/** Affiche une notification et renvoie son identifiant (pour `dismissToast`). */
export function toast(message: string, options: ToastOptions = {}): number {
  const id = nextId++
  const duration = options.duration ?? TOAST_DURATION
  items.push({
    id,
    message,
    variant: options.variant ?? 'info',
    duration: duration > 0 && duration <= MAX_DURATION ? duration : 0,
  })
  return id
}

/** Ferme une notification. Sans effet si elle est déjà fermée. */
export function dismissToast(id: number) {
  const index = items.findIndex((t) => t.id === id)
  if (index !== -1) items.splice(index, 1)
}

/** Ferme toutes les notifications. */
export function clearToasts() {
  items.splice(0)
}
