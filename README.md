# InfinitySlate

Un tableau infini pour taper et résoudre des exercices de maths au clavier.
Les formules se mettent en forme pendant la frappe, à l'endroit où l'on écrit.

## Démarrer

Prérequis : [Node.js](https://nodejs.org) 18 ou plus récent.

```bash
npm install       # installe les dépendances (une seule fois)
npm run dev       # serveur de développement, ouvre le navigateur, recharge à chaque modification
npm test          # tests du parseur
npm run build     # version finale dans le dossier dist/
npm run preview   # teste la version finale en local
```

## Structure

```
index.html                 La page : tableau, aide, barre d'outils
public/favicon.svg         Icône de l'onglet (copiée telle quelle)
src/
  main.js                  Point d'entrée : branche tous les modules
  core/
    parser.js              Saisie « à la calculatrice » → LaTeX (sans dépendance au navigateur)
    state.js               État partagé et éléments de la page
    storage.js             Enregistrement dans le navigateur (localStorage)
    pdf.js                 Fabrique un PDF d'une page à partir d'une image JPEG (sans dépendance)
  render/
    math.js                Mise en forme KaTeX + cache
  board/
    blocks.js              Création, affichage, suppression, sélection des blocs
    editor.js              Édition : saisie, curseur, clic dans une formule, parenthèses automatiques
    view.js                Déplacement et zoom du tableau
    pointer.js             Souris et doigt (clic, glisser, rectangle de sélection, molette)
    keyboard.js            Raccourcis hors édition (Suppr, Ctrl + Z, Ctrl + A, espace)
    export.js              Export JPG / PDF : capture de la zone remplie, sans format de page
  ui/
    help.js                Panneau d'aide
    toolbar.js             Barre d'outils
    export-menu.js         Bouton « Exporter » et son menu
    toast.js               Notifications
  data/
    cheatsheet.js          Raccourcis affichés dans l'aide
    samples.js             Exemples d'un tableau vierge
  styles/
    base.css               Couleurs (clair et sombre) et réglages globaux
    board.css              Tableau, blocs, curseur, sélection
    ui.css                 Barre d'outils, aide, notification, logo
  assets/
    logo-mark.svg          Symbole ∞ du logo
tests/
  parser.test.js           Tests du parseur (node --test)
  pdf.test.js              Tests du PDF d'export
```

## Ajouter un raccourci de saisie

Tout se passe dans `src/core/parser.js` :

- un symbole simple (opérateur, flèche…) : ajoute une ligne au tableau `OPS` ;
- un mot (lettre grecque, ensemble…) : ajoute une entrée à `KNOWN` ;
- une fonction (sin, ln…) : ajoute-la à `FUNCS`.

Puis ajoute la ligne correspondante dans `src/data/cheatsheet.js` pour qu'elle apparaisse dans l'aide,
et un test dans `tests/parser.test.js`.

## Mise en ligne (GitHub Pages)

Le site est publié sur **https://brandysve.github.io/infinityslate/**.

Chaque `git push` sur la branche `main` lance le workflow `.github/workflows/deploy.yml` :
tests, build, puis publication du dossier `dist/`. Si un test échoue, la version en ligne ne change pas.
Le suivi se fait dans l'onglet **Actions** du dépôt.

## Bon à savoir

- Le tableau est enregistré dans le navigateur de chaque utilisateur : rien n'est envoyé sur un serveur.
- Les formules utilisent [KaTeX](https://katex.org) (licence MIT), installé par `npm install`.
