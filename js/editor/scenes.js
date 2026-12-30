/**
 * HappyMonkey — Onglet Scènes : liste, CRUD, outils et fonds de scène.
 * Fichier : js/editor/scenes.js
 */

function setCanvasTool(tool) {
  canvasTool = tool;
  document.querySelectorAll('.canvas-tool-btn').forEach(btn => {
    const active = btn.dataset.tool === tool;
    btn.className = active
      ? 'canvas-tool-btn px-2.5 py-1 rounded text-xs font-semibold border bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
      : 'canvas-tool-btn px-2.5 py-1 rounded text-xs font-medium border bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:opacity-85';
  });
  const hints = {
    select: 'Cliquez sur un hotspot/PNJ pour le sélectionner, glissez pour le déplacer ou redimensionner (coin bas-droite).',
    hotspot: 'Cliquez et glissez sur la scène pour dessiner une nouvelle zone interactive (hotspot).',
    npc: 'Cliquez sur la scène pour placer un nouveau personnage non-joueur (PNJ).',
    walkbox: 'Glissez les sommets blancs, cliquez sur un (+) pour ajouter un point, clic droit sur un point pour le supprimer.',
    spawn: 'Cliquez sur la scène pour définir le point d\'apparition du héros.'
  };
  document.getElementById('tool-hint').textContent = hints[tool] || '';
  renderEditorCanvas();
}

function refreshSceneEditor() {
  const scene = getActiveScene();
  renderSceneList();
  renderHotspotList();
  if (scene) {
    document.getElementById('inp-scene-name').value = scene.name;
    document.getElementById('sel-scene-bg').value = scene.bgPreset || 'dock';
    const sMin = scene.walkScale?.min ?? 0.65;
    const sMax = scene.walkScale?.max ?? 1.15;
    document.getElementById('inp-scale-min').value = sMin;
    document.getElementById('inp-scale-max').value = sMax;
    document.getElementById('lbl-scale-min').textContent = sMin.toFixed(2);
    document.getElementById('lbl-scale-max').textContent = sMax.toFixed(2);
    const pImg = document.getElementById('inp-scene-img-prompt');
    const pVid = document.getElementById('inp-scene-vid-prompt');
    const pCut = document.getElementById('inp-scene-cutscene-url');
    if (pImg) pImg.value = scene.imagePrompt || '';
    if (pVid) pVid.value = scene.videoPrompt || '';
    if (pCut) pCut.value = scene.introCutsceneUrl || '';
    if (typeof syncSceneAudioControls === 'function') syncSceneAudioControls(scene);
    if (typeof syncSceneDepthControls === 'function') syncSceneDepthControls(scene);
    if (typeof syncSceneRegionsControls === 'function') syncSceneRegionsControls(scene);
  }
  if (typeof renderSceneVisualStatesPanel === 'function') renderSceneVisualStatesPanel();
  if (typeof renderSceneCutsceneLinkBox === 'function') renderSceneCutsceneLinkBox();
  renderInspector();
  renderEditorCanvas();
  syncPromptControlBars();
}

const HM_PROMPT_LANG_KEY = 'happymonkey_prompt_lang';
const HM_PROMPT_ENGINE_KEY = 'happymonkey_prompt_engine';

function getPromptLang() {
  try {
    const v = localStorage.getItem(HM_PROMPT_LANG_KEY);
    if (v === 'fr' || v === 'en') return v;
  } catch (e) {}
  return 'en';
}

function setPromptLang(lang) {
  const clean = lang === 'fr' ? 'fr' : 'en';
  try { localStorage.setItem(HM_PROMPT_LANG_KEY, clean); } catch (e) {}
  syncPromptControlBars();
  showToast(clean === 'fr' ? '🌐 Prompts IA basculés en Français (FR)' : '🌐 AI Prompts switched to English (EN)');
}

function togglePromptLang() {
  setPromptLang(getPromptLang() === 'fr' ? 'en' : 'fr');
}

function getPromptEngine() {
  try {
    const v = localStorage.getItem(HM_PROMPT_ENGINE_KEY);
    if (v === 'nanobanana' || v === 'midjourney' || v === 'flux') return v;
  } catch (e) {}
  return 'nanobanana';
}

function setPromptEngine(engine) {
  const clean = ['nanobanana', 'midjourney', 'flux'].includes(engine) ? engine : 'nanobanana';
  try { localStorage.setItem(HM_PROMPT_ENGINE_KEY, clean); } catch (e) {}
  syncPromptControlBars();
}

function syncPromptControlBars() {
  const lang = getPromptLang();
  const engine = getPromptEngine();
  document.querySelectorAll('[data-prompt-lang-toggle]').forEach(btn => {
    btn.textContent = lang === 'fr' ? '🇫🇷 FR → EN' : '🇬🇧 EN → FR';
    btn.title = lang === 'fr'
      ? 'Langue des prompts : Français (cliquer pour passer en Anglais)'
      : 'Langue des prompts : Anglais (cliquer pour passer en Français)';
    btn.dataset.lang = lang;
  });
  document.querySelectorAll('[data-prompt-engine-select]').forEach(sel => {
    if (sel.value !== engine) sel.value = engine;
  });
  if (typeof updateCharGenPromptPreview === 'function') updateCharGenPromptPreview();
  if (typeof updateSaeSpritesheetPromptPreview === 'function') updateSaeSpritesheetPromptPreview();
  if (typeof refreshItemPromptPreviews === 'function') refreshItemPromptPreviews();
}

function copyTextWithFeedback(txt, toastMsg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(txt).then(
      () => showToast(toastMsg),
      () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = txt;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          showToast(toastMsg);
        } catch (e) {
          prompt('Copiez ce prompt adapté :', txt);
        }
      }
    );
  } else {
    prompt('Copiez ce prompt adapté :', txt);
  }
}

function applyPromptEngineCalibration(body, engine, kind, lang, opts) {
  const eng = engine || getPromptEngine();
  const isFr = lang === 'fr';
  const extraNo = (opts?.excludeProps || '').trim();
  if (eng === 'midjourney') {
    const arMap = {
      scene_image: '16:9',
      scene_video: '16:9',
      char_turnaround: '3:2',
      char_portrait: '1:1',
      char_fullbody: '2:3',
      char_video_inset: '4:3',
      char_spritesheet_4dir: '1:1',
      char_spritesheet_full: '2:3',
      char_spritesheet_4x8: '1:2',
      char_spritesheet_4x10: '2:5',
      char_spritesheet_8x10: '4:5',
      char_spritesheet_8x11: '8:11',
      char_spritesheet_cycle: '16:9',
      item_icon: '1:1'
    };
    const sheetNoBase = 'text, labels, numbers, grid lines, boxes, borders, watermark, cropped limbs, inconsistent proportions, scenery background, fake checkerboard pattern, ground drop shadow, ladder, door, furniture, chest, props, environment objects, floor, wall';
    const noMap = {
      scene_image: 'characters, people, text, UI, watermark',
      scene_video: 'text, watermark, UI',
      char_turnaround: 'text, watermark, cropped limbs, extra limbs, busy background',
      char_portrait: 'text, watermark, UI, frame, cropped head',
      char_fullbody: 'text, watermark, cropped feet, cluttered background',
      char_video_inset: 'text, watermark, UI',
      char_spritesheet_4dir: sheetNoBase,
      char_spritesheet_full: sheetNoBase,
      char_spritesheet_4x8: sheetNoBase,
      char_spritesheet_4x10: sheetNoBase,
      char_spritesheet_8x10: sheetNoBase,
      char_spritesheet_8x11: sheetNoBase,
      char_spritesheet_cycle: sheetNoBase,
      item_icon: 'hands, people, characters, text, UI, watermark, background, scenery, floor, ground shadow, gradient, cluttered background'
    };
    const ar = arMap[kind] || '1:1';
    const baseNo = noMap[kind] || 'text, watermark';
    const no = extraNo ? `${baseNo}, ${extraNo}` : baseNo;
    return `${body} --ar ${ar} --style raw --v 6.1 --no ${no}`;
  }
  if (eng === 'flux') {
    const suffix = isFr
      ? 'Mise au point ultra-nette, séparation propre des contours, textures riches, contraste équilibré, zéro artefact.'
      : 'Ultra-sharp focus, crisp edge separation, rich micro-textures, balanced contrast, zero artifacts.';
    return `${body} ${suffix}`;
  }
  // Default: Nano Banana
  const nbSuffix = isFr
    ? 'Rendu studio cohérent Nano Banana, design constant, silhouette immédiatement lisible, asset prêt pour la production jeu.'
    : 'Coherent Nano Banana studio rendering, consistent visual identity, crisp readable silhouette, game-ready asset.';
  return `${body} ${nbSuffix}`;
}

