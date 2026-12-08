# Export saison 2027

`saison-2027-complet.json` est la seule source du site (lue par `app/utils/plan.ts`). Quand le plan change, on remplace ce fichier. Il ne garde que ce que le site affiche : pas d'allures, pas de nutrition, pas de types de semaine, pas de notes ni d'avertissements.

## Structure du JSON

| Clé | Contenu |
|---|---|
| `name`, `race_day` | Nom de la saison et jour J |
| `rules` | `exceptional_weeks` : semaines de choc, où seules les alertes rouges s'affichent (les seuils des alertes sont dans `.env`) |
| `weeks[]` | Les 32 semaines : `start` (lundi ISO), `end`, `phase_label`, `run_hours`, `elevation_gain_m`, `quality` (séance Daniels, sans allure), `long_run.description`, `strength` |
| `weeks[].strength` | `phase` (dec-jan, fev-avr, mai-juin) et `sessions` (ids ci-dessous) |
| `strength_phases[]` | Les 3 phases de renfo et leurs semaines |
| `strength_sessions[]` | Séances `A`, `B` et `mixte`, avec `by_phase.<phase>[]` = exercices |
| `strength_session_variants` | `B_haut` (blocs 1 à 3 de B) et `A_legere` (A en 2 séries) |

Un exercice : `block` (numéro de bloc), `superset_with_previous` (enchaîné avec le précédent, sans pause), `name`, `sets`, `tempo`, `rest`, `load`, `how[]`, `progression`.

`start` correspond aux lundis de `/index` du backend : le prévu s'aligne directement sur le fait (`/metricsSumByWeek?metrics=duration&metrics=elevationGain`).
