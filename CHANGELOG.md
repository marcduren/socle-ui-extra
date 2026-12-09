# Journal des modifications

Les changements notables de socle-ui-extra sont consignés ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet applique le [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

### Ajouté

- `SocleTooltip` : infobulle au survol et au focus clavier, ancrée au déclencheur (API Popover, CSS Anchor Positioning). Props `text`, `label`, `placement`, `arrow`, `delay`, `hideDelay`, `disabled` ; v-model ; fermeture par `Échap` (WCAG 1.4.13).
- Tokens `--socle-color-tooltip` et `--socle-color-on-tooltip`.
