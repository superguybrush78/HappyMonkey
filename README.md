# 🐒 HappyMonkey — Studio Point & Click (Suite Happy)

**HappyMonkey** est un studio tout-en-un de création de jeux d'aventure Point & Click inspiré de **Monkey Island 3** (*The Curse of Monkey Island*), conçu pour s'intégrer nativement à la **Suite Happy** aux côtés de **HappyForge** et **HappyScenar**.

100 % autonome dans un seul fichier HTML (`index.html`), sans serveur requis et **100 % déterministe sans IA**.

---

## 🔗 Intégration Suite Happy

```text
⚒ HappyForge (PDF / EPUB / Fountain / Wikipédia → JSON)
        │
        ▼
🎬 HappyScenar (Studio de scénario v145 — Voyage du Héros)
        ▲
        │  Import / Export JSON bidirectionnel (100 % sans IA)
        ▼
🐒 HappyMonkey (Studio & Moteur Point & Click — UI Monkey Island 3)
        │
        ▼
🕹 Export Jeu Jouable Autonome (.html)
```

### Importer un scénario depuis HappyForge ou HappyScenar
1. Dans **HappyForge**, cliquez sur **« Copier JSON »** ou **« Exporter .json HappyScenar »** (ou exportez votre projet depuis **HappyScenar**).
2. Dans **HappyMonkey**, cliquez sur **« 🔗 Suite Happy »** (ou directement sur **« 📂 Importer .json »**).
3. Collez le JSON dans la zone dédiée ou chargez le fichier `.json` : HappyMonkey détecte automatiquement le format HappyScenar v145 et génère un jeu Point & Click immédiatement jouable :
   - **Lieux (`locations`)** → Scènes jouables avec sorties automatiques entre les lieux, décors VGA 320×148 adaptés à l'ambiance et zones interactives extraites des éléments clés (`elements`).
   - **Protagoniste (`characters[0]`)** → Héros jouable (nom + couleur de dialogue).
   - **Personnages (`characters`)** → PNJ placés dans leurs scènes correspondantes (selon les beats `scenes["0".."12"]`).
   - **Dialogues de scénario (`dialogue` / `goal` / `arc`)** → Arbres de dialogues à embranchements directement jouables via la Pièce d'Or MI3.
   - **Objets (`items`)** → Inventaire du Coffre Pirate (objets possédés par le héros) ou objets ramassables dans le décor.
   - **Faits canoniques (`canonFacts`)** → Drapeaux d'état (`flags`) du moteur de jeu.

### Importer uniquement des personnages depuis HappyScenar (à la carte)
Si vous voulez récupérer un ou plusieurs personnages déjà créés dans **HappyScenar** (ou **HappyForge**) sans remplacer votre jeu actuel :
1. Ouvrez l'onglet **`🧑 Personnages`** et cliquez sur **`📥 Importer depuis HappyScenar (.json)`** *(également accessible via `🔗 Suite Happy`)*.
2. Chargez votre `.json` HappyScenar ou collez le JSON d'un projet (ou d'un seul personnage).
3. HappyMonkey lit directement l'objet **`spStudioConfig`** de chaque personnage HappyScenar (`skinColor`, `hair`, `hairColor`, `hat`, `hatColor`, `facial`, `glasses`, `outfit`, `outfitColor`, `outfitAccent`, `prop`) et le traduit fidèlement en **3D Grim Fandango** / **MI3 HD**.
4. Pour chaque personnage affiché avec son aperçu 3D, choisissez en 1 clic : **`✏️ Éditer`** (dans le Générateur 360°), **`🦸 Héros`**, **`🧑 + PNJ`** (avec ses répliques de scénario, son objectif et son secret) ou **`⚡ Tout ajouter comme PNJ`**.

### Exporter vers HappyScenar
Dans la modale **🔗 Suite Happy**, cliquez sur **« 📤 Télécharger .json HappyScenar »** ou **« 📋 Copier JSON HappyScenar »** pour réouvrir votre jeu Point & Click dans **HappyScenar v145** (avec tous les champs attendus, y compris **`spStudioConfig`** complet pour chaque personnage créé dans HappyMonkey).

---

## ✨ Fonctionnalités principales

- **Triple Moteur Graphique (commutable en direct dans l'éditeur et en jeu)** :
  - **🎨 Peint HD — *Monkey Island 3*** (`960×444` anti-aliasé) : décors peints à la main (dégradés de ciel, lune halo, vagues animées, cheminée crépitante, braises, lucioles, palmiers courbés) et personnages cel-shaded aux courbes Bézier avec clignement d'yeux automatique.
  - **💀 2.5D Low-Poly — *Grim Fandango*** (`960×444`) : décors **Film Noir / Art Déco / Día de los Muertos** (faisceaux lumineux volumétriques diagonaux, arches dorées, néons Club Calavera) + **moteur 3D low-poly temps réel** 100 % JS pur (zéro dépendance externe) avec rotation fluide sur **360°**, suivi du regard des PNJ et morphologie **💀 Calavera** (*Manny Calavera*).
  - **🕹 Rétro VGA — *Monkey Island 1–2*** (`320×148`) : rendu pixel art classique authentique.
- **Interface de jeu Monkey Island 3** (*activée par défaut*) :
  - **Pièce d'Or radiale (Doublon)** au clic sur un objet ou un PNJ : 👁 *Regarder*, 💀 *Parler / Mordre*, ✋ *Prendre / Utiliser / Ouvrir*.
  - **Coffre Pirate d'inventaire** (bouton `Coffre`, clic droit ou touche `I`) avec combinaison d'objets et curseur d'objet tenu en main.
  - **Dialogues en bandeau bas** style MI3.
  - Mode **Classique MI1–2 (9 verbes SCUMM)** également disponible dans `⚙ Jeu & Verbes`.
- **Éditeur complet en 6 onglets** :
  - `🗺 Scènes & Zones` (hotspots, walkbox, sorties, règles *Quand / Si / Alors*).
  - `🧑 Personnages` (**Générateur de Personnages** modulaire 100 % sans IA : morphologie dont **💀 Calavera**, coiffure, chapeau, barbe/visage, tenue, accessoire dont perroquet/sabre/lanterne, aperçu animé Repos/Marche/Parle + **rotation 360° en 3D**, 8 archétypes rapides, générateur aléatoire, application directe en Héros ou PNJ avec dialogue auto-généré, et retouche pixel par pixel).
  - `🎒 Inventaire & Combos` (objets et combinaisons d'inventaire).
  - `💬 Dialogues` (arbres de choix conditionnels).
  - `🎨 Atelier Pixel Art` (éditeur pixel 16×16 / 24×32 / 160×74).
  - `⚙ Jeu & Verbes` (titre, héros, direction artistique MI3 HD / Grim 2.5D 3D / Pixel, style UI MI3 / MI1–2, verbes personnalisés).
- **Palette Suite Happy** : mode Studio Sombre (`#151412`) et mode Papier Chaud (`#f6f3ec`) alignés sur HappyForge (bouton `🌓`).
- **Démo jouable incluse** : *Le Secret du Singe d'Or* (3 scènes, énigmes, dialogues, SFX & musique chiptune Web Audio).
- **Export Jeu Autonome (`.html`)** : génère un fichier HTML unique contenant le moteur, les sprites, la musique et votre jeu complet, prêt à être partagé.

---

## 🚀 Lancer HappyMonkey

Ouvrez simplement `index.html` dans n'importe quel navigateur moderne (double-clic ou serveur statique local).
