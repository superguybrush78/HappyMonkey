/**
 * HappyMonkey — État global de l’application et persistance (localStorage).
 * Fichier : js/state/project-state.js
 */

let project = loadProject();
let appMode = 'editor'; // 'editor' | 'play'
let editorTab = 'scenes';
let activeSceneId = project.scenes[0]?.id || null;
let selectedHotspotId = null;
let activeDialogueId = project.dialogues[0]?.id || null;
let activeCutsceneId = (project.cutscenes && project.cutscenes[0]?.id) || null;
let canvasTool = 'select'; // 'select' | 'hotspot' | 'npc' | 'walkbox' | 'spawn'

function loadProject() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
        if (!parsed.meta) parsed.meta = {};
        if (!parsed.meta.uiStyle) parsed.meta.uiStyle = 'mi3';
        if (!parsed.meta.artStyle) parsed.meta.artStyle = 'webgl_pbr';
        if (typeof ensureProjectCutscenes === 'function') ensureProjectCutscenes(parsed);
        else if (!Array.isArray(parsed.cutscenes)) parsed.cutscenes = [];
        return parsed;
      }
    }
  } catch (e) { /* ignore storage errors */ }
  const demo = createDemoProject();
  if (typeof ensureProjectCutscenes === 'function') ensureProjectCutscenes(demo);
  else if (!Array.isArray(demo.cutscenes)) demo.cutscenes = [];
  return demo;
}

function getArtStyle() {
  return project?.meta?.artStyle || 'webgl_pbr';
}

function syncArtStyleSelectors() {
  const style = getArtStyle();
  ['editor-art-style-quick', 'set-art-style', 'chargen-art-style-quick', 'play-art-style-quick'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = style;
  });
}

function setArtStyle(style) {
  if (!['webgl_pbr', 'mi3_hd', 'grim_25d', 'thimbleweed_neo', 'retro_pixel'].includes(style)) style = 'webgl_pbr';
  if (!project.meta) project.meta = {};
  project.meta.artStyle = style;
  saveProject();
  syncArtStyleSelectors();
  if (appMode === 'editor') {
    if (editorTab === 'scenes') renderEditorCanvas();
    if (editorTab === 'characters') { renderCharGenCastList(); renderCharGenPreview(); }
    if (typeof syncPromptControlBars === 'function') syncPromptControlBars();
  } else if (playState) {
    updateTwpHeroCard();
  }
  if (style === 'webgl_pbr') {
    const ok = typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok;
    if (ok) {
      const kind = (HM_WEBGL.contextKind || 'webgl').toUpperCase();
      showToast(`🎬 3D PBR Temps Réel — ${kind} GPU actif !`);
    } else {
      showToast(`🎬 3D PBR Temps Réel — Moteur 3D CPU actif (WebGL bloqué par cet aperçu ; ouvrez index.html dans Chrome/Edge/Firefox pour le GPU)`);
    }
    return;
  }
  const labels = {
    grim_25d: '💀 2.5D Remastered — Grim Fandango (Canvas 2D)',
    mi3_hd: '🎨 Peint HD — Monkey Island 3',
    thimbleweed_neo: '🕵️ Neo-Pixel HD — Thimbleweed Park (Pixel Art + Lumières)',
    retro_pixel: '🕹 Rétro VGA — Pixel Art'
  };
  showToast(`Moteur graphique : ${labels[style]}`);
}

function saveProject() {
  let saved = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  } catch (e) {
    saved = false;
    console.warn('HappyMonkey : sauvegarde localStorage impossible (quota ou stockage indisponible).', e);
  }
  const titleEl = document.getElementById('header-project-title');
  if (titleEl) titleEl.textContent = project.meta.title || 'Sans titre';
  if (typeof updatePuzzleTabBadge === 'function') updatePuzzleTabBadge();
  return saved;
}

function getActiveScene() {
  let s = project.scenes.find(sc => sc.id === activeSceneId);
  if (!s && project.scenes.length > 0) {
    s = project.scenes[0];
    activeSceneId = s.id;
  }
  return s;
}

function getSelectedHotspot() {
  const s = getActiveScene();
  if (!s || !selectedHotspotId) return null;
  return s.hotspots.find(h => h.id === selectedHotspotId) || null;
}
