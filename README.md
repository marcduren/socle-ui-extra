# socle-ui-extra

Composants Vue 3 accessibles, complémentaires de [socle-ui](https://github.com/marcduren/socle-ui), bâtis sur les éléments natifs du navigateur (popover, CSS Anchor Positioning).

| Composant | Rôle |
| --- | --- |
| [`SocleTooltip`](docs/SocleTooltip.md) | Infobulle au survol et au focus clavier, ancrée au déclencheur |

## Prérequis

- **Vue ≥ 3.5** et **Tailwind CSS v4**.
- **socle-ui ≥ 0.13.0**, qui fournit les tokens de couleur (`--socle-color-*`) et d'arrondi.
- Un bundler qui compile les SFC et le TypeScript (Vite + `@vitejs/plugin-vue`, par exemple). Le paquet est distribué en sources (`.vue`, `.ts`), sans étape de build.

## Installation

Dans la feuille CSS principale de l'application, après Tailwind et socle-ui :

```css
@import "tailwindcss";
@import "socle-ui/tailwind.css";
@import "socle-ui-extra/tailwind.css";
```

```ts
import { SocleTooltip } from 'socle-ui-extra'
```

## Démo

```sh
cd demo
npm install
npm run dev
```

## Licence

MIT
