/**
 * HappyMonkey — Navigation entre modes (éditeur / jeu) et onglets.
 * Fichier : js/ui/navigation.js
 */

function setAppMode(mode) {
  appMode = mode;
  const isEd = mode === 'editor';
  document.getElementById('view-editor').classList.toggle('hidden', !isEd);
  document.getElementById('editor-tabs').classList.toggle('hidden', !isEd);
  document.getElementById('view-play').classList.toggle('hidden', isEd);

  const btnEd = document.getElementById('btn-mode-editor');
  const btnPl = document.getElementById('btn-mode-play');
  btnEd.className = isEd
    ? 'px-3 py-1 rounded-md text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]'
    : 'px-3 py-1 rounded-md text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]';
  btnPl.className = !isEd
    ? 'px-3 py-1 rounded-md text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]'
    : 'px-3 py-1 rounded-md text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]';

  if (isEd) {
    stopPlayLoop();
    SoundEngine.stopVoiceTrack();
    SoundEngine.stopMusic(true);
    refreshEditorUI();
  } else {
    startPlaytest();
  }
}

function setEditorTab(tab) {
  editorTab = tab;
  ['scenes', 'characters', 'items', 'dialogues', 'cutscenes', 'puzzles', 'pixelart', 'settings'].forEach(t => {
    const sec = document.getElementById('tab-' + t);
    if (sec) sec.classList.toggle('hidden', t !== tab);
  });
  document.querySelectorAll('.editor-tab-btn').forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.className = active
      ? 'editor-tab-btn px-3 py-2 text-xs font-semibold border-b-2 border-[var(--primary)] text-[var(--foreground)]'
      : 'editor-tab-btn px-3 py-2 text-xs font-semibold border-b-2 border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]';
  });
  if (tab === 'scenes') refreshSceneEditor();
  if (tab === 'characters') initCharacterGeneratorTab();
  if (tab === 'items') renderItemsTab();
  if (tab === 'dialogues') renderDialoguesTab();
  if (tab === 'cutscenes' && typeof renderCutsceneEditorTab === 'function') renderCutsceneEditorTab();
  if (tab === 'puzzles' && typeof renderPuzzleGraphTab === 'function') renderPuzzleGraphTab();
  if (tab === 'pixelart') initPixelArtTab();
  if (tab === 'settings') renderSettingsTab();
}

function refreshEditorUI() {
  document.getElementById('header-project-title').textContent = project.meta.title;
  if (typeof updatePuzzleTabBadge === 'function') updatePuzzleTabBadge();
  setEditorTab(editorTab);
}
