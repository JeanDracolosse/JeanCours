# Export saison 2027

`saison-2027-complet.json` est la seule source du site (lue par `app/utils/plan.ts`). Quand le plan change, on remplace ce fichier. Il ne garde que ce que le site affiche : pas d'allures, pas de nutrition.

## Structure du JSON

| Clé | Contenu |
|---|---|
| `name`, `race_day` | Nom de la saison et jour J |
| `rules` | Seuils du suivi : jours de repos min, plafond d'heures, semaines exceptionnelles, alerte km, alerte monotonie |
| `weekly_template` | Semaine type, grosses séances seulement (`lun` → `dim`, `back_to_back`) : place la Daniels, la longue et le renfo A / B sur les jours |
| `weeks[]` | Les 32 semaines : `start` (lundi ISO), `phase`, `week_type` (+ libellés), `run_hours`, `elevation_gain_m`, `strength_hours`, `quality` (séance Daniels, sans allure), `long_run`, `note`, `strength` |
| `weeks[].strength` | `phase` (dec-jan, fev-avr, mai-juin) et `sessions` (ids ci-dessous) |
| `strength_phases[]` | Les 3 phases de renfo et leurs semaines |
| `strength_sessions[]` | Séances `A`, `B` et `mixte`, avec `by_phase.<phase>[]` = exercices |
| `strength_session_variants` | `B_haut` (blocs 1 à 3 de B) et `A_legere` (A en 2 séries) |

Un exercice : `block` (numéro de bloc), `superset_with_previous` (enchaîné avec le précédent, sans pause), `name`, `sets`, `tempo`, `rest`, `load`, `how[]`, `warning`, `progression`.

`start` correspond aux lundis de `/index` du backend : le prévu s'aligne directement sur le fait (`/metricsSumByWeek?metrics=duration&metrics=elevationGain`).
