[← Retour au README](../README.md)

# SocleTooltip

Infobulle : courte description textuelle d'un élément, affichée au survol et au focus clavier. Le placement est natif (API Popover et CSS Anchor Positioning) : aucun calcul de position en JavaScript.

```vue
<SocleTooltip text="Enregistre sans fermer le formulaire">
  <template #trigger="{ props }">
    <button v-bind="props" type="button" class="socle-button">Enregistrer</button>
  </template>
</SocleTooltip>
```

Le déclencheur est le vôtre : liez-lui `props` avec `v-bind`. Ces props posent le lien ARIA (`aria-describedby`, ou `aria-labelledby` avec `label`), `anchor-name` (l'infobulle s'y ancre) et les écouteurs de pointeur et de focus.

Pour un bouton sans texte visible, l'infobulle lui donne son nom :

```vue
<SocleTooltip text="Supprimer" label>
  <template #trigger="{ props }">
    <button v-bind="props" type="button" class="socle-button"><IconTrash aria-hidden="true" /></button>
  </template>
</SocleTooltip>
```

## Directive `v-tooltip`

Pour un simple texte, la directive évite le slot `trigger` :

```vue
<script setup lang="ts">
import { vTooltip } from 'socle-ui-extra'
</script>

<template>
  <button v-tooltip="'Enregistre sans fermer le formulaire'" type="button">Enregistrer</button>
  <button v-tooltip:right.label="'Supprimer'" type="button"><IconTrash aria-hidden="true" /></button>
  <input v-tooltip="{ text: 'Huit caractères au moins', placement: 'bottom', delay: 0 }" />
</template>
```

Dans `<script setup>`, l'import suffit. Pour toute l'application : `app.directive('tooltip', vTooltip)`.

- **Valeur** : le texte, ou un objet avec les [props](#props) ci-dessous et `class` (classes de l'infobulle). Sans texte (`''`, `null`, `undefined`), il n'y a pas d'infobulle.
- **Argument** : `placement` (`v-tooltip:bottom`).
- **Modificateur** : `.label`, équivalent de la prop `label`. Les options de l'objet l'emportent sur l'argument et le modificateur.

Le comportement est celui du composant. Les identifiants ARIA et l'`anchor-name` déjà présents sur l'élément sont conservés. L'infobulle est rendue dans la boîte de dialogue ou le popover qui contient l'élément, sinon dans `<body>`. Le lien ARIA est posé au montage : il est absent du rendu serveur.

L'infobulle elle-même n'est montée qu'au premier survol ou focus de l'élément : une page peut en déclarer beaucoup (une par ligne de tableau, par exemple). D'ici là, un élément caché porte son texte pour les lecteurs d'écran.

Pour un contenu en slot, un v-model ou les méthodes `show()` / `hide()`, utilisez le composant.

## Props

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `text` | `string` | | Texte de l'infobulle. Le slot par défaut le remplace. |
| `label` | `boolean` | `false` | L'infobulle sert de nom accessible au déclencheur (`aria-labelledby`) au lieu de le décrire (`aria-describedby`). |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Côté du déclencheur où s'affiche l'infobulle. Retournée automatiquement si la place manque. |
| `arrow` | `boolean` | `true` | Flèche pointant vers le déclencheur. |
| `delay` | `number` | `400` | Délai d'affichage, en millisecondes. Nul si une autre infobulle vient de se fermer. |
| `hideDelay` | `number` | `150` | Délai de masquage, en millisecondes : laisse le temps d'amener le pointeur sur l'infobulle. |
| `disabled` | `boolean` | `false` | N'affiche plus l'infobulle, même par le v-model (qui revient à `false`). Le lien ARIA reste en place. |

## Attributs transmis

`class`, `style` et tout attribut non déclaré vont sur l'infobulle, et non sur le déclencheur. Les variables CSS suivantes s'y posent aussi :

| Variable | Défaut | Description |
| --- | --- | --- |
| `--socle-tooltip-offset` | `0.5rem` avec flèche, `0.375rem` sans | Écart entre le déclencheur et l'infobulle. |
| `--socle-tooltip-max-width` | `min(20rem, 100vw - 1rem)` | Largeur maximale. |
| `--socle-tooltip-arrow-size` | `0.5rem` | Taille de la flèche. |

Couleurs : tokens `--socle-color-tooltip` (fond, `slate-900`) et `--socle-color-on-tooltip` (texte, blanc), définis par `socle-ui-extra/tailwind.css`. Pour un thème sombre, inversez-les par exemple (`slate-100` / `slate-900`).

## v-model

- **Valeur** : `boolean`, l'infobulle est affichée ou masquée. Facultatif.
- **Méthodes exposées** : `show()` et `hide()`, via une ref de composant.

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` | `{ props, open }` | Déclencheur. `props` est à lier avec `v-bind` ; `open` indique si l'infobulle est affichée. |
| *(défaut)* | | Contenu de l'infobulle, à la place de `text`. Texte seul : ni lien, ni bouton (l'infobulle ne reçoit jamais le focus). |

## Fonctionnement

- **Affichage** : au survol (après `delay`) et au focus clavier (`:focus-visible`). Un clic sur le déclencheur la masque jusqu'à ce que le pointeur et le focus le quittent. Au toucher, seul le focus l'affiche.
- **Une seule à la fois** : afficher une infobulle ferme la précédente. Juste après une fermeture, la suivante s'affiche sans délai (survol d'une barre d'outils).
- **WCAG 1.4.13** : `Échap` la ferme sans déplacer le pointeur ni le focus (et ne ferme qu'elle, pas une boîte de dialogue qui la contient) ; le pointeur peut passer sur l'infobulle sans qu'elle disparaisse ; elle reste affichée tant que le pointeur ou le focus est là.
- **Top layer** : `popover="hint"` quand le navigateur le connaît (l'infobulle ne ferme pas un `SoclePopover` ouvert), sinon `popover="manual"`.
- **Placement** : `position-area` place l'infobulle, `position-try-fallbacks` la retourne quand la place manque, `position-visibility` la masque si le déclencheur sort de la zone visible.
- **Flèche** : comme pour `SoclePopover`, des requêtes `@container anchored(fallback: …)`, injectées une seule fois par le composant, la font passer du bon côté. Sans elles, la flèche est masquée.
- **Déclencheur désactivé** : un `<button disabled>` ne reçoit ni pointeur ni focus. Utilisez `aria-disabled="true"`, ou placez l'infobulle sur un élément qui l'entoure.
