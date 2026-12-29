export { default as SocleTooltip } from './SocleTooltip.vue'
export { default as SocleToaster } from './SocleToaster.vue'
export { default as SocleTimeInput } from './SocleTimeInput.vue'
export { toast, dismissToast, clearToasts, toasts, TOAST_DURATION } from './toast'
export { vTooltip } from './tooltip'

export type { TooltipPlacement } from './SocleTooltip.vue'
export type { TooltipOptions, TooltipValue } from './tooltip'
export type { ToastPosition } from './SocleToaster.vue'
export type { TimeInputLabels } from './SocleTimeInput.vue'
export type { ToastItem, ToastOptions, ToastVariant } from './toast'

/**
 * Version de socle-ui-extra, identique au champ `version` de package.json.
 * À modifier avec lui à chaque publication.
 */
export const version = '0.5.1'
