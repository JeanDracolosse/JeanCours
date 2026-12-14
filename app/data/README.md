# Plans de saison

Écrits à la main, un fichier par saison dans `saisons/<année>.yaml` (l'année est celle de la course), lus par `app/utils/plan.ts`. Tous restent chargés : les saisons passées gardent leur plan. Chaque fichier contient ses semaines ; les séances de renfo, communes à toutes les saisons, sont dans `renfo.yaml`. Les fichiers ne gardent que ce que le site affiche : pas d'allures, pas de lieux, pas de types de semaine (seul `choc` marque une semaine).

Une erreur (champ manquant, séance inconnue, semaine en trop, nom de fichier qui n'est pas l'année de `jour_j`…) fait échouer `npm test` et `npm run build` (qui lance d'abord `app/utils/plan.test.ts`) avec le fichier et la semaine en cause.

## Nouvelle saison

Copier `saisons/2027.yaml` en `saisons/2028.yaml`, puis changer `nom`, `jour_j`, `debut` (le lundi de la S1) et les semaines. Les numéros de semaine et les dates sont calculés : la S1 commence à `debut`, chaque semaine suit la précédente, et la dernière doit contenir `jour_j`. Deux saisons ne peuvent pas se chevaucher.

```yaml
nom: Saison 2028 · …
jour_j: 2028-07-14
debut: 2027-12-06 # lundi de la S1

phases:
  - nom: Base (Daniels I/II)
    semaines:
      - heures: 6
        dplus: 1500
        seances:
          - type: qualite
            label: R · 8×200 m récup 200 m trot
            renfo: [Base A] # le même soir
          - type: longue
            heures: 2.25
            dplus: 700
            nutrition: 40 g/h
        renfo: [Base B] # un autre jour
```

## Une semaine

| Clé | Contenu |
|---|---|
| `heures`, `dplus` | Volume de course prévu |
| `seances` | Une séance `type: qualite` (avec un `label`) et une `type: longue` (`label` facultatif). Chacune a des `heures` (obligatoires, décimales : 2.25 pour 2 h 15 ; seule la `longue` de la dernière semaine, la course, n'en a pas : elle ne compte pas dans le volume) et peut avoir un `dplus` : affichés avant le label, et un clic sur sa carte les compte dans « Reste ». La `longue` peut avoir une `nutrition` (« 40 g/h »), affichée sous son label telle qu'écrite. Absente : rien n'est affiché |
| `renfo` | Séances de `renfo.yaml` par leur nom, en liste : `[Base B]`. Sous la séance `qualite` : faites le même soir. Au niveau de la semaine : un autre jour, chacune à part. Absent : pas de renfo |
| `choc` | `true` pour une semaine de choc : ses alertes Heures et D+ affichent « prévu » au lieu d'orange ou rouge, tant que le fait ne dépasse pas le plan de plus de 10 %. Absent : semaine normale |

Le `label` de la séance `qualite` : une lettre R, I, T ou M en tête en fait une séance Daniels ; sinon c'est un footing (« Footing facile… »). Le `label` de la `longue` : ce qui reste une fois les heures et le D+ dans leurs champs (« de nuit · descente ciblée 15' »), sans la nutrition, qui va dans `nutrition`. Un back-to-back garde son découpage dans le label (« Back-to-back 2h15 + 1h15 », `heures: 3.5`).

## Renfo

Toutes les séances dans `renfo.yaml`, communes à toutes les saisons :

```yaml
seances:
  Base A:
    titre: Séance A · Force
    duree: 50 min
    exercices:
      - nom: Fente sur place
        series: 3×8/jambe
```

- `seances.<nom>` : la clé est le nom de la séance, affiché tel quel sur la page Renfo et dans les semaines. Une séance par moment de la saison (`Base A`, `VMA A`, `Spécifique A`…). Puis `titre`, `duree`, `echauffement`, `exercices[]`. La page Renfo les liste dans l'ordre du fichier.
- Un exercice : `nom`, `series`, `tempo`, `repos`, `charge`, `consignes[]`, `progression`. `enchaine: true` quand il se fait pendant le repos du précédent : il partage son bloc.
- Pas de variantes : une séance allégée s'écrit en entier, sous son propre nom (`Affûtage A légère`).

## Écrire du YAML

Les guillemets ne servent que si le texte contient « : » (deux-points suivi d'une espace) ou « # » précédé d'une espace, ou s'il commence par un caractère spécial (`-`, `[`, `{`, `"`…) : `- "Pogo : petits rebonds"`. Dans une liste sur une ligne (`[…]`) ou un `{ … }`, la virgule sépare aussi les éléments : mettre le texte entre guillemets s'il en contient.
