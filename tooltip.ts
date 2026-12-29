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
  - Performances : SocleTooltip n'est montée qu'au premier survol ou focus. D'ici là, un simple
    élément caché porte le texte, pour le lien ARIA.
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
  /** Identifiant de l'infobulle, stable avant et après l'activation. */
  id: string
  /** Avant l'activation : description cachée. Ensuite : racine de rendu de SocleTooltip. */
  host: HTMLElement
  /** Application de l'élément. */
  app: AppContext | undefined
  /** Contexte de rendu de SocleTooltip ; `undefined` tant qu'elle n'est pas montée. */
  context?: AppContext | null
  options: TooltipOptions
  /** Dernières options appliquées, pour ne pas refaire le rendu sans raison. */
  key: string
  /** Props du slot `trigger`, à reporter sur l'élément. */
  trigger: TooltipTriggerProps | null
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
  const app = binding.instance?.$.appContext
  const id = `${app?.config.idPrefix || 'v'}-tip${count++}`

  const host = document.createElement('div')
  host.id = id
  host.hidden = true
  ;(el.closest('dialog, [popover]') ?? document.body).append(host)

  const instance: Instance = { id, host, app, options: {}, key: '', trigger: null, listeners: new AbortController() }
  const { signal } = instance.listeners
  /** Props du déclencheur ; monte l'infobulle si ce n'est pas encore fait. */
  const trigger = () => {
    if (instance.context === undefined) activate(el, instance)
    return instance.trigger
  }
  el.addEventListener('pointerenter', (e) => trigger()?.onPointerenter(e), { signal })
  el.addEventListener('pointerleave', () => instance.trigger?.onPointerleave(), { signal })
  el.addEventListener('pointerdown', () => trigger()?.onPointerdown(), { signal })
  el.addEventListener('focusin', (e) => trigger()?.onFocusin(e), { signal })
  el.addEventListener('focusout', () => instance.trigger?.onFocusout(), { signal })
  instances.set(el, instance)
  return instance
}

/** Premier survol ou focus : SocleTooltip remplace la description cachée, avec le même identifiant. */
function activate(el: HTMLElement, instance: Instance) {
  const { id, host, app } = instance
  // Chaque infobulle est une racine de rendu : sans préfixe propre, useId() y redonnerait
  // toujours le même identifiant.
  instance.context = null
  if (app) {
    // Hérite de la configuration au lieu de la copier : Vue avertit si l'on lit certaines options.
    const config: AppContext['config'] = Object.create(app.config, { idPrefix: { value: id } })
    instance.context = { ...app, config }
  }

  host.textContent = ''
  host.removeAttribute('id')
  host.hidden = false
  host.style.display = 'contents'
  renderTooltip(instance)
  anchor(el, instance)
}

function renderTooltip(instance: Instance) {
  const { id, options } = instance
  const vnode = h(SocleTooltip, { ...options, id, text: options.text! }, {
    trigger: ({ props }: { props: TooltipTriggerProps }) => {
      instance.trigger = props
      return []
    },
  })
  vnode.appContext = instance.context ?? null
  render(vnode, instance.host)
}

/** Ajoute ou retire un identifiant dans un attribut ARIA, sans toucher aux autres. */
function toggleId(el: HTMLElement, attr: string, id: string, on: boolean) {
  const ids = (el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean)
  if (ids.includes(id) === on) return
  const next = on ? [...ids, id] : ids.filter((v) => v !== id)
  if (next.length) el.setAttribute(attr, next.join(' '))
  else el.removeAttribute(attr)
}

/** Pose `anchor-name` sur l'élément. */
function anchor(el: HTMLElement, { trigger }: Instance) {
  const name = trigger?.style['anchor-name']
  // getComputedStyle est coûteux (il force le calcul des styles) : seulement s'il manque.
  if (!name || anchorNames(el.style).includes(name)) return
  // Un `anchor-name` déjà présent (déclencheur d'un SoclePopover, par exemple) est conservé.
  el.style.setProperty('anchor-name', [...anchorNames(getComputedStyle(el)), name].join(', '))
}

function anchorNames(style: CSSStyleDeclaration) {
  return style.getPropertyValue('anchor-name').split(/,\s*/).filter((n) => n && n !== 'none')
}

function update(el: HTMLElement, binding: Binding) {
  const options = resolve(binding)
  if (!options.text) return destroy(el)

  const instance = instances.get(el) ?? create(el, binding)
  const key = JSON.stringify(options)
  if (key !== instance.key) {
    instance.key = key
    instance.options = options
    if (instance.context === undefined) instance.host.textContent = options.text
    else renderTooltip(instance)
  }
  // À chaque mise à jour : Vue a pu réécrire les attributs de l'élément.
  toggleId(el, 'aria-labelledby', instance.id, !!options.label)
  toggleId(el, 'aria-describedby', instance.id, !options.label)
  anchor(el, instance)
}

function destroy(el: HTMLElement) {
  const instance = instances.get(el)
  if (!instance) return
  instances.delete(el)
  instance.listeners.abort()
  toggleId(el, 'aria-labelledby', instance.id, false)
  toggleId(el, 'aria-describedby', instance.id, false)
  const name = instance.trigger?.style['anchor-name']
  if (name) el.style.setProperty('anchor-name', anchorNames(el.style).filter((n) => n !== name).join(', '))
  if (instance.context !== undefined) render(null, instance.host)
  instance.host.remove()
}

export const vTooltip: ObjectDirective<HTMLElement, TooltipValue, 'label', TooltipPlacement> = {
  mounted: update,
  updated: update,
  beforeUnmount: destroy,
}
