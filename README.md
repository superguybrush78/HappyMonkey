# HappyMonkey — Studio Point & Click

## Lancer
Servir le dossier en HTTP (ex. `python -m http.server`) puis ouvrir `index.html`.

## Structure
```
index.html          Structure HTML + liste ordonnée des CSS/JS (source de vérité)
build.mjs           Build sans dépendance : node build.mjs  →  dist/
css/                theme, base, mi3-ui, thimbleweed-ui, cutscenes
js/
  config/           constantes, palette
  audio/            moteur audio rétro
  utils/            géométrie / walkbox
  render/           canvas-utils, backgrounds/, characters/, engines/ (WebGL, 3D logiciel)
  data/             projet de démonstration
  state/            état global + persistance
  ui/               navigation, modale Suite Happy
  editor/           scènes, canevas, inspecteur, inventaire, dialogues, pixel art, réglages
  chargen/          générateur de personnages
  play/             playtest (coin MI3, verbes, cut-scenes, interactions, boucle)
  bridge/           import/export HappyScenar, JSON, HTML autonome
  main.js           initialisation
```

## Règles du découpage
- Scripts classiques (pas de modules ES) : les ~250 `onclick="…"` du HTML et l'export autonome
  (`fonction.toString()`) exigent des fonctions globales.
- **L'ordre des `<script>` dans `index.html` est significatif** (les `let`/`const` globaux et
  `HM_WEBGL` / `HM_SOFT3D` sont initialisés au chargement). Ajouter un fichier = ajouter sa ligne
  au bon endroit.
- `defer` : le HTML s'affiche sans attendre les scripts, l'exécution reste ordonnée.

## Production
`node build.mjs` concatène dans l'ordre d'`index.html` : 5 CSS → `dist/style.css`,
49 JS → `dist/app.js`, et réécrit `dist/index.html`.
