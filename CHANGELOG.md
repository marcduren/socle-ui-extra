# Journal des modifications

Les changements notables de socle-ui-extra sont consignés ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet applique le [versionnage sémantique](https://semver.org/lang/fr/).

## [0.6.0] - 2026-12-29

### Ajouté

- Constante `version` : version du paquet, sous forme de chaîne (`import { version } from 'socle-ui-extra'`).

## [0.5.1] - 2026-12-29

### Corrigé

- Directive `v-tooltip` : ralentissement au montage d'une page comptant beaucoup d'infobulles. `SocleTooltip` n'est plus montée qu'au premier survol ou focus de l'élément ; d'ici là, un élément caché porte le texte pour le lien ARIA.

### Documentation

- README : avec Vite, exclure le paquet de `optimizeDeps`, sans quoi les notifications ne s'affichent pas en développement.

## [0.5.0] - 2026-12-27

### Ajouté

- Directive `v-tooltip` (`vTooltip`) : une `SocleTooltip` sur un élément, sans slot `trigger`. Valeur : texte ou objet d'options ; argument : placement ; modificateur `label`. Types `TooltipOptions` et `TooltipValue`.

## [0.4.0] - 2026-12-27

### Ajouté

- Token `--socle-color-info` (`blue-600`), couleur des notifications d'information.

### Modifié

- `SocleToaster` : les variantes se distinguent mieux. Le fond et la bordure de la notification sont teintés par sa couleur, et non plus l'icône seule ; `info` est bleue au lieu de prendre `--socle-color-accent`, trop proche du vert de `success`. Pour garder l'ancienne couleur : `--socle-color-info: var(--socle-color-accent)`.
- Démo : notifications au-dessus d'une boîte modale et simultanées, envoi d'un formulaire avec `SocleTimeInput`, `clear()`, infobulle pilotée désactivable ; socle-ui 0.16.2.

## [0.3.0] - 2026-12-22

### Ajouté

- `SocleTimeInput` : méthode exposée `clear()`, qui vide les deux segments. Elle permet d'effacer une saisie incomplète : le v-model valant déjà `null`, le remettre à `null` n'avait aucun effet.

### Corrigé

- `SocleTimeInput` : traverser le champ sans rien saisir ne modifie plus une valeur hors bornes ou hors du pas (`14:07` devenait `14:00` avec un pas de 15).
- `SocleTimeInput` : `Entrée` envoie le formulaire, comme dans un champ natif, avec l'heure corrigée.
- `SocleTimeInput` : changer l'heure avec les flèches, `Début` ou `Fin` garde les minutes dans les bornes (`17:45` puis `↑` donnait `18:45` avec `max="18:30"`).
- `SocleTimeInput` : une heure hors bornes est ramenée à une valeur qui respecte aussi le pas.
- `SocleTimeInput` : avec `name`, une valeur invalide (`25:00`) n'est plus envoyée alors que le champ est vide, et les secondes ne sont plus transmises.
- `SocleToaster` : au-dessus d'une boîte de dialogue modale, les notifications étaient inertes, et un clic sur leur bouton de fermeture pouvait fermer la boîte. Le conteneur est maintenant déplacé dans la boîte tant qu'elle est ouverte.
- `SocleToaster` : des notifications simultanées sont toutes annoncées par les lecteurs d'écran, et non la dernière seulement.
- `SocleToaster` : fermer une notification à la souris ne donne plus le focus à la suivante, dont le délai restait suspendu.
- `toast()` : `duration: Infinity` garde la notification affichée au lieu de la fermer aussitôt.
- `SocleTooltip` : une infobulle dont le v-model vaut `true` au montage reste affichée.
- `SocleTooltip` : `disabled` empêche aussi l'affichage par le v-model et par `show()`.

## [0.2.0] - 2026-12-22

### Ajouté

- `SocleTimeInput` : saisie d'une heure en heures et minutes, sans secondes, toujours au format 24 h. Deux segments `spinbutton` (clavier numérique sur mobile) ; v-model `"HH:MM"` ou `null` ; props `min`, `max`, `step` (minutes), `label`, `hint`, `error`, `required`, `disabled`, `readonly`, `name`, `ariaLabel`, `labels`. Habillage `SocleField` de socle-ui.
- Démo : section SocleTimeInput.

## [0.1.0] - 2026-12-13

### Ajouté

- `SocleTooltip` : infobulle au survol et au focus clavier, ancrée au déclencheur (API Popover, CSS Anchor Positioning). Props `text`, `label`, `placement`, `arrow`, `delay`, `hideDelay`, `disabled` ; v-model ; fermeture par `Échap` (WCAG 1.4.13).
- Tokens `--socle-color-tooltip` et `--socle-color-on-tooltip`.
- `SocleToaster` et `toast()` : notifications courtes et temporaires dans un coin de l'écran (popover `manual` au top layer). Variantes `info`, `success`, `warning`, `danger` ; durée réglable ou illimitée ; props `position`, `max`, `label`, `closeLabel` ; fonctions `dismissToast()`, `clearToasts()`. Annonces par régions live (`role="status"`, `role="alert"` pour `danger`) ; délai suspendu au survol, au focus et onglet masqué (WCAG 2.2.1) ; fermeture par `Échap`.
- Tokens `--socle-color-success` et `--socle-color-warning`.
- Démo : section SocleToaster ; lien vers la documentation GitHub de chaque composant ; boutons `socle-button-*` et `SocleSelect` de socle-ui.

[0.6.0]: https://github.com/marcduren/socle-ui-extra/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/marcduren/socle-ui-extra/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/marcduren/socle-ui-extra/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/marcduren/socle-ui-extra/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/marcduren/socle-ui-extra/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/marcduren/socle-ui-extra/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/marcduren/socle-ui-extra/releases/tag/v0.1.0
