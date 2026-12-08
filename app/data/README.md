# Plans de saison

Écrits à la main, un fichier par saison dans `saisons/<année>.yaml` (l'année est celle de la course), lus par `app/utils/plan.ts`. Tous restent chargés : les saisons passées gardent leur plan. Chaque fichier contient ses semaines et ses séances de renfo. Il ne garde que ce que le site affiche : pas d'allures, pas de nutrition, pas de types de semaine.

Une erreur (champ manquant, séance inconnue, semaine en trop, nom de fichier qui n'est pas l'année de `jour_j`…) fait échouer `npm test` et `npm run build` (qui lance d'abord `app/utils/plan.test.ts`) avec le fichier et la semaine en cause.

## Nouvelle saison

Copier `saisons/2027.yaml` en `saisons/2028.yaml`, puis changer `nom`, `jour_j`, `debut` (le lundi de la S1), les semaines et le renfo. Les numéros de semaine et les dates sont calculés : la S1 commence à `debut`, chaque semaine suit la précédente, et la dernière doit contenir `jour_j`. Deux saisons ne peuvent pas se chevaucher.

```yaml
nom: Saison 2028 · …
jour_j: 2028-07-14
debut: 2027-12-06 # lundi de la S1

phases:
  - nom: Base (Daniels I/II)   # « (…) » n'est pas affiché
    semaines:
      - heures: 6
        dplus: 1500
        seances:
          - type: qualite
            label: R · 8×200 m récup 200 m trot
          - type: longue
            label: 2h15 · 700 D+
        renfo: [A-1, B-1]

renfo:
  seances:
    A-1:
      titre: Séance A · Force
      duree: ≈ 50 min
      exercices:
        - nom: Fente sur place
          series: 3×8/jambe
  variantes:
    B_haut: { base: B-3, titre: "Séance B, haut du corps seulement", blocs: [1, 2, 3] }
```

## Une semaine

| Clé | Contenu |
|---|---|
| `heures`, `dplus` | Volume de course prévu |
| `seances` | Une séance `type: qualite` et une `type: longue`, chacune avec son `label` |
| `renfo` | Séances de la section `renfo` du fichier, en liste : `[A-1, B-1]`, `[mixte-1]`, `[B_haut]`. Absent : pas de renfo |
| `choc` | `true` pour une semaine choc : seules les alertes rouges s'affichent |

Le `label` de la séance `qualite` : une lettre R, I, T ou M en tête en fait une séance Daniels ; sinon c'est un footing (« Footing facile… »). Le `label` de la `longue` : « 2h15 · 700 D+ » ou « Back-to-back 2h15 + 1h15 ».

## Renfo

- `seances.<id>` : `titre`, `duree`, `echauffement`, `exercices[]`. Une version par période : `A-1`, `A-2`, `A-3`. Le numéro après le tiret fait les onglets de la page Renfo, et les semaines de chaque onglet viennent des semaines qui l'utilisent.
- Un exercice : `nom`, `series`, `tempo`, `repos`, `charge`, `consignes[]`, `progression`. `enchaine: true` quand il se fait pendant le repos du précédent : il partage son bloc.
- `variantes.<id>` : `base` (la séance d'origine, ex. `B-3`), `titre`, `blocs` (blocs gardés) ou `series` (nombre de séries).

## Écrire du YAML

Les guillemets ne servent que si le texte contient « : » (deux-points suivi d'une espace) ou « # » précédé d'une espace, ou s'il commence par un caractère spécial (`-`, `[`, `{`, `"`…) : `- "Pogo : petits rebonds"`. Dans une liste sur une ligne (`[…]`) ou un `{ … }`, la virgule sépare aussi les éléments : mettre le texte entre guillemets s'il en contient.
