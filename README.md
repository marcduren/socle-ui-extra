# socle-ui-extra

Composants Vue 3 accessibles, complémentaires de [socle-ui](https://github.com/marcduren/socle-ui), bâtis sur les éléments natifs du navigateur (popover, CSS Anchor Positioning).

| Composant | Rôle |
| --- | --- |
| [`SocleTooltip`](docs/SocleTooltip.md) | Infobulle au survol et au focus clavier, ancrée au déclencheur ; aussi en directive, `v-tooltip` |
| [`SocleToaster`](docs/SocleToaster.md) | Notifications : messages courts et temporaires dans un coin de l'écran, via `toast()` |
| [`SocleTimeInput`](docs/SocleTimeInput.md) | Saisie d'une heure (heures et minutes, sans secondes), au format 24 h |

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
import { SocleTimeInput, SocleToaster, SocleTooltip, toast, vTooltip } from 'socle-ui-extra'
```

La version du paquet est exportée sous forme de chaîne, pour l'afficher ou la journaliser :

```ts
import { version } from 'socle-ui-extra' // '0.6.0'
```

### Avec Vite : exclure le paquet du pré-assemblage

> [!WARNING]
> Sans ce réglage, les notifications de `toast()` ne s'affichent pas en développement (`vite dev`), sans aucune erreur. Le build de production n'est pas concerné.

```ts
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: ['socle-ui-extra'],
  },
})
```

En développement, Vite pré-assemble les dépendances mais laisse les fichiers `.vue` à part. La file des notifications (`toast.ts`) est alors chargée deux fois : `toast()` écrit dans une copie, `SocleToaster` lit l'autre.

## Démo

```sh
cd demo
npm install
npm run dev
```

## Licence

MIT