function buildAdaptedPointClickPrompt(kind, rawPrompt, name, opts) {
  const cfg = opts || {};
  const lang = cfg.lang || getPromptLang();
  const engine = cfg.engine || getPromptEngine();
  const isFr = lang === 'fr';
  const art = getArtStyle();

  const styleMapEn = {
    webgl_pbr: 'cinematic 3D PBR diorama lighting, film noir volumetric shadows, realistic textures',
    grim_25d: 'Grim Fandango Remastered Art Deco film noir style, dramatic high-contrast lighting',
    mi3_hd: 'The Curse of Monkey Island (MI3) hand-painted 2D cel-shaded cartoon illustration, vibrant painterly brushwork',
    thimbleweed_neo: 'Thimbleweed Park neo-pixel art 320x148 style, crisp retro 1987 pixel edges with modern dynamic twilight lighting and neon bloom',
    retro_pixel: 'classic 1991 LucasArts VGA 320x148 pixel art, crisp dithering, 256-color palette'
  };
  const styleMapFr = {
    webgl_pbr: 'éclairage diorama 3D PBR cinématographique, ombres volumétriques film noir, textures réalistes',
    grim_25d: 'style Art Déco film noir façon Grim Fandango Remastered, éclairage dramatique très contrasté',
    mi3_hd: 'illustration 2D peinte à la main façon The Curse of Monkey Island (MI3), cel-shading expressif et coups de pinceau vibrants',
    thimbleweed_neo: 'néo-pixel art 320x148 façon Thimbleweed Park, pixels nets rétro 1987 avec éclairages dynamiques crépusculaires et halo néon',
    retro_pixel: 'pixel art classique LucasArts VGA 320x148 de 1991, tramage net, palette 256 couleurs'
  };
  const styleTag = (isFr ? styleMapFr[art] : styleMapEn[art]) || (isFr ? styleMapFr.webgl_pbr : styleMapEn.webgl_pbr);
  const base = (rawPrompt || name || (isFr ? 'Scène de jeu d\'aventure' : 'Adventure scene')).trim().replace(/\.+$/, '');

  const bgMode = cfg.bgMode || 'transparent';
  const sheetBgDirective = (() => {
    if (bgMode === 'chroma_green') {
      return isFr
        ? 'isolé sur fond vert Chroma Key uni parfaitement plat (#00FF00), sans dégradé, sans décor et sans ombre portée au sol, prêt pour détourage Chroma Key'
        : 'isolated on a perfectly flat uniform chroma-key green background (#00FF00), zero gradient, no scenery, no cast ground shadow, ready for chroma-key transparency removal';
    }
    if (bgMode === 'chroma_magenta') {
      return isFr
        ? 'isolé sur fond magenta Chroma Key uni parfaitement plat (#FF00FF), sans dégradé, sans décor et sans ombre portée au sol, prêt pour détourage Chroma Key'
        : 'isolated on a perfectly flat uniform chroma-key magenta background (#FF00FF), zero gradient, no scenery, no cast ground shadow, ready for chroma-key transparency removal';
    }
    return isFr
      ? 'sur FOND 100 % TRANSPARENT (PNG avec canal alpha transparent, aucune couleur de fond, aucun faux damier gris/blanc, aucun décor ni ombre au sol)'
      : 'on a 100% TRANSPARENT BACKGROUND (PNG with true alpha transparency channel, completely empty transparent backdrop, NO fake grey/white checkerboard pattern, NO scenery or ground shadow)';
  })();

  const extraExcl = (cfg.excludeProps || '').trim();
  const mimeRule = isFr
    ? `Personnage seul en mime, MAINS STRICTEMENT VIDES${extraExcl ? `, SANS ${extraExcl}` : ''}, sans aucun objet ni décor`
    : `Isolated character alone in pantomime, STRICTLY EMPTY HANDS${extraExcl ? `, NO ${extraExcl}` : ''}, zero props, zero scenery`;

  let body = '';
  if (kind === 'scene_image') {
    body = isFr
      ? `${base}. Décor de jeu d'aventure Point & Click, ${styleTag}, plan large fixe horizontal (format 16:9), sol dégagé au premier plan pour la marche du personnage (walkbox), profondeur atmosphérique, SANS personnage, SANS foule, SANS texte, SANS interface.`
      : `${base}. Point-and-click adventure game background, ${styleTag}, wide fixed horizontal establishing camera (16:9 aspect ratio), clear open foreground floor space for character walking (walkbox), atmospheric depth, NO characters, NO people, NO text, NO UI.`;
  } else if (kind === 'scene_video') {
    body = isFr
      ? `${base}. Cinématique d'introduction Point & Click fluide de 5 secondes, ${styleTag}, lent travelling avant atmosphérique, mouvements d'ambiance subtils, cadrage cinémascope, sans texte incrusté.`
      : `${base}. Smooth 5-second cinematic point-and-click game intro cut-scene, ${styleTag}, slow atmospheric camera push-in, subtle ambient motion, widescreen letterbox framing, no text overlay.`;
    return body;
  } else if (kind === 'char_turnaround') {
    body = isFr
      ? `${base}. Planche turnaround complète de personnage pour jeu d'aventure Point & Click (3 vues alignées côte à côte : vue de face, vue de profil, vue de dos), posture neutre debout de la tête aux pieds avec chaussures visibles, mêmes proportions et même tenue exactes sur les 3 vues, ${styleTag}, isolé sur fond uni neutre pour détourage facile, silhouette nette, SANS texte.`
      : `${base}. Complete character turnaround reference sheet for a point-and-click adventure game (3 aligned full-body views side by side: front view, side profile view, back view), upright neutral standing pose head-to-toe with footwear visible, identical outfit and proportions across all 3 views, ${styleTag}, isolated on clean solid neutral background for easy cutout, crisp silhouette, NO text.`;
  } else if (kind === 'char_portrait') {
    body = isFr
      ? `${base}. Portrait buste de dialogue (tête et épaules) pour encart de conversation de jeu Point & Click, visage expressif, cadrage carré 1:1 centré, ${styleTag}, éclairage studio dramatique avec léger contre-jour, tenue et coiffure cohérentes, fond sobre et lisible, SANS texte ni cadre UI.`
      : `${base}. Expressive character dialogue portrait (head and shoulders bust shot) for a point-and-click adventure conversation box, centered 1:1 framing, ${styleTag}, dramatic studio lighting with subtle rim light, consistent outfit and facial features, clean uncluttered backdrop, NO text, NO UI frame.`;
  } else if (kind === 'char_fullbody') {
    body = isFr
      ? `${base}. Sprite de personnage en pied pour jeu d'aventure Point & Click, ${styleTag}, vue de trois-quarts, visible de la tête aux pieds avec chaussures, isolé sur fond uni neutre pour détourage facile, silhouette nette, SANS texte.`
      : `${base}. Full-body standing character sprite for a point-and-click adventure game, ${styleTag}, 3/4 side view, head-to-toe visible with boots, isolated on clean solid neutral background for easy cutout, crisp silhouette, NO text.`;
  } else if (kind === 'char_spritesheet_4dir') {
    body = isFr
      ? `${base}. Feuille de sprites (spritesheet) d'animation de jeu Point & Click en grille orthographique stricte de 4 colonnes × 4 lignes (16 poses en pied régulièrement espacées, format carré 1:1) : Ligne 1 = cycle de marche 4 temps vers le BAS (face caméra) ; Ligne 2 = cycle de marche 4 temps vers la GAUCHE (profil gauche) ; Ligne 3 = cycle de marche 4 temps vers la DROITE (profil droit) ; Ligne 4 = cycle de marche 4 temps vers le HAUT (vue de dos). Personnage rigoureusement identique sur les 16 cases (même taille, même ligne de sol aux pieds, mêmes couleurs et vêtements), ${mimeRule}, ${styleTag}, ${sheetBgDirective}, SANS traits de grille visibles, SANS bordure, SANS texte ni numéro.`
      : `${base}. Game animation character sprite sheet arranged in a strict 4 columns × 4 rows orthographic grid (16 evenly spaced full-body frames, 1:1 square layout): Row 1 = 4-frame walk cycle facing DOWN (front view); Row 2 = 4-frame walk cycle facing LEFT (left side profile); Row 3 = 4-frame walk cycle facing RIGHT (right side profile); Row 4 = 4-frame walk cycle facing UP (back view). Strictly identical character height, centered feet baseline, exact same outfit and colors across all 16 frames, ${mimeRule}, ${styleTag}, ${sheetBgDirective}, NO drawn grid lines, NO borders, NO text, NO labels or numbers.`;
  } else if (kind === 'char_spritesheet_4x8') {
    body = isFr
      ? `${base}. Feuille de sprites (spritesheet) complète de personnage Point & Click en grille orthographique stricte de 4 colonnes × 8 lignes (32 poses en pied régulièrement espacées, ratio 1:2) : Ligne 1 = Phase d'attente / Idle (4 frames : posture neutre, respiration subtile, clignement d'yeux, léger balancement) ; Ligne 2 = Marche vers le BAS (4 frames vue de face) ; Ligne 3 = Marche vers la GAUCHE (4 frames profil gauche) ; Ligne 4 = Marche vers la DROITE (4 frames profil droit) ; Ligne 5 = Marche vers le HAUT (4 frames vue de dos) ; Ligne 6 = Parole / Talk (4 frames : bouche ouverte/fermée et gestes expressifs des mains) ; Ligne 7 = Action Utiliser / Ouvrir / Donner (4 frames : bras tendu à mi-hauteur dans le vide) ; Ligne 8 = Ramasser au sol / Se pencher (4 frames : flexion, saisie basse dans le vide, redressement). Personnage strictement identique sur les 32 cases (même taille, même ligne de sol aux pieds, mêmes vêtements et couleurs), ${mimeRule}, ${styleTag}, ${sheetBgDirective}, SANS traits de grille visibles, SANS bordure, SANS texte ni numéro.`
      : `${base}. Complete point-and-click adventure character animation sprite sheet arranged in a strict 4 columns × 8 rows orthographic grid (32 evenly spaced full-body frames, 1:2 vertical ratio): Row 1 = Idle waiting cycle (4 frames: neutral stance, subtle breathing, eye blink, gentle sway); Row 2 = Walk DOWN (4-frame front view walk cycle); Row 3 = Walk LEFT (4-frame left profile walk cycle); Row 4 = Walk RIGHT (4-frame right profile walk cycle); Row 5 = Walk UP (4-frame back view walk cycle); Row 6 = Talking cycle (4 frames: expressive open/closed mouth and hand gestures); Row 7 = Action Use/Open/Give (4 frames: arm reaching forward in empty air at mid height and returning); Row 8 = Pick up low / Crouch (4 frames: bending down, miming grabbing in empty air near ground, standing back up). Strictly identical character height, centered feet baseline, exact same outfit and palette across all 32 frames, ${mimeRule}, ${styleTag}, ${sheetBgDirective}, NO drawn grid lines, NO borders, NO text or numbers.`;
  } else if (kind === 'char_spritesheet_8x10') {
    body = isFr
      ? `${base}.
Feuille d'animation 2D (spritesheet) de jeu Point & Click style LucasArts, grille orthographique stricte 8 colonnes × 10 lignes (80 poses en pied, ratio vertical 2:3).
RÈGLE D'ANIMATION FLUIDE CRITIQUE : chacune des 8 colonnes DOIT montrer une image-clé progressive distincte (JAMAIS figée ni dupliquée). Les marches de profil (Lignes 3 & 4) suivent le cycle continu en 8 temps de Richard Williams avec rebond sinusoïdal de la tête et croisement complet des jambes :
- Col 1 (Contact A — foulée 100%) : jambe côté caméra loin devant (attaque talon), jambe côté ombre loin derrière (poussée pointe) ; tête basse.
- Col 2 (Descente/Amorti A — foulée 60%) : genou avant fléchit pour absorber le poids, talon arrière décolle ; tête au plus bas.
- Col 3 (Passage/Croisement A — écart 0%) : jambes superposées en pilier vertical ; genou côté ombre fléchit et passe DEVANT la jambe d'appui ; tête remonte.
- Col 4 (Extension haute A — 50% avant) : pied côté ombre lancé en avant à hauteur du tibia pendant que la jambe d'appui pousse sur la pointe ; tête au plus haut.
- Col 5 (Contact B — foulée 100% INVERSÉE) : jambe côté ombre désormais plantée loin DEVANT (talon), jambe côté caméra loin DERRIÈRE ; tête basse.
- Col 6 (Descente/Amorti B — foulée 60%) : genou côté ombre fléchit, talon côté caméra décolle ; tête au plus bas.
- Col 7 (Passage/Croisement B — écart 0%) : jambes superposées ; genou côté caméra passe DEVANT la jambe d'appui ; tête remonte.
- Col 8 (Extension haute B — 50% avant) : pied côté caméra lancé en avant pendant la poussée arrière, bouclant sur Col 1 ; tête au plus haut.
Balancier opposé fluide des bras sur 8 angles progressifs.
${mimeRule}, ${styleTag}, ${sheetBgDirective}.
Ligne 1 : Attente / Idle (8 frames progressives : inspiration/expiration, clignement d'yeux, léger transfert d'appui).
Ligne 2 : Marche BAS vue de face (8 frames progressives : pas droit/gauche alternés, genoux et rebond de tête).
Ligne 3 : Marche GAUCHE profil gauche (8 frames suivant exactement le cycle Col 1-8 face à gauche).
Ligne 4 : Marche DROITE profil droit (8 frames suivant exactement le cycle Col 1-8 face à droite).
Ligne 5 : Marche HAUT vue de dos (8 frames progressives alternées vues de dos).
Ligne 6 : Parole (8 frames progressives : cycle bouche lip-sync et gestes fluides mains vides).
Ligne 7 : Action Utiliser/Ouvrir (8 frames progressives : élan, bras tendu dans le vide, appui, retrait).
Ligne 8 : Ramasser au sol (8 frames progressives : pas, flexion genoux, accroupissement complet, saisie dans le vide, relevé, debout).
Ligne 9 : Observer / Réfléchir (8 frames progressives : main au menton, tête penchée, plissement des yeux, hochement, main abaissée).
Ligne 10 : Réaction / Émotion (8 frames progressives : sursaut, recul, double-prise, haussement d'épaules, poing victorieux).
Taille constante et pieds alignés sur les 80 cases. SANS traits de grille, SANS cadre, SANS texte. Silhouette nette prête pour le jeu.`
      : `${base}.
2D LucasArts point-and-click character sprite sheet, strict 8 columns × 10 rows orthographic grid (80 full-body frames, 2:3 vertical aspect ratio).
CRITICAL SMOOTH ANIMATION RULE: Every single one of the 8 columns MUST show a distinct, evenly spaced progressive keyframe — NEVER duplicate or freeze poses across adjacent columns. Side-profile walks (Rows 3 & 4) follow a continuous 8-step Richard Williams walk cycle with sinusoidal head bobbing and full leg crossover:
- Col 1 (Contact A — 100% wide stride): Front-side leg extended far forward (heel strike), shadow-side leg extended far back (toe push); head low.
- Col 2 (Down/Recoil A — 60% stride): Front knee bends slightly to absorb weight, shadow-side heel lifts off ground behind; head lowest.
- Col 3 (Passing/Crossover A — 0% gap): Legs overlap vertically into a single pillar; shadow-side knee bends and passes directly IN FRONT OF standing leg; head rising.
- Col 4 (High Reach A — 50% forward): Shadow-side foot swings forward in mid-air at shin height ahead of body while standing leg pushes onto toes behind; head highest.
- Col 5 (Contact B — 100% wide stride SWAPPED): Shadow-side leg now planted far FORWARD (heel strike overlapping in front), front-side leg now trailing far BACK; head low.
- Col 6 (Down/Recoil B — 60% stride): Shadow-side knee bends slightly to absorb weight, front-side heel lifts off ground behind; head lowest.
- Col 7 (Passing/Crossover B — 0% gap): Legs overlap vertically into a single pillar; front-side knee bends and passes directly IN FRONT OF standing leg; head rising.
- Col 8 (High Reach B — 50% forward): Front-side foot swings forward in mid-air at shin height ahead of body while standing leg pushes onto toes behind, looping seamlessly into Col 1; head highest.
Opposite arms swing smoothly through 8 progressive angles.
${mimeRule}, ${styleTag}, ${sheetBgDirective}.
Row 1: Idle waiting (8 distinct progressive frames: smooth inhale/exhale cycle, blink, subtle weight shift).
Row 2: Walk DOWN front view (8 distinct progressive frames: smooth alternating left/right steps with clear knee lift and head bob).
Row 3: Walk LEFT side profile (8 distinct progressive frames following the exact Col 1-8 smooth walk cycle facing left).
Row 4: Walk RIGHT side profile (8 distinct progressive frames following the exact Col 1-8 smooth walk cycle facing right).
Row 5: Walk UP back view (8 distinct progressive frames: smooth alternating left/right steps from behind).
Row 6: Talking (8 distinct progressive frames: smooth lip-sync mouth cycle & fluid empty-hand gestures).
Row 7: Action Use/Open (8 distinct progressive frames: wind-up, reach forward in empty air, press, retract).
Row 8: Pick up low (8 distinct progressive frames: step in, bend knees, full crouch, empty-air grab, lift, rise, stand).
Row 9: Examine/Think (8 distinct progressive frames: raise hand to chin, tilt head, squint, nod, lower hand).
Row 10: Reaction/Emotion (8 distinct progressive frames: startle, recoil, double-take, shrug, fist-pump triumph).
Consistent scale and foot baseline across all 80 frames. NO grid lines, NO borders, NO text. Crisp readable silhouette, game-ready asset.`;
  } else if (kind === 'char_spritesheet_8x11') {
    body = isFr
      ? `${base}.
Feuille d'animation 2D (spritesheet) de jeu Point & Click style LucasArts, grille orthographique stricte 8 colonnes × 11 lignes (88 poses en pied, ratio vertical 8:11).
RÈGLE D'ANIMATION FLUIDE CRITIQUE : chacune des 8 colonnes DOIT montrer une image-clé progressive distincte (JAMAIS figée ni dupliquée). Les marches de profil (Lignes 3 & 4) suivent le cycle continu en 8 temps de Richard Williams avec rebond sinusoïdal de la tête et croisement complet des jambes :
- Col 1 (Contact A — foulée 100%) : jambe côté caméra loin devant (attaque talon), jambe côté ombre loin derrière (poussée pointe) ; tête basse.
- Col 2 (Descente/Amorti A — foulée 60%) : genou avant fléchit pour absorber le poids, talon arrière décolle ; tête au plus bas.
- Col 3 (Passage/Croisement A — écart 0%) : jambes superposées en pilier vertical ; genou côté ombre fléchit et passe DEVANT la jambe d'appui ; tête remonte.
- Col 4 (Extension haute A — 50% avant) : pied côté ombre lancé en avant à hauteur du tibia pendant que la jambe d'appui pousse sur la pointe ; tête au plus haut.
- Col 5 (Contact B — foulée 100% INVERSÉE) : jambe côté ombre désormais plantée loin DEVANT (talon), jambe côté caméra loin DERRIÈRE ; tête basse.
- Col 6 (Descente/Amorti B — foulée 60%) : genou côté ombre fléchit, talon côté caméra décolle ; tête au plus bas.
- Col 7 (Passage/Croisement B — écart 0%) : jambes superposées ; genou côté caméra passe DEVANT la jambe d'appui ; tête remonte.
- Col 8 (Extension haute B — 50% avant) : pied côté caméra lancé en avant pendant la poussée arrière, bouclant sur Col 1 ; tête au plus haut.
Balancier opposé fluide des bras sur 8 angles progressifs.
${mimeRule}, ${styleTag}, ${sheetBgDirective}.
Ligne 1 : Attente / Idle (8 frames progressives : inspiration/expiration, clignement d'yeux, léger transfert d'appui).
Ligne 2 : Marche BAS vue de face (8 frames progressives : pas droit/gauche alternés, genoux et rebond de tête).
Ligne 3 : Marche GAUCHE profil gauche (8 frames suivant exactement le cycle Col 1-8 face à gauche).
Ligne 4 : Marche DROITE profil droit (8 frames suivant exactement le cycle Col 1-8 face à droite).
Ligne 5 : Marche HAUT vue de dos (8 frames progressives alternées vues de dos).
Ligne 6 : Parole (8 frames progressives : cycle bouche lip-sync et gestes fluides mains vides).
Ligne 7 : Action Utiliser/Ouvrir (8 frames progressives : élan, bras tendu dans le vide, appui, retrait).
Ligne 8 : Ramasser au sol (8 frames progressives : pas, flexion genoux, accroupissement complet, saisie dans le vide, relevé, debout).
Ligne 9 : Observer / Réfléchir (8 frames progressives : main au menton, tête penchée, plissement des yeux, hochement, main abaissée).
Ligne 10 : Réaction / Émotion (8 frames progressives : sursaut, recul, double-prise, haussement d'épaules, poing victorieux).
Ligne 11 : Ennui / Impatience en attente prolongée (8 frames progressives : regard dans le vide, soupir, bras croisés, coup d'œil discret à l'heure, lent transfert d'appui, bâillement contenu).
Taille constante et pieds alignés sur les 88 cases. SANS traits de grille, SANS cadre, SANS texte. Silhouette nette prête pour le jeu.`
      : `${base}.
2D LucasArts point-and-click character sprite sheet, strict 8 columns × 11 rows orthographic grid (88 full-body frames, 8:11 vertical aspect ratio).
CRITICAL SMOOTH ANIMATION RULE: Every single one of the 8 columns MUST show a distinct, evenly spaced progressive keyframe — NEVER duplicate or freeze poses across adjacent columns. Side-profile walks (Rows 3 & 4) follow a continuous 8-step Richard Williams walk cycle with sinusoidal head bobbing and full leg crossover:
- Col 1 (Contact A — 100% wide stride): Front-side leg extended far forward (heel strike), shadow-side leg extended far back (toe push); head low.
- Col 2 (Down/Recoil A — 60% stride): Front knee bends slightly to absorb weight, shadow-side heel lifts off ground behind; head lowest.
- Col 3 (Passing/Crossover A — 0% gap): Legs overlap vertically into a single pillar; shadow-side knee bends and passes directly IN FRONT OF standing leg; head rising.
- Col 4 (High Reach A — 50% forward): Shadow-side foot swings forward in mid-air at shin height ahead of body while standing leg pushes onto toes behind; head highest.
- Col 5 (Contact B — 100% wide stride SWAPPED): Shadow-side leg now planted far FORWARD (heel strike overlapping in front), front-side leg now trailing far BACK; head low.
- Col 6 (Down/Recoil B — 60% stride): Shadow-side knee bends slightly to absorb weight, front-side heel lifts off ground behind; head lowest.
- Col 7 (Passing/Crossover B — 0% gap): Legs overlap vertically into a single pillar; front-side knee bends and passes directly IN FRONT OF standing leg; head rising.
- Col 8 (High Reach B — 50% forward): Front-side foot swings forward in mid-air at shin height ahead of body while standing leg pushes onto toes behind, looping seamlessly into Col 1; head highest.
Opposite arms swing smoothly through 8 progressive angles.
${mimeRule}, ${styleTag}, ${sheetBgDirective}.
Row 1: Idle waiting (8 distinct progressive frames: smooth inhale/exhale cycle, blink, subtle weight shift).
Row 2: Walk DOWN front view (8 distinct progressive frames: smooth alternating left/right steps with clear knee lift and head bob).
Row 3: Walk LEFT side profile (8 distinct progressive frames following the exact Col 1-8 smooth walk cycle facing left).
Row 4: Walk RIGHT side profile (8 distinct progressive frames following the exact Col 1-8 smooth walk cycle facing right).
Row 5: Walk UP back view (8 distinct progressive frames: smooth alternating left/right steps from behind).
Row 6: Talking (8 distinct progressive frames: smooth lip-sync mouth cycle & fluid empty-hand gestures).
Row 7: Action Use/Open (8 distinct progressive frames: wind-up, reach forward in empty air, press, retract).
Row 8: Pick up low (8 distinct progressive frames: step in, bend knees, full crouch, empty-air grab, lift, rise, stand).
Row 9: Examine/Think (8 distinct progressive frames: raise hand to chin, tilt head, squint, nod, lower hand).
Row 10: Reaction/Emotion (8 distinct progressive frames: startle, recoil, double-take, shrug, fist-pump triumph).
Row 11: Boredom / Long idle (8 distinct progressive frames: blank stare into space, sigh, arms crossed, discreetly checking the time, slow weight shift, suppressed yawn).
Consistent scale and foot baseline across all 88 frames. NO grid lines, NO borders, NO text. Crisp readable silhouette, game-ready asset.`;
  } else if (kind === 'char_spritesheet_4x10') {
    body = isFr
      ? `${base}. Master spritesheet ultra-complète de personnage pour jeu d'aventure Point & Click (style LucasArts / AGS Studio) en grille orthographique stricte de 4 colonnes × 10 lignes (40 poses en pied régulièrement espacées, ratio 2:5) : Ligne 1 = Phase d'attente / Idle (4 frames : posture neutre debout, respiration, clignement des yeux, léger mouvement d'attente) ; Ligne 2 = Marche vers le BAS (4 frames vue de face) ; Ligne 3 = Marche vers la GAUCHE (4 frames profil gauche) ; Ligne 4 = Marche vers la DROITE (4 frames profil droit) ; Ligne 5 = Marche vers le HAUT (4 frames vue de dos) ; Ligne 6 = Parole / Dialogue (4 frames : expressions faciales parlantes et gestuelle des mains) ; Ligne 7 = Action Utiliser / Ouvrir / Pousser / Donner (4 frames : bras tendu vers l'avant dans le vide à mi-hauteur) ; Ligne 8 = Ramasser au sol / Accroupi (4 frames : flexion vers le bas, geste de saisie dans le vide, redressement) ; Ligne 9 = Observer / Réfléchir (4 frames : main au menton, tête inclinée, examen attentif) ; Ligne 10 = Réaction / Émotion (4 frames : haussement d'épaules surpris, geste expressif et triomphe). Personnage rigoureusement cohérent sur les 40 cases (même taille exacte, pieds alignés sur la même ligne de sol, vêtements et palette identiques), ${mimeRule}, ${styleTag}, ${sheetBgDirective}, SANS traits de grille visibles, SANS cadre, SANS texte ni numéro.`
      : `${base}. Master complete point-and-click adventure character sprite sheet (LucasArts / AGS Studio production standard) arranged in a strict 4 columns × 10 rows orthographic grid (40 evenly spaced full-body frames, 2:5 vertical ratio): Row 1 = Idle waiting cycle (4 frames: neutral standing pose, subtle breathing, eye blink, relaxed shift); Row 2 = Walk DOWN (4-frame front walk cycle); Row 3 = Walk LEFT (4-frame left profile walk cycle); Row 4 = Walk RIGHT (4-frame right profile walk cycle); Row 5 = Walk UP (4-frame back walk cycle); Row 6 = Talking / Dialogue (4 frames: expressive speaking mouth shapes and hand gestures); Row 7 = Action Use/Open/Push/Give (4 frames: arm extending forward in empty air at waist/chest height); Row 8 = Pick up low / Crouch (4 frames: bending down, miming reaching to ground in empty air, rising back up); Row 9 = Look / Examine / Think (4 frames: hand on chin, leaning slightly forward observing intently); Row 10 = Reaction / Emotion (4 frames: surprised shrug, expressive reaction, triumphant fist pump). Strictly identical character height, centered feet baseline, exact same outfit and colors across all 40 frames, ${mimeRule}, ${styleTag}, ${sheetBgDirective}, NO drawn grid lines, NO borders, NO text or numbers.`;
  } else if (kind === 'char_spritesheet_full') {
    body = isFr
      ? `${base}. Feuille de sprites (spritesheet) complète de personnage pour jeu Point & Click en grille orthographique stricte de 4 colonnes × 6 lignes (24 poses en pied régulièrement espacées, format 2:3) : Ligne 1 = Attente/Idle (4 frames respiration subtile et clignement) ; Ligne 2 = Marche vers le BAS (4 frames face) ; Ligne 3 = Marche vers la GAUCHE (4 frames profil gauche) ; Ligne 4 = Marche vers la DROITE (4 frames profil droit) ; Ligne 5 = Marche vers le HAUT (4 frames dos) ; Ligne 6 = Parole expressive (2 frames bouche/gestes) puis Action prendre/utiliser (2 frames bras tendu dans le vide). Personnage strictement cohérent sur les 24 cases (mêmes proportions, même alignement des pieds, mêmes vêtements), ${mimeRule}, ${styleTag}, ${sheetBgDirective}, SANS traits de grille, SANS cadre, SANS texte ni numéro.`
      : `${base}. Complete point-and-click character animation sprite sheet arranged in a strict 4 columns × 6 rows orthographic grid (24 evenly spaced full-body frames, 2:3 layout): Row 1 = Idle breathing/blinking (4 frames); Row 2 = Walk cycle facing DOWN (4 frames front view); Row 3 = Walk cycle facing LEFT (4 frames left profile); Row 4 = Walk cycle facing RIGHT (4 frames right profile); Row 5 = Walk cycle facing UP (4 frames back view); Row 6 = Talking gestures (2 expressive frames) followed by Action reach/pickup pose in empty air (2 frames). Strictly consistent character height, foot baseline alignment, identical outfit and palette across all 24 frames, ${mimeRule}, ${styleTag}, ${sheetBgDirective}, NO drawn grid lines, NO borders, NO text or numbers.`;
  } else if (kind === 'char_spritesheet_cycle') {
    const cols = Math.max(2, Math.min(12, parseInt(cfg.cols, 10) || 4));
    const cycId = cfg.cycleId || 'walk_right';
    const cycDescFr = {
      idle: 'cycle d\'attente (Idle) : posture debout de face/3/4, respiration subtile, léger mouvement des mains et clignement des yeux',
      walk_right: 'cycle de marche vers la DROITE (profil droit) : contact pied avant, passage, contact pied opposé, passage',
      walk_left: 'cycle de marche vers la GAUCHE (profil gauche) : contact pied avant, passage, contact pied opposé, passage',
      walk_up: 'cycle de marche vers le HAUT (vue de dos) : balancement naturel des bras et des jambes de dos',
      walk_down: 'cycle de marche vers le BAS (vue de face) : pas alternés vers la caméra',
      talk: 'cycle de parole (Talk) : expressions faciales animées, bouche ouverte/fermée et gestes expressifs des mains',
      action: 'cycle d\'action (Utiliser / Ouvrir / Donner) : bras tendu à mi-hauteur dans le vide pour mimer l\'action devant le personnage',
      pickup_low: 'cycle de ramassage au sol (Accroupi) : flexion des genoux, main mimant une saisie basse dans le vide, puis redressement',
      look: 'cycle d\'observation / réflexion (Regarder) : main au menton, posture attentive en train d\'examiner',
      react: 'cycle de réaction / émotion : haussement d\'épaules surpris, expression marquée ou geste de victoire'
    };
    const cycDescEn = {
      idle: 'Idle cycle: upright 3/4 standing pose with subtle breathing, gentle hand sway, and eye blink',
      walk_right: 'Walk RIGHT cycle (right side profile): contact, passing, opposite contact, passing stride frames',
      walk_left: 'Walk LEFT cycle (left side profile): contact, passing, opposite contact, passing stride frames',
      walk_up: 'Walk UP cycle (back view): natural alternating footsteps and arm swing walking away',
      walk_down: 'Walk DOWN cycle (front view): natural alternating footsteps walking toward camera',
      talk: 'Talking cycle: expressive mouth open/closed shapes with subtle hand gestures',
      action: 'Action cycle (Use / Open / Give): reaching forward with hand in empty air at chest/waist height to mime activating an object',
      pickup_low: 'Low pickup / Crouch cycle: bending knees, miming reaching to ground in empty air, standing back up',
      look: 'Look / Examine / Think cycle: hand on chin, leaning slightly forward observing intently',
      react: 'Reaction / Emotion cycle: surprised shrug, expressive reaction, or triumphant gesture'
    };
    const customLbl = (cfg.cycleLabel || '').trim();
    const fallbackCustom = customLbl
      ? (isFr
        ? `cycle d'action personnalisé « ${customLbl} » : décomposition fluide en ${cols} poses clés expressives illustrant uniquement la gestuelle du personnage en mime dans le vide`
        : `custom action animation cycle "${customLbl}": smooth ${cols}-frame keyframe breakdown showing ONLY the character's pantomime body pose in empty air`)
      : (isFr ? cycDescFr.walk_right : cycDescEn.walk_right);
    const desc = (isFr ? cycDescFr[cycId] : cycDescEn[cycId]) || fallbackCustom;
    body = isFr
      ? `${base}. Bande horizontale de spritesheet d'animation (${cols} colonnes × 1 ligne, ${cols} poses en pied régulièrement espacées côte à côte) pour jeu Point & Click — ${desc}. ${mimeRule}. Personnage strictement identique sur les ${cols} cases (même taille, pieds alignés sur la même ligne de sol, tenue et couleurs constantes), ${styleTag}, ${sheetBgDirective}, SANS traits de grille, SANS texte ni numéro.`
      : `${base}. Horizontal game animation sprite strip (${cols} columns × 1 row, ${cols} evenly spaced full-body frames side by side) for a point-and-click adventure game — ${desc}. ${mimeRule}. Strictly identical character height, centered foot baseline, exact same outfit and colors across all ${cols} frames, ${styleTag}, ${sheetBgDirective}, NO drawn grid lines, NO borders, NO text or numbers.`;
  } else if (kind === 'char_video_inset') {
    body = isFr
      ? `${base}. Boucle vidéo portrait parlant (4 à 6 secondes) pour encart de dialogue Point & Click (format 4:3), ${styleTag}, clignements d'yeux subtils, mouvements de lèvres et légers hochements de tête expressifs, éclairage studio en contre-jour, sans texte.`
      : `${base}. Talking head portrait loop (4-6 seconds) for a point-and-click dialogue video inset box (4:3 framing), ${styleTag}, subtle expressive eye blinks, lip movement and head gestures, moody backlit studio rim light, no text.`;
    return body;
  } else {
    // item_icon (default)
    body = isFr
      ? `${base}. Icône d'objet d'inventaire isolée pour jeu d'aventure Point & Click, objet unique centré, silhouette forte et immédiatement lisible en petite taille, ${styleTag}, sur FOND 100 % TRANSPARENT (PNG avec canal alpha transparent, aucune couleur de fond, aucun décor, aucune ombre portée au sol, aucun faux damier gris/blanc), éclairage propre, SANS main, SANS personnage, SANS texte ni interface.`
      : `${base}. Isolated single point-and-click inventory item icon, centered object, bold immediately readable silhouette even at small icon size, ${styleTag}, on a 100% TRANSPARENT BACKGROUND (PNG with true alpha transparency channel, absolutely no backdrop color, no scenery, no ground shadow, no fake grey/white checkerboard pattern), crisp studio lighting, NO hands, NO characters, NO text, NO UI.`;
  }

  return applyPromptEngineCalibration(body, engine, kind, lang, cfg);
}

