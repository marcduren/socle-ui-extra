[← Retour au README](../README.md)

# SocleTimeInput

Saisie d'une heure, en heures et minutes (pas de secondes), toujours au format 24 h.

```vue
<SocleTimeInput
  v-model="start"
  label="Heure de début"
  name="start"
  min="08:00"
  max="18:30"
  :step="15"
  hint="Créneaux d'un quart d'heure."
  :error="errors.start"
  required
/>
```

Le champ est fait de deux segments, heures et minutes. Un `<input type="time">` natif affiche AM/PM selon la langue du système, même sur une page en français ; ici le format est toujours `HH:MM`. Chaque segment est un `<input inputmode="numeric">` : le clavier numérique s'ouvre sur mobile.

L'habillage (libellé, aide, erreur) est celui de `SocleField`, fourni par socle-ui : le champ s'aligne sur `SocleInput`, `SocleSelect` et `SocleDatePicker`.

## Props

En plus des [props communes des champs de socle-ui](https://github.com/marcduren/socle-ui#champs-de-formulaire) (`label`, `hint`, `error`, `required`, `disabled`, `name`) :

| Prop | Type | Défaut | Description |
| --- | --- | --- | --- |
| `min` | `string` | | Heure minimale incluse, au format `HH:MM`. |
| `max` | `string` | | Heure maximale incluse, au format `HH:MM`. Doit être postérieure à `min` : une plage qui passe minuit (`22:00`–`06:00`) n'est pas prise en charge. |
| `step` | `number` | `1` | Pas des minutes : avec `15`, les minutes valent `00`, `15`, `30` ou `45`. Préférez un diviseur de 60. |
| `readonly` | `boolean` | `false` | Lecture seule (fond grisé) : les segments restent focalisables. |
| `ariaLabel` | `string` | | Nom accessible quand il n'y a pas de `label` visible. |
| `labels` | `Partial<TimeInputLabels>` | | Textes lus par les lecteurs d'écran (voir ci-dessous). |

## v-model

- **Valeur** : chaîne `"HH:MM"` (`"09:05"`, `"14:30"`) ou `null`.
- **Saisie incomplète** : tant que les heures ou les minutes manquent, la valeur est `null`. La saisie partielle reste affichée.
- **Secondes** : une valeur `"HH:MM:SS"` (colonne SQL `TIME`, par exemple) est acceptée, ses secondes sont ignorées. La prochaine modification émet `"HH:MM"`.
- **Valeurs invalides** : une valeur comme `"25:00"` donne un champ vide, et le champ caché de `name` aussi.
- **Vider une saisie incomplète** : la valeur est déjà `null`, la remettre à `null` n'a donc aucun effet. Appelez `clear()` (voir [Exposé](#exposé)).

## Fonctionnement

- **Bornes et pas** : les flèches et `Début` / `Fin` ne proposent que des valeurs permises. Une heure tapée hors bornes, ou des minutes hors du pas, sont corrigées quand le focus quitte le champ, ou sur `Entrée` (minutes arrondies au pas inférieur, puis heure ramenée à la première ou dernière valeur permise : avec `max="18:20"` et un pas de 15, 18:15). Une valeur reçue du v-model et que l'utilisateur n'a pas modifiée est laissée telle quelle.
- **Saisie au clavier** : un premier chiffre qui ne peut pas commencer un nombre à deux chiffres (`3` à `9` pour les heures) est pris seul. Sinon le champ attend le second chiffre. Les heures complètes, le focus passe aux minutes.
- **Collage** : coller `14:30` dans l'un des segments remplit les deux.
- **Clic dans le cadre** (sur l'icône, par exemple) : focus sur le premier segment vide. Le clic sur le libellé donne le focus aux heures.
- **Formulaires classiques** : avec `name`, un `<input type="hidden">` porte la valeur `HH:MM` (vide si l'heure est incomplète). Il est désactivé avec le composant. Le navigateur ne valide jamais un champ caché : la validation se fait côté appelant (`useFormValidation` de socle-ui, par exemple).

## Accessibilité

- Le cadre est un `role="group"` nommé par le libellé. Chaque segment est un `role="spinbutton"` dont le nom combine le libellé et le segment (« Heure de début Heures »), avec `aria-valuenow`, `aria-valuemin`, `aria-valuemax` et `aria-valuetext` (« vide » quand il n'est pas rempli).
- `aria-invalid`, `aria-required` et `aria-describedby` (aide ou erreur) sont posés sur chaque segment.

## Libellés

| Clé | Défaut |
| --- | --- |
| `hours` | Heures |
| `minutes` | Minutes |
| `empty` | vide |

## Clavier

| Touche | Action |
| --- | --- |
| Chiffres | Saisie du segment. Les heures complètes, le focus passe aux minutes. |
| `↑` / `↓` | Valeur suivante / précédente (pas de `step` pour les minutes), en boucle dans les bornes. Sur un segment vide : première / dernière valeur permise. |
| `Début` / `Fin` | Première / dernière valeur permise. |
| `←` / `→` | Segment précédent / suivant. |
| `:`, `h`, `.` ou espace | Dans les heures : passe aux minutes (« 14h30 » se tape tel quel). |
| `Retour arrière` / `Suppr` | Vide le segment. `Retour arrière` sur des minutes vides revient aux heures. |
| `Entrée` | Corrige l'heure si besoin, puis envoie le formulaire, comme dans un champ natif. |
| `Tab` | Segment suivant, puis champ suivant. |

## Exposé

Via une ref de composant :

- `focus()` donne le focus aux heures ;
- `clear()` vide les deux segments, y compris une saisie incomplète.
