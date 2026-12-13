/**
 * HappyMonkey — Sauvegardes joueur multi-slots (localStorage + fichier .json) avec miniature.
 * Fichier : js/play/saves.js
 */

function getSaveStorageKey() {
  const slug = (project?.meta?.title || 'happymonkey').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  return `hm_saves_${slug}`;
}

function readAllSaves() {
  try {
    const raw = localStorage.getItem(getSaveStorageKey());
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writeAllSaves(map) {
  try {
    localStorage.setItem(getSaveStorageKey(), JSON.stringify(map || {}));
    return true;
  } catch (e) {
    return false;
  }
}

function listPlayerSaves() {
  const map = readAllSaves();
  return ['slot_auto', 'slot_1', 'slot_2', 'slot_3'].map(id => ({
    slotId: id,
    label: id === 'slot_auto' ? 'Sauvegarde auto' : `Emplacement ${id.split('_')[1]}`,
    data: map[id] || null
  }));
}

function getLatestPlayerSave() {
  const all = Object.values(readAllSaves()).filter(Boolean);
  if (!all.length) return null;
  all.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  return all[0];
}

function hasAnyPlayerSave() {
  return !!getLatestPlayerSave();
}

function capturePlayThumbnail() {
  try {
    const src = document.getElementById('play-canvas');
    if (!src || !src.width || !src.height) return '';
    const tmp = document.createElement('canvas');
    tmp.width = 160;
    tmp.height = 74;
    const ctx = tmp.getContext('2d');
    ctx.drawImage(src, 0, 0, tmp.width, tmp.height);
    return tmp.toDataURL('image/jpeg', 0.72);
  } catch (e) {
    return '';
  }
}

function buildSavePayload(slotId) {
  if (!playState) return null;
  const sc = project.scenes.find(s => s.id === playState.sceneId);
  return {
    slotId,
    gameTitle: project.meta?.title || 'HappyMonkey',
    sceneId: playState.sceneId,
    sceneName: sc ? sc.name : playState.sceneId,
    timestamp: Date.now(),
    hero: {
      x: Math.round(playState.hero.x),
      y: Math.round(playState.hero.y),
      facing: playState.hero.facing || 1,
      dir: playState.hero.dir || 'right'
    },
    flags: JSON.parse(JSON.stringify(playState.flags || {})),
    inventory: (playState.inventory || []).slice(),
    visibility: JSON.parse(JSON.stringify(playState.visibility || {})),
    seenCutscenes: JSON.parse(JSON.stringify(playState.seenCutscenes || {})),
    seenChoreoCutscenes: JSON.parse(JSON.stringify(playState.seenChoreoCutscenes || {})),
    thumbnailDataUrl: capturePlayThumbnail()
  };
}

function saveGameToSlot(slotId = 'slot_1') {
  if (!playState) {
    showToast('Lancez le jeu pour sauvegarder.');
    return null;
  }
  const payload = buildSavePayload(slotId);
  if (!payload) return null;
  const map = readAllSaves();
  map[slotId] = payload;
  writeAllSaves(map);
  if (typeof syncTitleScreenButtons === 'function') syncTitleScreenButtons();
  renderSavesModal();
  if (slotId !== 'slot_auto') {
    showToast(`💾 Partie sauvegardée (${slotId === 'slot_1' ? 'Emplacement 1' : slotId === 'slot_2' ? 'Emplacement 2' : 'Emplacement 3'}) !`);
  }
  return payload;
}

function applySavePayload(data) {
  if (!data || !data.sceneId) return false;
  const sc = project.scenes.find(s => s.id === data.sceneId) || project.scenes[0];
  if (!sc) return false;
  if (!playState) {
    startPlaytest({ skipTitle: true });
  }
  skipActiveCutscene(true);
  if (typeof skipCurrentSpeech === 'function') skipCurrentSpeech();
  closeMi3Coin();
  closeMi3Chest();
  if (typeof hideTitleOverlay === 'function') hideTitleOverlay();
  if (typeof hideCreditsOverlay === 'function') hideCreditsOverlay();
  document.getElementById('play-victory-overlay')?.classList.add('hidden');
  document.getElementById('mi3-dialogue-overlay')?.classList.add('hidden');
  document.getElementById('play-dialogue-panel')?.classList.add('hidden');
  document.getElementById('play-scumm-panel')?.classList.remove('hidden');

  playState.sceneId = sc.id;
  playState.hero.x = data.hero?.x ?? sc.spawn?.x ?? 160;
  playState.hero.y = data.hero?.y ?? sc.spawn?.y ?? 124;
  playState.hero.targetX = playState.hero.x;
  playState.hero.targetY = playState.hero.y;
  playState.hero.facing = data.hero?.facing ?? 1;
  playState.hero.dir = data.hero?.dir || 'right';
  playState.hero.walking = false;
  playState.flags = JSON.parse(JSON.stringify(data.flags || {}));
  playState.inventory = Array.isArray(data.inventory) ? data.inventory.slice() : [];
  playState.visibility = JSON.parse(JSON.stringify(data.visibility || {}));
  playState.seenCutscenes = JSON.parse(JSON.stringify(data.seenCutscenes || {}));
  playState.seenChoreoCutscenes = JSON.parse(JSON.stringify(data.seenChoreoCutscenes || {}));
  playState.npcPos = {};
  playState.speech = null;
  playState.dialogue = null;
  playState.hoveredTarget = null;
  playState.selectedVerb = null;
  playState.selectedItem = null;
  playState.busy = false;

  if (typeof SoundEngine !== 'undefined' && SoundEngine.transitionSceneMusic) {
    SoundEngine.transitionSceneMusic(sc, { crossfadeMs: 500 });
  }
  populatePlaySceneJump();
  renderPlayVerbs();
  renderPlayInventory();
  updateMi3HeldItemUI();
  updatePlaySentence();
  renderPlayDebug();
  closeSavesModal();
  showToast(`📂 Partie chargée : ${sc.name}`);
  return true;
}

function loadGameFromSlot(slotId) {
  const map = readAllSaves();
  const data = map[slotId];
  if (!data) {
    showToast('Emplacement vide.');
    return false;
  }
  return applySavePayload(data);
}

function deleteSaveSlot(slotId) {
  const map = readAllSaves();
  delete map[slotId];
  writeAllSaves(map);
  if (typeof syncTitleScreenButtons === 'function') syncTitleScreenButtons();
  renderSavesModal();
}

function exportSaveToFile(slotId) {
  const map = readAllSaves();
  const data = map[slotId] || (playState ? buildSavePayload(slotId) : null);
  if (!data) {
    showToast('Aucune sauvegarde à exporter.');
    return;
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `save_${slotId}.json`;
  a.click();
}

function importSaveFromFile(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !data.sceneId) throw new Error('Format invalide');
      const slotId = ['slot_1', 'slot_2', 'slot_3'].includes(data.slotId) ? data.slotId : 'slot_1';
      const map = readAllSaves();
      map[slotId] = data;
      writeAllSaves(map);
      applySavePayload(data);
    } catch (e) {
      showToast('Fichier de sauvegarde invalide.');
    }
  };
  reader.readAsText(file);
  evt.target.value = '';
}

