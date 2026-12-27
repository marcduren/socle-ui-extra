[← Retour au README](../README.md)

# SocleToaster

Notifications : messages courts et temporaires, empilés dans un coin de l'écran. Montez `SocleToaster` une seule fois, puis appelez `toast()` de n'importe où (composant, store, intercepteur HTTP…).

```vue
<!-- App.vue, en fin de gabarit -->
<SocleToaster position="bottom-right" />
```

```ts
import { toast } from 'socle-ui-extra'

toast('Modifications enregistrées', { variant: 'success' })
toast('Échec de l\'enregistrement. Réessayez.', { variant: 'danger', duration: 8000 })
```

Une notification se ferme d'elle-même après `duration`, par son bouton de fermeture, ou par `Échap` quand elle a le focus. Elle ne contient que du texte : pour une action (« Annuler », « Réessayer »), préférez un message dans la page ou une boîte de dialogue, qui ne disparaissent pas d'eux-mêmes.

## Fonctions

| Fonction | Description |
| --- | --- |
| `toast(message, options?)` | Affiche une notification et renvoie son identifiant (`number`). |
| `dismissToast(id)` | Ferme une notification. Sans effet si elle est déjà fermée. |
| `clearToasts()` | Ferme toutes les notifications. |
| `toasts` | Notifications affichées, de la plus ancienne à la plus récente (tableau réactif en lecture seule). |

Options de `toast()` :

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | Couleur et icône. `danger` est annoncé immédiatement par les lecteurs d'écran (`role="alert"`). |
| `duration` | `number` | `5000` (`TOAST_DURATION`) | Durée d'affichage en millisecondes. `0` ou `Infinity` : reste jusqu'à sa fermeture. |

## Props

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `position` | `'top-left' \| 'top-center' \| 'top-right' \| 'bottom-left' \| 'bottom-center' \| 'bottom-right'` | `'bottom-right'` | Coin (ou milieu d'un bord) de la fenêtre où s'empilent les notifications. La plus récente s'ajoute en bas de la pile. |
| `max` | `number` | `3` | Nombre de notifications affichées. Au-delà, les plus anciennes sont fermées. |
| `label` | `string` | `'Notifications'` | Nom de la région qui contient les notifications. |
| `closeLabel` | `string` | `'Fermer la notification'` | Nom accessible du bouton de fermeture. |

## Attributs transmis

`class`, `style` et tout attribut non déclaré vont sur le conteneur. Les variables CSS suivantes s'y posent aussi :

| Variable | Défaut | Description |
| --- | --- | --- |
| `--socle-toaster-offset` | `1rem` | Écart avec les bords de la fenêtre. |
| `--socle-toaster-width` | `min(24rem, 100vw - 2rem)` | Largeur des notifications. |
| `--socle-toaster-gap` | `0.5rem` | Espace entre deux notifications. |

Couleurs : l'icône prend la couleur de la variante, qui teinte aussi le fond et la bordure (mêlée à `--socle-color-surface`) ; le texte garde `--socle-color-text`. Couleurs des variantes : `--socle-color-info` (information, `blue-600`), `--socle-color-success` (succès, `green-600`), `--socle-color-warning` (avertissement, `amber-500`), `--socle-color-danger` (erreur). `--socle-color-info`, `--socle-color-success` et `--socle-color-warning` sont définis par `socle-ui-extra/tailwind.css` ; pour un thème sombre, éclaircissez-les par exemple (`blue-400` / `green-500` / `amber-400`).

## Fonctionnement

- **Top layer** : le conteneur est un `popover="manual"` ouvert en permanence. Il passe au premier plan à chaque nouvelle notification. Il laisse passer le pointeur : seules les notifications le captent.
- **Boîte de dialogue modale** : tout ce qui est hors d'une boîte ouverte par `showModal()` est inerte. Le conteneur est donc déplacé dans la boîte au premier plan tant qu'elle est ouverte (il hérite alors de ses tokens), puis remis à sa place : les notifications restent visibles, cliquables et annoncées.
- **Lecteurs d'écran** : deux régions live, présentes dès le montage, reçoivent le texte de chaque nouvelle notification : `role="status"` (annonce polie) et `role="alert"` pour `danger`. Des notifications simultanées sont toutes annoncées, un message identique au précédent aussi. Les notifications affichées forment une région (repère) nommée par `label`.
- **WCAG 2.2.1 (réglage du délai)** : le délai est suspendu tant que le pointeur ou le focus est sur les notifications, et tant que l'onglet est masqué. Il reprend là où il s'était arrêté.
- **Clavier** : les boutons de fermeture suivent l'ordre de tabulation, à l'endroit où `SocleToaster` est monté (placez-le en fin de page). `Échap` ferme la notification qui a le focus ; le focus passe à la suivante, ou revient à l'élément qui l'avait avant. À la souris, il revient toujours à cet élément, pour ne pas suspendre le délai de la suivante.
- **Animations** : entrée et sortie en fondu avec un léger glissement depuis le bord ; avec `prefers-reduced-motion`, fondu seul.
- **Une seule file** : `toast()` alimente une file commune à toute l'application. Montez un seul `SocleToaster`.
