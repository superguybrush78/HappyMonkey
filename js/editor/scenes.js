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
  }
  renderInspector();
  renderEditorCanvas();
}

function buildAdaptedPointClickPrompt(kind, rawPrompt, name) {
  const art = getArtStyle();
  const styleMap = {
    webgl_pbr: 'cinematic 3D PBR diorama lighting, film noir volumetric shadows, realistic textures',
    grim_25d: 'Grim Fandango Remastered Art Deco film noir style, dramatic high-contrast lighting',
    mi3_hd: 'The Curse of Monkey Island (MI3) hand-painted 2D cel-shaded cartoon illustration, vibrant painterly brushwork',
    thimbleweed_neo: 'Thimbleweed Park neo-pixel art 320x148 style, crisp retro 1987 pixel edges with modern dynamic twilight lighting and neon bloom',
    retro_pixel: 'classic 1991 LucasArts VGA 320x148 pixel art, crisp dithering, 256-color palette'
  };
  const styleTag = styleMap[art] || styleMap.webgl_pbr;
  const base = (rawPrompt || name || 'Adventure scene').trim();
  if (kind === 'scene_image') {
    return `${base}. Point-and-click adventure game background, ${styleTag}, wide fixed horizontal establishing camera (21:9 aspect ratio), clear open foreground floor space for character walking (walkbox), atmospheric depth, NO characters, NO people, NO text, NO UI.`;
  }
  if (kind === 'scene_video') {
    return `${base}. Smooth 5-second cinematic point-and-click game intro cut-scene, ${styleTag}, slow atmospheric camera push-in, subtle ambient motion, widescreen letterbox framing, no text overlay.`;
  }
  if (kind === 'char_fullbody') {
    return `${base}. Full-body standing character sprite for a point-and-click adventure game, ${styleTag}, 3/4 side view, head-to-toe visible with boots, isolated on clean solid neutral background for easy cutout, crisp silhouette, no text.`;
  }
  if (kind === 'char_video_inset') {
    return `${base}. Talking head portrait loop (4-6 seconds) for a point-and-click dialogue video inset box (4:3 framing), ${styleTag}, subtle expressive eye blinks, lip movement and head gestures, moody backlit studio rim light, no text.`;
  }
  return `${base}. Isolated point-and-click inventory item icon, ${styleTag}, centered, clean transparent background, bold readable silhouette.`;
}

function copyAdaptedScenePrompt(mode) {
  const sc = getActiveScene();
  if (!sc) return;
  const txt = mode === 'video'
    ? buildAdaptedPointClickPrompt('scene_video', sc.videoPrompt || sc.imagePrompt || sc.happyDescription, sc.name)
    : buildAdaptedPointClickPrompt('scene_image', sc.imagePrompt || sc.happyDescription, sc.name);
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(txt).then(() => showToast(`✨ Prompt ${mode === 'video' ? 'Cut-scene Vidéo' : 'Décor Point & Click'} copié !`));
  } else {
    prompt('Copiez ce prompt adapté :', txt);
  }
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
