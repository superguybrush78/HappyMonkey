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
  bridge/           import/export HappyScenar, JSON, HTML autonome, import visuel Nano Banana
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
60 JS → `dist/app.js`, et réécrit `dist/index.html`.

## Import visuel Nano Banana

Le bouton **🍌 Images** accepte les PNG et JPEG (`.png`, `.jpg`, `.jpeg`), y compris aux noms
génériques `Gemini_Generated_Image (n).png`, `.jpg` ou `.jpeg`. Chaque vignette est associée
manuellement à une scène, un objet, un portrait, un sprite de PNJ ou une spritesheet 8×11.
Les noms explicites `l301.png`, `i401.jpg`, `c201_portrait.jpeg` et `c201_8x11.png` sont
reconnus automatiquement.

- **Mode fichiers** : Chrome/Edge, choix de la racine HappyMonkey, écriture dans `assets/generated`.
  Le projet ne conserve que des chemins relatifs, ce qui évite le quota `localStorage`.
  L’extension PNG ou JPEG est conservée. Après un découpage 8×11, la sheet source garde son
  extension d’origine et les 88 frames générées sont écrites en PNG.
- **Mode intégré** : data URLs dans le projet, avec détection et restauration en cas de quota dépassé.
- Les grandes vignettes sont cliquables : aperçu plein écran avec zoom +/−. Les noms de fichiers
  et le titre complet de la destination sont affichés sans troncature sous les contrôles.
- Dans l’onglet **Personnages**, les images importées apparaissent dans la distribution, l’aperçu
  et la galerie **Visuels importés**. Une spritesheet s’ouvre aussi dans **Cycles de Sprites Animés**.
- Les exports JSON, HappyScenar et HTML autonome incorporent les fichiers `assets/...` dans une copie
  du projet. Servir le dossier en HTTP si le navigateur bloque `fetch` en `file://`.
- Les remplacements demandent une case à cocher puis une confirmation. Les énigmes, walkboxes et
  hotspots ne sont pas recréés.