function openSavesModal() {
  const m = document.getElementById('play-saves-modal');
  if (!m) return;
  renderSavesModal();
  m.classList.remove('hidden');
}

function closeSavesModal() {
  document.getElementById('play-saves-modal')?.classList.add('hidden');
}

function renderSavesModal() {
  const grid = document.getElementById('play-saves-grid');
  if (!grid) return;
  const slots = listPlayerSaves();
  grid.innerHTML = slots.map(s => {
    const d = s.data;
    const dateStr = d?.timestamp ? new Date(d.timestamp).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';
    return `
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5 flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono font-bold text-xs text-amber-300">${escHtml(s.label)}</span>
          ${d ? `<span class="text-[10px] font-mono text-[var(--muted-foreground)]">${escHtml(dateStr)}</span>` : '<span class="text-[10px] font-mono text-[var(--muted-foreground)]">Vide</span>'}
        </div>
        <div class="aspect-[320/148] w-full rounded bg-black/60 border border-[var(--border)] overflow-hidden flex items-center justify-center">
          ${d?.thumbnailDataUrl ? `<img src="${d.thumbnailDataUrl}" alt="" class="w-full h-full object-cover" />` : '<span class="text-[11px] text-[var(--muted-foreground)] font-mono">Aucune miniature</span>'}
        </div>
        <div class="text-[11px] font-mono truncate text-[var(--foreground)]">${d ? escHtml(d.sceneName || d.sceneId) : '—'}</div>
        <div class="flex flex-wrap gap-1.5 mt-auto">
          ${playState && s.slotId !== 'slot_auto' ? `<button type="button" onclick="saveGameToSlot('${s.slotId}')" class="px-2 py-1 rounded bg-amber-500 text-black font-bold text-[11px]">💾 Sauver</button>` : ''}
          ${d ? `<button type="button" onclick="loadGameFromSlot('${s.slotId}')" class="px-2 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px]">📂 Charger</button>` : ''}
          ${d ? `<button type="button" onclick="exportSaveToFile('${s.slotId}')" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] text-[11px]" title="Exporter .json">⬇</button>` : ''}
          ${d ? `<button type="button" onclick="deleteSaveSlot('${s.slotId}')" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] text-rose-400 text-[11px]" title="Supprimer">✕</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}