function copyAdaptedScenePrompt(mode) {
  const sc = getActiveScene();
  if (!sc) return;
  const txt = mode === 'video'
    ? buildAdaptedPointClickPrompt('scene_video', sc.videoPrompt || sc.imagePrompt || sc.happyDescription, sc.name)
    : buildAdaptedPointClickPrompt('scene_image', sc.imagePrompt || sc.happyDescription, sc.name);
  const langTag = getPromptLang().toUpperCase();
  copyTextWithFeedback(txt, `✨ Prompt ${mode === 'video' ? 'Cut-scene Vidéo' : 'Décor Point & Click'} (${langTag}) copié !`);
}

function uploadSceneIntroCutscene(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const sc = getActiveScene();
  if (!sc) return;
  if (file.size > 12 * 1024 * 1024) {
    // Large local video: use session ObjectURL so localStorage quota isn't blown
    sc.introCutsceneUrl = URL.createObjectURL(file);
    refreshSceneEditor();
    showToast(`🎬 Vidéo « ${file.name} » chargée pour la session (>12 Mo : utilisez une URL pour la sauvegarde JSON).`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    sc.introCutsceneUrl = reader.result;
    saveProject();
    refreshSceneEditor();
    showToast(`🎬 Cut-scene d'intro « ${file.name} » attachée à « ${sc.name} » !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function previewActiveSceneCutscene() {
  const sc = getActiveScene();
  if (!sc) return;
  setAppMode('play');
  setTimeout(() => {
    if (playState) {
      playCutscene({
        url: sc.introCutsceneUrl || '',
        title: sc.name,
        text: sc.happyDescription || project.meta.introLine || `Entrée dans ${sc.name}...`,
        prompt: sc.videoPrompt || sc.imagePrompt || '',
        stillUrl: sc.bgDataUrl || ''
      });
    }
  }, 120);
}

function renderSceneList() {
  const el = document.getElementById('scene-list');
  el.innerHTML = project.scenes.map(sc => {
    const active = sc.id === activeSceneId;
    const isStart = sc.id === project.meta.startSceneId;
    return `
      <button type="button" onclick="selectScene('${sc.id}')"
        class="w-full text-left px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 transition-colors ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'hover:bg-[var(--card)] text-[var(--foreground)]'}">
        <span class="truncate">${escHtml(sc.name)}</span>
        ${isStart ? '<span title="Scène de départ" class="shrink-0">★</span>' : ''}
      </button>`;
  }).join('');
}

function renderHotspotList() {
  const scene = getActiveScene();
  const el = document.getElementById('hotspot-list');
  const countEl = document.getElementById('scene-hotspot-count');
  if (!scene) { el.innerHTML = ''; countEl.textContent = '0'; return; }
  countEl.textContent = scene.hotspots.length;
  if (scene.hotspots.length === 0) {
    el.innerHTML = '<p class="text-xs text-[var(--muted-foreground)] italic px-1">Aucun hotspot</p>';
    return;
  }
  el.innerHTML = scene.hotspots.map(h => {
    const active = h.id === selectedHotspotId;
    const icon = h.type === 'npc' ? '👤' : h.type === 'exit' ? '🚪' : '📦';
    return `
      <button type="button" onclick="selectHotspot('${h.id}')"
        class="w-full text-left px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between gap-1.5 transition-colors ${active ? 'bg-[var(--card)] border border-[var(--primary)] font-semibold' : 'hover:bg-[var(--card)] text-[var(--foreground)] border border-transparent'}">
        <span class="truncate">${icon} ${escHtml(h.name)}</span>
        <span class="text-[11px] font-mono opacity-60">${(h.interactions || []).length}</span>
      </button>`;
  }).join('');
}

function selectScene(id) {
  activeSceneId = id;
  selectedHotspotId = null;
  refreshSceneEditor();
}

function selectHotspot(id) {
  selectedHotspotId = id;
  renderHotspotList();
  renderInspector();
  renderEditorCanvas();
}

function addNewScene() {
  const id = uid('scene');
  const presets = ['beach', 'jungle', 'ship', 'dock', 'tavern', 'cliff'];
  const bgPreset = presets[project.scenes.length % presets.length];
  project.scenes.push({
    id,
    name: 'Nouvelle Scène ' + (project.scenes.length + 1),
    bgPreset,
    bgDataUrl: '',
    spawn: { x: 160, y: 126 },
    walkScale: { min: 0.7, max: 1.15 },
    walkbox: [{ x: 18, y: 102 }, { x: 302, y: 102 }, { x: 308, y: 144 }, { x: 12, y: 144 }],
    hotspots: []
  });
  activeSceneId = id;
  selectedHotspotId = null;
  saveProject();
  refreshSceneEditor();
  showToast('Nouvelle scène créée');
}

function duplicateActiveScene() {
  const sc = getActiveScene();
  if (!sc) return;
  const copy = JSON.parse(JSON.stringify(sc));
  copy.id = uid('scene');
  copy.name = sc.name + ' (copie)';
  copy.hotspots.forEach(h => h.id = uid('hs'));
  project.scenes.push(copy);
  activeSceneId = copy.id;
  selectedHotspotId = null;
  saveProject();
  refreshSceneEditor();
  showToast('Scène dupliquée');
}

function deleteActiveScene() {
  if (project.scenes.length <= 1) {
    showToast('Impossible de supprimer la dernière scène.');
    return;
  }
  project.scenes = project.scenes.filter(s => s.id !== activeSceneId);
  if (project.meta.startSceneId === activeSceneId) {
    project.meta.startSceneId = project.scenes[0].id;
  }
  activeSceneId = project.scenes[0].id;
  selectedHotspotId = null;
  saveProject();
  refreshSceneEditor();
  showToast('Scène supprimée');
}

function setAsStartScene() {
  if (!activeSceneId) return;
  project.meta.startSceneId = activeSceneId;
  saveProject();
  renderSceneList();
  showToast('Définie comme scène de départ ★');
}

function updateSceneField(field, val) {
  const sc = getActiveScene();
  if (!sc) return;
  sc[field] = val;
  saveProject();
  renderSceneList();
}

function updateSceneBgPreset(val) {
  const sc = getActiveScene();
  if (!sc) return;
  sc.bgPreset = val;
  saveProject();
  renderEditorCanvas();
}

function updateWalkScale(key, val) {
  const sc = getActiveScene();
  if (!sc) return;
  if (!sc.walkScale) sc.walkScale = { min: 0.7, max: 1.15 };
  sc.walkScale[key] = val;
  document.getElementById('lbl-scale-' + key).textContent = val.toFixed(2);
  saveProject();
  renderEditorCanvas();
}

function uploadSceneBackground(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const sc = getActiveScene();
    if (!sc) return;
    sc.bgPreset = 'custom';
    sc.bgDataUrl = reader.result;
    document.getElementById('sel-scene-bg').value = 'custom';
    saveProject();
    const img = getCachedImage(sc.bgDataUrl);
    img.onload = () => renderEditorCanvas();
    renderEditorCanvas();
    showToast('Image de décor importée !');
  };
  reader.readAsDataURL(file);
}

function openPixelArtForScene() {
  setEditorTab('pixelart');
  document.getElementById('pa-mode').value = 'bg';
  switchPixelArtMode('bg');
}

function syncSceneAudioControls(sc) {
  const musSel = document.getElementById('sel-scene-music');
  const footSel = document.getElementById('sel-scene-footsteps');
  const customRow = document.getElementById('scene-music-custom-row');
  const urlInp = document.getElementById('inp-scene-music-url');
  const prevBtn = document.getElementById('btn-preview-scene-music');
  if (musSel && typeof MUSIC_TRACKS !== 'undefined') {
    musSel.innerHTML = Object.entries(MUSIC_TRACKS)
      .map(([k, lbl]) => `<option value="${escHtml(k)}">${escHtml(lbl)}</option>`)
      .join('');
    musSel.value = sc?.musicTrack || 'auto';
  }
  if (footSel && typeof FOOTSTEP_SURFACES !== 'undefined') {
    footSel.innerHTML = Object.entries(FOOTSTEP_SURFACES)
      .map(([k, lbl]) => `<option value="${escHtml(k)}">${escHtml(lbl)}</option>`)
      .join('');
    footSel.value = sc?.footstepSurface || 'auto';
  }
  if (customRow) {
    const isCustom = (sc?.musicTrack === 'custom') || !!(sc?.musicUrl);
    customRow.classList.toggle('hidden', !isCustom);
  }
  if (urlInp) urlInp.value = sc?.musicUrl || '';
  if (prevBtn && typeof SoundEngine !== 'undefined') {
    const st = SoundEngine.getMusicState?.();
    const spec = SoundEngine.resolveSceneMusicSpec?.(sc);
    const activeHere = !!(st?.enabled && st?.key && spec && st.key === spec.key && appMode === 'editor');
    prevBtn.textContent = activeHere ? '⏹' : '▶';
  }
}

function updateSceneMusicField(field, val) {
  const sc = getActiveScene();
  if (!sc) return;
  sc[field] = val;
  saveProject();
  syncSceneAudioControls(sc);
}

function uploadSceneMusicFile(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const sc = getActiveScene();
  if (!sc) return;
  if (file.size > 12 * 1024 * 1024) {
    sc.musicUrl = URL.createObjectURL(file);
    sc.musicTrack = 'custom';
    sc.musicTitle = file.name;
    saveProject();
    syncSceneAudioControls(sc);
    showToast(`🎵 Audio « ${file.name} » chargé pour la session !`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    sc.musicUrl = reader.result;
    sc.musicTrack = 'custom';
    sc.musicTitle = file.name;
    saveProject();
    syncSceneAudioControls(sc);
    showToast(`🎵 Piste musicale « ${file.name} » attachée !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function clearSceneCustomMusic() {
  const sc = getActiveScene();
  if (!sc) return;
  sc.musicUrl = '';
  sc.musicTitle = '';
  if (sc.musicTrack === 'custom') sc.musicTrack = 'auto';
  saveProject();
  syncSceneAudioControls(sc);
  showToast('Piste musicale personnalisée effacée.');
}

function previewSceneMusic() {
  const sc = getActiveScene();
  if (!sc || typeof SoundEngine === 'undefined') return;
  const st = SoundEngine.getMusicState?.();
  const spec = SoundEngine.resolveSceneMusicSpec?.(sc);
  if (st?.enabled && st?.key && spec && st.key === spec.key) {
    SoundEngine.stopMusic(true);
    syncSceneAudioControls(sc);
    return;
  }
  SoundEngine.transitionSceneMusic(sc, { crossfadeMs: 250, forceEnable: true, forceRestart: true });
  syncSceneAudioControls(sc);
  showToast(`🎵 Aperçu musique : ${spec?.label || 'Scène'}`);
}

// --- WALK-BEHINDS, WIDE SCENE & PARALLAX ---
function syncSceneDepthControls(sc) {
  if (!sc) return;
  const wInp = document.getElementById('inp-scene-width');
  const pFar = document.getElementById('inp-scene-parallax-far');
  const pNear = document.getElementById('inp-scene-parallax-near');
  const cnt = document.getElementById('scene-wb-count');
  const list = document.getElementById('scene-walkbehinds-list');
  if (wInp) wInp.value = sc.sceneWidth || 320;
  if (pFar) pFar.value = sc.parallaxFarUrl || '';
  if (pNear) pNear.value = sc.parallaxNearUrl || '';
  const wbs = Array.isArray(sc.walkBehinds) ? sc.walkBehinds : [];
  if (cnt) cnt.textContent = `(${wbs.length})`;
  if (!list) return;
  if (!wbs.length) {
    list.innerHTML = '<div class="text-[11px] text-[var(--muted-foreground)] font-mono">Aucun walk-behind défini.</div>';
    return;
  }
  list.innerHTML = wbs.map((wb, i) => `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded p-2 grid grid-cols-12 gap-1.5 items-center text-[11px]">
      <input type="text" value="${escHtml(wb.name || 'Plan ' + (i + 1))}" oninput="updateSceneWalkBehind(${i}, 'name', this.value)" class="col-span-3 px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-semibold" title="Nom" />
      <label class="col-span-2 flex items-center gap-1">X<input type="number" value="${wb.x || 0}" onchange="updateSceneWalkBehind(${i}, 'x', +this.value||0)" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
      <label class="col-span-2 flex items-center gap-1">Y<input type="number" value="${wb.y || 0}" onchange="updateSceneWalkBehind(${i}, 'y', +this.value||0)" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
      <label class="col-span-1 flex items-center gap-0.5">L<input type="number" value="${wb.w || 40}" onchange="updateSceneWalkBehind(${i}, 'w', Math.max(4,+this.value||40))" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
      <label class="col-span-1 flex items-center gap-0.5">H<input type="number" value="${wb.h || 40}" onchange="updateSceneWalkBehind(${i}, 'h', Math.max(4,+this.value||40))" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
      <label class="col-span-2 flex items-center gap-1 text-cyan-400">BaseY<input type="number" value="${wb.baselineY ?? ((wb.y || 0) + (wb.h || 40))}" onchange="updateSceneWalkBehind(${i}, 'baselineY', +this.value||0)" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-cyan-500/40 font-mono" /></label>
      <button type="button" onclick="deleteSceneWalkBehind(${i})" class="col-span-1 text-rose-400 font-bold text-center" title="Supprimer">✕</button>
    </div>
  `).join('');
}

function updateSceneDepthField(field, val) {
  const sc = getActiveScene();
  if (!sc) return;
  sc[field] = val;
  saveProject();
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}

function addSceneWalkBehind() {
  const sc = getActiveScene();
  if (!sc) return;
  if (!Array.isArray(sc.walkBehinds)) sc.walkBehinds = [];
  sc.walkBehinds.push({
    id: uid('wb'),
    name: `Pilier ${sc.walkBehinds.length + 1}`,
    x: 135,
    y: 62,
    w: 36,
    h: 72,
    baselineY: 134
  });
  saveProject();
  syncSceneDepthControls(sc);
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}

function updateSceneWalkBehind(idx, field, val) {
  const sc = getActiveScene();
  if (!sc?.walkBehinds?.[idx]) return;
  sc.walkBehinds[idx][field] = val;
  saveProject();
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}

function deleteSceneWalkBehind(idx) {
  const sc = getActiveScene();
  if (!sc?.walkBehinds) return;
  sc.walkBehinds.splice(idx, 1);
  saveProject();
  syncSceneDepthControls(sc);
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}

// --- AGS REGIONS (TRIGGERS, TINT/LIGHTING, SCALE) ---
function syncSceneRegionsControls(sc) {
  if (!sc) return;
  const cnt = document.getElementById('scene-regions-count');
  const list = document.getElementById('scene-regions-list');
  const regs = Array.isArray(sc.regions) ? sc.regions : [];
  if (cnt) cnt.textContent = `(${regs.length})`;
  if (!list) return;
  if (!regs.length) {
    list.innerHTML = '<div class="text-[11px] text-[var(--muted-foreground)] font-mono">Aucune région AGS définie.</div>';
    return;
  }
  list.innerHTML = regs.map((r, i) => `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded p-2 space-y-1.5 text-[11px]">
      <div class="grid grid-cols-12 gap-1.5 items-center">
        <input type="text" value="${escHtml(r.name || 'Région ' + (i + 1))}" oninput="updateSceneRegion(${i}, 'name', this.value)" class="col-span-5 px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-semibold" />
        <select onchange="updateSceneRegion(${i}, 'type', this.value)" class="col-span-6 px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="trigger" ${r.type === 'trigger' ? 'selected' : ''}>⚡ Déclencheur (Entrée/Sortie)</option>
          <option value="tint" ${r.type === 'tint' ? 'selected' : ''}>🎨 Teinte / Ombre / Lumière</option>
          <option value="scale" ${r.type === 'scale' ? 'selected' : ''}>📏 Zone d'échelle</option>
        </select>
        <button type="button" onclick="deleteSceneRegion(${i})" class="col-span-1 text-rose-400 font-bold text-center" title="Supprimer">✕</button>
      </div>
      <div class="grid grid-cols-4 gap-1.5">
        <label class="flex items-center gap-1">X<input type="number" value="${r.x || 0}" onchange="updateSceneRegion(${i}, 'x', +this.value||0)" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
        <label class="flex items-center gap-1">Y<input type="number" value="${r.y || 0}" onchange="updateSceneRegion(${i}, 'y', +this.value||0)" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
        <label class="flex items-center gap-1">L<input type="number" value="${r.w || 60}" onchange="updateSceneRegion(${i}, 'w', Math.max(8,+this.value||60))" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
        <label class="flex items-center gap-1">H<input type="number" value="${r.h || 40}" onchange="updateSceneRegion(${i}, 'h', Math.max(8,+this.value||40))" class="w-full px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" /></label>
      </div>
      ${r.type === 'trigger' ? `
        <div class="grid grid-cols-12 gap-1.5 items-center">
          <select onchange="updateSceneRegion(${i}, 'triggerMode', this.value)" class="col-span-4 px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">
            <option value="enter" ${r.triggerMode !== 'exit' ? 'selected' : ''}>À l'entrée</option>
            <option value="exit" ${r.triggerMode === 'exit' ? 'selected' : ''}>À la sortie</option>
          </select>
          <select onchange="updateSceneRegion(${i}, 'actionType', this.value)" class="col-span-4 px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">
            <option value="set_flag" ${r.actionType === 'set_flag' ? 'selected' : ''}>Définir flag</option>
            <option value="say_hero" ${r.actionType === 'say_hero' ? 'selected' : ''}>Dire (Héros)</option>
            <option value="sfx" ${r.actionType === 'sfx' ? 'selected' : ''}>Jouer SFX</option>
          </select>
          <input type="text" value="${escHtml(r.actionTarget || '')}" placeholder="Cible / Texte" oninput="updateSceneRegion(${i}, 'actionTarget', this.value)" class="col-span-4 px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        </div>
      ` : r.type === 'tint' ? `
        <div class="flex items-center gap-2">
          <span>Couleur :</span>
          <input type="color" value="${escHtml(r.tintColor || '#1e3a8a')}" onchange="updateSceneRegion(${i}, 'tintColor', this.value)" class="w-7 h-5 rounded border border-[var(--border)] cursor-pointer" />
          <span>Opacité :</span>
          <input type="number" min="0.05" max="0.9" step="0.05" value="${r.tintAlpha ?? 0.35}" onchange="updateSceneRegion(${i}, 'tintAlpha', Math.max(0.05, Math.min(0.9, +this.value||0.35)))" class="w-16 px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        </div>
      ` : `
        <div class="flex items-center gap-2">
          <span>Échelle haut :</span>
          <input type="number" min="0.2" max="2" step="0.05" value="${r.scaleMin ?? 0.65}" onchange="updateSceneRegion(${i}, 'scaleMin', Math.max(0.2, Math.min(2, +this.value||0.65)))" class="w-16 px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
          <span>Échelle bas :</span>
          <input type="number" min="0.2" max="2" step="0.05" value="${r.scaleMax ?? 1.25}" onchange="updateSceneRegion(${i}, 'scaleMax', Math.max(0.2, Math.min(2, +this.value||1.25)))" class="w-16 px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        </div>
      `}
    </div>
  `).join('');
}

function addSceneRegion() {
  const sc = getActiveScene();
  if (!sc) return;
  if (!Array.isArray(sc.regions)) sc.regions = [];
  sc.regions.push({
    id: uid('reg'),
    name: `Région ${sc.regions.length + 1}`,
    type: 'trigger',
    x: 110,
    y: 105,
    w: 70,
    h: 36,
    triggerMode: 'enter',
    actionType: 'set_flag',
    actionTarget: 'zone_visitee',
    actionValue: true,
    tintColor: '#1e3a8a',
    tintAlpha: 0.35,
    scaleMin: 0.65,
    scaleMax: 1.25
  });
  saveProject();
  syncSceneRegionsControls(sc);
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}

function updateSceneRegion(idx, field, val) {
  const sc = getActiveScene();
  if (!sc?.regions?.[idx]) return;
  sc.regions[idx][field] = val;
  saveProject();
  if (field === 'type') syncSceneRegionsControls(sc);
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}

function deleteSceneRegion(idx) {
  const sc = getActiveScene();
  if (!sc?.regions) return;
  sc.regions.splice(idx, 1);
  saveProject();
  syncSceneRegionsControls(sc);
  if (typeof drawEditorCanvas === 'function') drawEditorCanvas();
}
