# Journal des modifications

Les changements notables de socle-ui-extra sont consignés ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet applique le [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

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

[Non publié]: https://github.com/marcduren/socle-ui-extra/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/marcduren/socle-ui-extra/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/marcduren/socle-ui-extra/releases/tag/v0.1.0
