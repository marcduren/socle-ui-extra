/*
  tooltip.ts
  Directive v-tooltip : une SocleTooltip sur un élément, sans slot `trigger`.

    <button v-tooltip="'Enregistre sans fermer le formulaire'">Enregistrer</button>
    <button v-tooltip:right.label="'Supprimer'"><IconTrash aria-hidden="true" /></button>
    <input v-tooltip="{ text: 'Huit caractères au moins', placement: 'bottom', delay: 0 }" />

  - valeur       : texte, ou objet d'options (props de SocleTooltip, et `class`) ; vide : pas d'infobulle.
  - argument     : placement ; modificateur `label` : l'infobulle nomme l'élément. Les options l'emportent.
  - Rendu        : l'infobulle est placée dans la boîte de dialogue ou le popover qui contient
    l'élément (hors d'une boîte modale, elle serait inerte), sinon dans <body>.
*/
import { h, render, type AppContext, type DirectiveBinding, type ObjectDirective } from 'vue'
import SocleTooltip, { type TooltipPlacement, type TooltipTriggerProps } from './SocleTooltip.vue'

export interface TooltipOptions {
  text?: string | null
  label?: boolean
  placement?: TooltipPlacement
  arrow?: boolean
  delay?: number
  hideDelay?: number
  disabled?: boolean
  /** Classes de l'infobulle. */
  class?: string
}

export type TooltipValue = string | null | undefined | TooltipOptions

type Binding = DirectiveBinding<TooltipValue, 'label', TooltipPlacement>

interface Instance {
  host: HTMLElement
  context: AppContext | null
  /** Props du slot `trigger`, à reporter sur l'élément. */
  trigger: TooltipTriggerProps | null
  /** Dernières options rendues, pour ne pas refaire le rendu sans raison. */
  key: string
  listeners: AbortController
}

const instances = new WeakMap<HTMLElement, Instance>()
let count = 0

function resolve({ value, arg, modifiers }: Binding): TooltipOptions {
  const options = typeof value === 'object' && value ? value : { text: value as string | null | undefined }
  return {
    ...options,
    label: options.label ?? !!modifiers.label,
    placement: options.placement ?? arg ?? 'top',
  }
}

function create(el: HTMLElement, binding: Binding): Instance {
  const host = document.createElement('div')
  host.style.display = 'contents'
  ;(el.closest('dialog, [popover]') ?? document.body).append(host)

  // Chaque infobulle est une racine de rendu : sans préfixe propre, useId() y redonnerait
  // toujours le même identifiant.
  const app = binding.instance?.$.appContext
  let context: AppContext | null = null
  if (app) {
    // Hérite de la configuration au lieu de la copier : Vue avertit si l'on lit certaines options.
    const config: AppContext['config'] = Object.create(app.config, {
      idPrefix: { value: `${app.config.idPrefix || 'v'}-tip${count++}` },
    })
    context = { ...app, config }
  }

  const instance: Instance = { host, context, trigger: null, key: '', listeners: new AbortController() }
  const { signal } = instance.listeners
  el.addEventListener('pointerenter', (e) => instance.trigger?.onPointerenter(e), { signal })
  el.addEventListener('pointerleave', () => instance.trigger?.onPointerleave(), { signal })
  el.addEventListener('pointerdown', () => instance.trigger?.onPointerdown(), { signal })
  el.addEventListener('focusin', (e) => instance.trigger?.onFocusin(e), { signal })
  el.addEventListener('focusout', () => instance.trigger?.onFocusout(), { signal })
  instances.set(el, instance)
  return instance
}

/** Ajoute ou retire un identifiant dans un attribut ARIA, sans toucher aux autres. */
function toggleId(el: HTMLElement, attr: string, id: string, on: boolean) {
  const ids = (el.getAttribute(attr) ?? '').split(/\s+/).filter((v) => v && v !== id)
  if (on) ids.push(id)
  if (ids.length) el.setAttribute(attr, ids.join(' '))
  else el.removeAttribute(attr)
}

/** Reporte le lien ARIA et `anchor-name` sur l'élément, ou les retire. */
function link(el: HTMLElement, trigger: TooltipTriggerProps, on: boolean) {
  const { 'aria-labelledby': labelledby, 'aria-describedby': describedby } = trigger
  const id = (labelledby ?? describedby)!
  toggleId(el, 'aria-labelledby', id, on && !!labelledby)
  toggleId(el, 'aria-describedby', id, on && !!describedby)

  // Un `anchor-name` déjà présent (déclencheur d'un SoclePopover, par exemple) est conservé.
  const anchor = trigger.style['anchor-name']!
  const current = on ? getComputedStyle(el).getPropertyValue('anchor-name') : el.style.getPropertyValue('anchor-name')
  const names = current.split(/,\s*/).filter((n) => n && n !== 'none' && n !== anchor)
  if (on) names.push(anchor)
  el.style.setProperty('anchor-name', names.join(', '))
}

function update(el: HTMLElement, binding: Binding) {
  const options = resolve(binding)
  if (!options.text) return destroy(el)

  const instance = instances.get(el) ?? create(el, binding)
  const key = JSON.stringify(options)
  if (key !== instance.key) {
    instance.key = key
    const vnode = h(SocleTooltip, { ...options, text: options.text }, {
      trigger: ({ props }: { props: TooltipTriggerProps }) => {
        instance.trigger = props
        return []
      },
    })
    vnode.appContext = instance.context
    render(vnode, instance.host)
  }
  // À chaque mise à jour : Vue a pu réécrire les attributs de l'élément.
  if (instance.trigger) link(el, instance.trigger, true)
}

function destroy(el: HTMLElement) {
  const instance = instances.get(el)
  if (!instance) return
  instances.delete(el)
  instance.listeners.abort()
  if (instance.trigger) link(el, instance.trigger, false)
  render(null, instance.host)
  instance.host.remove()
}

export const vTooltip: ObjectDirective<HTMLElement, TooltipValue, 'label', TooltipPlacement> = {
  mounted: update,
  updated: update,
  beforeUnmount: destroy,
}
