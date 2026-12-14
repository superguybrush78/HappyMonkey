/**
 * HappyMonkey — Playtest : état, style d’interface, démarrage/arrêt, debug.
 * Fichier : js/play/playtest-core.js
 */

let playState = null;
let playRaf = null;
let mi3ExitHoldTimer = null;
const playDebugOpts = { showWalkbox: false, showHotspots: false };

function getUiStyle() {
  const s = project?.meta?.uiStyle;
  if (s === 'classic' || s === 'thimbleweed' || s === 'modern_2click') return s;
  return 'mi3';
}

function resolveTwpSmartVerb(hs) {
  if (!hs) return null;
  if (hs.type === 'npc') return 'talk';
  if (hs.type === 'exit') return 'open';
  const rules = hs.interactions || [];
  for (const vid of ['pick', 'open', 'use', 'push', 'pull', 'look']) {
    if (rules.some(r => r.verb === vid && !r.itemId && checkFlagCond(r.condFlag))) return vid;
  }
  return 'look';
}

function updateTwpHeroCard() {
  const img = document.getElementById('twp-hero-portrait');
  const nameEl = document.getElementById('twp-hero-name');
  if (!img || !nameEl) return;
  const cfg = resolveHeroCharCfg(project.hero);
  const artStyle = getArtStyle();
  img.src = renderCharacterToDataUrl(cfg, artStyle === 'webgl_pbr' ? 'thimbleweed_neo' : artStyle);
  nameEl.textContent = (project.hero?.name || 'AGENT').slice(0, 14);
}

function switchPlayUiStyle(style) {
  project.meta.uiStyle = (style === 'classic' || style === 'thimbleweed' || style === 'modern_2click') ? style : 'mi3';
  saveProject();
  const setSel = document.getElementById('set-ui-style');
  if (setSel) setSel.value = project.meta.uiStyle;
  if (playState) {
    closeMi3Coin();
    closeMi3Chest();
    playState.selectedVerb = null;
    playState.selectedItem = null;
    applyPlayUiStyleChrome();
    renderPlayVerbs();
    renderPlayInventory();
    updatePlaySentence();
    updateMi3HeldItemUI();
  }
}

function applyPlayUiStyleChrome() {
  const uiStyle = getUiStyle();
  const isMi3 = uiStyle === 'mi3';
  const isTwp = uiStyle === 'thimbleweed';
  const is2Click = uiStyle === 'modern_2click';
  const quickSel = document.getElementById('play-ui-style-quick');
  if (quickSel) quickSel.value = uiStyle;
  syncArtStyleSelectors();
  const hud = document.getElementById('mi3-hud');
  const classic = document.getElementById('classic-scumm-chrome');
  const invWrap = document.getElementById('play-inv-wrap');
  const invTitle = document.getElementById('play-inv-title');
  const twpCard = document.getElementById('twp-hero-card');
  const hint = document.getElementById('play-controls-hint');
  const cab = document.getElementById('play-cabinet');
  if (hud) hud.classList.toggle('hidden', !(isMi3 || is2Click));
  if (classic) {
    classic.classList.toggle('hidden', isMi3 || is2Click);
    classic.classList.toggle('twp-chrome', isTwp);
  }
  if (invWrap) {
    invWrap.classList.toggle('md:col-span-7', !isTwp);
    invWrap.classList.toggle('md:col-span-5', isTwp);
  }
  if (invTitle) {
    invTitle.textContent = isTwp ? 'PIÈCES À CONVICTION / INVENTAIRE' : 'INVENTAIRE';
    invTitle.style.color = isTwp ? '#4fd1c5' : '';
  }
  if (twpCard) {
    twpCard.classList.toggle('hidden', !isTwp);
    if (isTwp) updateTwpHeroCard();
  }
  if (cab) {
    cab.style.borderColor = isMi3 ? '#6b4c24' : (isTwp ? '#1f4e63' : (is2Click ? '#334155' : '#3b2f52'));
  }
  if (hint) {
    hint.textContent = isMi3
      ? "Clic sur objet = Pièce d'or (👁 / ✋ / 💀) · Clic droit ou I = Coffre"
      : (is2Click
        ? "Moderne 2-clics · Clic gauche = agir/marcher · Clic droit = observer · I = Inventaire"
        : (isTwp
          ? "Grille 9 verbes Thimbleweed · Clic droit = verbe intelligent surligné"
          : "Clic droit = action rapide · Clic gauche = marcher / agir"));
  }
}

function startPlaytest(opts = {}) {
  const startScene = project.scenes.find(s => s.id === project.meta.startSceneId) || project.scenes[0];
  playState = {
    sceneId: startScene.id,
    cameraX: 0,
    activeRegions: {},
    activeHeroId: 'hero_main',
    heroStates: {},
    flags: JSON.parse(JSON.stringify(project.flags || {})),
    inventory: project.items.filter(i => i.startOwned).map(i => i.id),
    visibility: {},
    hero: {
      x: startScene.spawn?.x ?? 160,
      y: startScene.spawn?.y ?? 124,
      targetX: startScene.spawn?.x ?? 160,
      targetY: startScene.spawn?.y ?? 124,
      facing: 1,
      dir: 'right',
      yaw: 0.45,
      walking: false,
      walkFrame: 0,
      walkTick: 0,
      actionUntil: 0,
      actionKind: 'action',
      walkSpeed: Number(project?.meta?.walkSpeed) || 0.85,
      walkSpeedOverride: 0,
      onArrive: null
    },
    selectedVerb: null,
    selectedItem: null,
    hoveredTarget: null,
    hoveredInvItem: null,
    speech: null,
    busy: false,
    fadeAlpha: 1,
    fadeDir: -1,
    choreoFade: null,
    dialogue: null,
    coin: null, // { kind: 'hotspot'|'item', target, openedAt, hoverAction }
    chestOpen: false,
    cutsceneActive: false,
    choreoCutscene: null,
    seenCutscenes: {},
    seenChoreoCutscenes: {},
    npcAnims: {},
    npcPos: {}
  };

  project.scenes.forEach(sc => sc.hotspots.forEach(h => {
    playState.visibility[h.id] = h.visible !== false;
  }));

  skipActiveCutscene(true);
  hideVideoInset();
  document.getElementById('play-victory-overlay').classList.add('hidden');
  closeMi3Coin();
  closeMi3Chest();
  document.getElementById('mi3-dialogue-overlay').classList.add('hidden');
  document.getElementById('play-dialogue-panel').classList.add('hidden');
  document.getElementById('play-scumm-panel').classList.remove('hidden');

  applyPlayUiStyleChrome();
  populatePlaySceneJump();
  if (typeof populatePlayHeroSwitch === 'function') populatePlayHeroSwitch();
  renderPlayVerbs();
  renderPlayInventory();
  if (typeof SoundEngine.startPlaytestMusic === 'function') {
    SoundEngine.startPlaytestMusic(startScene);
  }
  if (typeof syncPlayAudioButtons === 'function') syncPlayAudioButtons();
  renderPlayDebug();
  updateMi3HeldItemUI();
  updatePlaySentence();

  stopPlayLoop();
  playLoop();

  const speakIntro = () => {
    if (project.meta.introLine && appMode === 'play' && playState && !playState.cutsceneActive) {
      sayLine(project.meta.introLine, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#ffffff', true);
    }
  };

  const runEntryChoreoOrIntro = async () => {
    const playedChoreo = typeof triggerSceneEntryChoreo === 'function'
      ? await triggerSceneEntryChoreo(startScene.id)
      : false;
    if (!playedChoreo && project.meta.introLine) {
      setTimeout(speakIntro, 350);
    }
  };

  if (!opts.skipTitle && project.meta?.titleScreenEnabled) {
    showTitleOverlay();
    return;
  }
  hideTitleOverlay();
  hideCreditsOverlay();

  if (startScene.introCutsceneUrl) {
    playState.seenCutscenes[startScene.id] = true;
    playState.busy = true;
    playCutscene({
      url: startScene.introCutsceneUrl,
      title: startScene.name,
      text: project.meta.introLine || startScene.happyDescription || '',
      prompt: startScene.videoPrompt || startScene.imagePrompt || '',
      stillUrl: startScene.bgDataUrl || ''
    }).then(() => {
      if (playState) playState.busy = false;
      if (typeof triggerSceneEntryChoreo === 'function') triggerSceneEntryChoreo(startScene.id);
    });
  } else {
    runEntryChoreoOrIntro();
  }
}

function restartPlaytest() { startPlaytest(); }
function stopPlayLoop() {
  if (playRaf) { cancelAnimationFrame(playRaf); playRaf = null; }
  skipActiveCutscene(true);
  hideVideoInset();
  if (typeof SoundEngine !== 'undefined' && SoundEngine.stopVoiceTrack) SoundEngine.stopVoiceTrack();
}

function populatePlaySceneJump() {
  const sel = document.getElementById('play-scene-jump');
  sel.innerHTML = project.scenes.map(s => `<option value="${s.id}" ${s.id === playState.sceneId ? 'selected' : ''}>🗺 ${escHtml(s.name)}</option>`).join('');
}

function playJumpToScene(sceneId) {
  const sc = project.scenes.find(s => s.id === sceneId);
  if (!sc || !playState) return;
  skipActiveCutscene(true);
  if (typeof skipCurrentSpeech === 'function') skipCurrentSpeech();
  closeMi3Coin();
  closeMi3Chest();
  playState.sceneId = sc.id;
  playState.hero.x = sc.spawn?.x ?? 160;
  playState.hero.y = sc.spawn?.y ?? 124;
  playState.hero.targetX = playState.hero.x;
  playState.hero.targetY = playState.hero.y;
  playState.hero.walking = false;
  playState.npcPos = {};
  playState.speech = null;
  playState.dialogue = null;
  playState.hoveredTarget = null;
  playState.busy = false;
  document.getElementById('mi3-dialogue-overlay').classList.add('hidden');
  document.getElementById('play-dialogue-panel').classList.add('hidden');
  document.getElementById('play-scumm-panel').classList.remove('hidden');
  if (typeof SoundEngine !== 'undefined' && SoundEngine.transitionSceneMusic) {
    SoundEngine.transitionSceneMusic(sc, { crossfadeMs: 700 });
  }
  updatePlaySentence();
  renderPlayDebug();
}

function syncPlayAudioButtons() {
  const sfxBtn = document.getElementById('btn-sfx-toggle');
  const musBtn = document.getElementById('btn-music-toggle');
  const voxBtn = document.getElementById('btn-voice-toggle');
  if (sfxBtn) sfxBtn.textContent = SoundEngine.isSfxOn() ? '🔊 SFX: ON' : '🔇 SFX: OFF';
  if (musBtn) musBtn.textContent = SoundEngine.isMusicOn() ? '♪ Musique: ON' : '♪ Musique: OFF';
  if (voxBtn && SoundEngine.isVoiceOn) voxBtn.textContent = SoundEngine.isVoiceOn() ? '🎙 Voix: ON' : '🔇 Voix: OFF';
}

function togglePlaySfx() {
  const next = !SoundEngine.isSfxOn();
  SoundEngine.setSfx(next);
  syncPlayAudioButtons();
}

function togglePlayMusic() {
  const curSc = playState ? project.scenes.find(s => s.id === playState.sceneId) : getActiveScene();
  SoundEngine.toggleMusic(curSc);
  syncPlayAudioButtons();
  renderPlayDebug();
}

function togglePlayVoice() {
  if (SoundEngine.toggleVoice) SoundEngine.toggleVoice();
  syncPlayAudioButtons();
  renderPlayDebug();
}

function togglePlayDebug() {
  document.getElementById('play-debug-drawer').classList.toggle('hidden');
  renderPlayDebug();
}

function togglePlayDebugOverlay(key, val) {
  playDebugOpts[key] = !!val;
}

function toggleLiveDebugFlag(k) {
  if (!playState) return;
  playState.flags[k] = !playState.flags[k];
  renderPlayDebug();
}

function toggleLiveDebugItem(itemId) {
  if (!playState) return;
  const idx = playState.inventory.indexOf(itemId);
  if (idx >= 0) playState.inventory.splice(idx, 1);
  else playState.inventory.push(itemId);
  renderPlayInventory();
  updateMi3HeldItemUI();
  renderPlayDebug();
}

function syncTitleScreenButtons() {
  const contBtn = document.getElementById('btn-title-continue');
  if (contBtn) {
    const hasSave = typeof hasAnyPlayerSave === 'function' && hasAnyPlayerSave();
    contBtn.classList.toggle('hidden', !hasSave);
  }
  const mBtn = document.getElementById('btn-title-opt-music');
  if (mBtn && typeof SoundEngine !== 'undefined') mBtn.textContent = SoundEngine.isMusicOn() ? '♪ Musique: ON' : '♪ Musique: OFF';
  const sBtn = document.getElementById('btn-title-opt-sfx');
  if (sBtn && typeof SoundEngine !== 'undefined') sBtn.textContent = SoundEngine.isSfxOn() ? '🔊 SFX: ON' : '🔇 SFX: OFF';
  const vBtn = document.getElementById('btn-title-opt-voice');
  if (vBtn && typeof SoundEngine !== 'undefined' && SoundEngine.isVoiceOn) vBtn.textContent = SoundEngine.isVoiceOn() ? '🎙 Voix: ON' : '🔇 Voix: OFF';
}

function showTitleOverlay() {
  const ov = document.getElementById('play-title-overlay');
  if (!ov) return;
  const h = document.getElementById('play-title-heading');
  const sub = document.getElementById('play-title-subtitle');
  if (h) h.textContent = project.meta?.title || 'Mon Jeu Point & Click';
  if (sub) sub.textContent = project.meta?.subtitle || project.meta?.introLine || '';
  syncTitleScreenButtons();
  ov.classList.remove('hidden');
}

function hideTitleOverlay() {
  document.getElementById('play-title-overlay')?.classList.add('hidden');
}

function startNewGameFromTitle() {
  hideTitleOverlay();
  hideCreditsOverlay();
  startPlaytest({ skipTitle: true });
}

function continueFromTitle() {
  if (typeof getLatestPlayerSave !== 'function') return;
  const latest = getLatestPlayerSave();
  if (latest && typeof applySavePayload === 'function') {
    applySavePayload(latest);
  } else {
    startNewGameFromTitle();
  }
}

function showCreditsOverlay() {
  const ov = document.getElementById('play-credits-overlay');
  if (!ov) return;
  const t = document.getElementById('play-credits-title');
  const b = document.getElementById('play-credits-body');
  if (t) t.textContent = project.meta?.title || 'HappyMonkey';
  if (b) b.textContent = (project.meta?.credits || '').trim() || 'Réalisé avec HappyMonkey Studio\nMoteur Point & Click Web / Tauri';
  ov.classList.remove('hidden');
}

function hideCreditsOverlay() {
  document.getElementById('play-credits-overlay')?.classList.add('hidden');
}

function renderPlayDebug() {
  if (!playState) return;
  const sc = project.scenes.find(s => s.id === playState.sceneId);
  document.getElementById('play-debug-scene').textContent = sc ? sc.name : '';
  const audEl = document.getElementById('play-debug-audio');
  if (audEl && typeof SoundEngine !== 'undefined' && SoundEngine.getMusicState) {
    const ms = SoundEngine.getMusicState();
    const tr = SoundEngine.getLastMusicTransition?.();
    const tag = tr?.reused ? 'continu' : (tr?.crossfaded ? 'crossfade' : '');
    const duck = ms.ducking ? ' · 🎙 duck' : '';
    audEl.textContent = `♪ ${ms.enabled ? ms.label : 'OFF'}${tag ? ` (${tag})` : ''}${duck}`;
  }
  const flagEntries = Object.entries(playState.flags);
  document.getElementById('play-debug-flags').innerHTML = flagEntries.length
    ? flagEntries.map(([k, v]) => `
        <button type="button" onclick="toggleLiveDebugFlag('${escHtml(k)}')" class="px-2 py-0.5 rounded font-mono border cursor-pointer hover:opacity-80 ${v ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${escHtml(k)}: ${v ? 'VRAI' : 'FAUX'}</button>
      `).join('')
    : '<span class="text-[var(--muted-foreground)] font-mono">Aucune variable</span>';

  const invEl = document.getElementById('play-debug-inventory');
  if (invEl) {
    invEl.innerHTML = (project.items || []).length
      ? project.items.map(it => {
          const owned = playState.inventory.includes(it.id);
          return `<button type="button" onclick="toggleLiveDebugItem('${escHtml(it.id)}')" class="px-2 py-0.5 rounded font-mono border cursor-pointer hover:opacity-80 ${owned ? 'bg-amber-500/20 border-amber-500/60 text-amber-300' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">${owned ? '✓' : '+'} ${escHtml(it.name)}</button>`;
        }).join('')
      : '<span class="text-[var(--muted-foreground)] font-mono">Aucun objet dans le projet</span>';
  }
}

function getAllPlayableHeroes() {
  const main = Object.assign({ id: 'hero_main', startSceneId: project.meta?.startSceneId || project.scenes?.[0]?.id }, project.hero || {});
  const extras = Array.isArray(project.heroes) ? project.heroes : [];
  return [main, ...extras];
}

function populatePlayHeroSwitch() {
  const sel = document.getElementById('play-hero-switch');
  if (!sel) return;
  const list = getAllPlayableHeroes();
  if (list.length <= 1) {
    sel.classList.add('hidden');
    return;
  }
  sel.classList.remove('hidden');
  sel.innerHTML = list.map(h => `<option value="${escHtml(h.id)}" ${h.id === (playState?.activeHeroId || 'hero_main') ? 'selected' : ''}>🧑 ${escHtml(h.name || 'Héros')}</option>`).join('');
}

function switchActivePlayHero(heroId) {
  if (!playState) return;
  const list = getAllPlayableHeroes();
  const nextHero = list.find(h => h.id === heroId);
  if (!nextHero || heroId === playState.activeHeroId) return;

  if (!playState.heroStates) playState.heroStates = {};
  playState.heroStates[playState.activeHeroId || 'hero_main'] = {
    sceneId: playState.sceneId,
    x: playState.hero.x,
    y: playState.hero.y,
    inventory: (playState.inventory || []).slice()
  };

  playState.activeHeroId = heroId;
  const saved = playState.heroStates[heroId];
  const targetSceneId = saved?.sceneId || nextHero.startSceneId || playState.sceneId;
  const sc = project.scenes.find(s => s.id === targetSceneId) || project.scenes[0];

  if (sc && sc.id !== playState.sceneId) {
    playJumpToScene(sc.id);
  }
  playState.hero.x = saved?.x ?? nextHero.spawn?.x ?? sc?.spawn?.x ?? 160;
  playState.hero.y = saved?.y ?? nextHero.spawn?.y ?? sc?.spawn?.y ?? 124;
  playState.hero.targetX = playState.hero.x;
  playState.hero.targetY = playState.hero.y;
  playState.hero.walking = false;
  playState.inventory = saved ? saved.inventory.slice() : [];

  populatePlayHeroSwitch();
  renderPlayInventory();
  updateMi3HeldItemUI();
  renderPlayDebug();
  showToast(`🧑 Personnage actif : ${nextHero.name}`);
}

function giveItemToOtherHero(itemId, targetHeroId) {
  if (!playState || !itemId || !targetHeroId || targetHeroId === playState.activeHeroId) return false;
  const idx = playState.inventory.indexOf(itemId);
  if (idx < 0) return false;
  playState.inventory.splice(idx, 1);
  if (!playState.heroStates) playState.heroStates = {};
  if (!playState.heroStates[targetHeroId]) {
    const h = getAllPlayableHeroes().find(x => x.id === targetHeroId);
    playState.heroStates[targetHeroId] = {
      sceneId: h?.startSceneId || playState.sceneId,
      x: h?.spawn?.x ?? 160,
      y: h?.spawn?.y ?? 124,
      inventory: []
    };
  }
  if (!playState.heroStates[targetHeroId].inventory.includes(itemId)) {
    playState.heroStates[targetHeroId].inventory.push(itemId);
  }
  renderPlayInventory();
  updateMi3HeldItemUI();
  renderPlayDebug();
  return true;
}

function schedulePlayTimer(timerId, delayMs, callback) {
  if (!playState) return null;
  if (!playState.timers) playState.timers = {};
  if (playState.timers[timerId]) clearTimeout(playState.timers[timerId]);
  const tid = setTimeout(() => {
    if (!playState || appMode !== 'play') return;
    delete playState.timers[timerId];
    if (typeof callback === 'function') callback();
  }, Math.max(50, Number(delayMs) || 1000));
  playState.timers[timerId] = tid;
  return tid;
}

function clearAllPlayTimers() {
  if (!playState?.timers) return;
  Object.values(playState.timers).forEach(t => clearTimeout(t));
  playState.timers = {};
}

function startPlayFlashback(sceneId, heroId, returnFlag) {
  if (!playState || !sceneId) return false;
  if (!Array.isArray(playState.flashbackStack)) playState.flashbackStack = [];
  playState.flashbackStack.push({
    sceneId: playState.sceneId,
    heroX: playState.hero.x,
    heroY: playState.hero.y,
    activeHeroId: playState.activeHeroId || 'hero_main',
    inventory: (playState.inventory || []).slice(),
    returnFlag: returnFlag || ''
  });
  playState.inFlashback = true;
  if (heroId && typeof switchActivePlayHero === 'function') {
    switchActivePlayHero(heroId);
  }
  playJumpToScene(sceneId);
  playState.inventory = [];
  renderPlayInventory();
  updateMi3HeldItemUI();
  renderPlayDebug();
  showToast('⏪ Flashback démarré');
  return true;
}

function endPlayFlashback() {
  if (!playState || !Array.isArray(playState.flashbackStack) || !playState.flashbackStack.length) return false;
  const snap = playState.flashbackStack.pop();
  playState.inFlashback = playState.flashbackStack.length > 0;
  if (snap.activeHeroId && snap.activeHeroId !== playState.activeHeroId && typeof switchActivePlayHero === 'function') {
    switchActivePlayHero(snap.activeHeroId);
  }
  playJumpToScene(snap.sceneId);
  playState.hero.x = snap.heroX;
  playState.hero.y = snap.heroY;
  playState.hero.targetX = snap.heroX;
  playState.hero.targetY = snap.heroY;
  playState.inventory = snap.inventory.slice();
  if (snap.returnFlag) playState.flags[snap.returnFlag] = true;
  renderPlayInventory();
  updateMi3HeldItemUI();
  renderPlayDebug();
  showToast('⏩ Retour au présent');
  return true;
}

function openWorldMapModal() {
  const m = document.getElementById('play-worldmap-modal');
  const list = document.getElementById('play-worldmap-list');
  if (!m || !list || !playState) return;
  const locs = (Array.isArray(project.worldMap?.locations) && project.worldMap.locations.length)
    ? project.worldMap.locations
    : (project.scenes || []).map(s => ({ id: s.id, name: s.name, sceneId: s.id }));
  list.innerHTML = locs.map(loc => {
    const locked = (loc.unlockFlag && !playState.flags[loc.unlockFlag]) || (loc.unlockItem && !playState.inventory.includes(loc.unlockItem));
    const isCur = loc.sceneId === playState.sceneId;
    return `
      <button type="button" ${locked ? 'disabled' : `onclick="fastTravelToScene('${escHtml(loc.sceneId)}')"`}
        class="p-2.5 rounded-lg border text-left text-xs font-semibold transition-opacity ${locked ? 'opacity-45 cursor-not-allowed bg-[var(--background)] border-[var(--border)]' : (isCur ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-[var(--background)] border-[var(--border)] hover:border-amber-400')}">
        <div>${locked ? '🔒' : '📍'} ${escHtml(loc.name)}</div>
        <div class="text-[10px] font-mono text-[var(--muted-foreground)] mt-0.5">${isCur ? 'Position actuelle' : (locked ? 'Verrouillé' : 'Voyager ici')}</div>
      </button>
    `;
  }).join('');
  m.classList.remove('hidden');
}

function closeWorldMapModal() {
  document.getElementById('play-worldmap-modal')?.classList.add('hidden');
}

function fastTravelToScene(sceneId) {
  closeWorldMapModal();
  playJumpToScene(sceneId);
}

function openTodoModal() {
  const m = document.getElementById('play-todo-modal');
  const list = document.getElementById('play-todo-list');
  if (!m || !list || !playState) return;
  const todos = Array.isArray(project.todos) && project.todos.length
    ? project.todos
    : Object.keys(project.flags || {}).map(k => ({ id: k, text: k.replace(/_/g, ' '), doneFlag: k }));
  list.innerHTML = todos.length
    ? todos.map(t => {
        const done = !!(t.doneFlag && playState.flags[t.doneFlag]);
        return `<div class="p-2 rounded border border-[var(--border)] bg-[var(--background)] flex items-center gap-2 ${done ? 'opacity-60 line-through text-emerald-400' : ''}"><span>${done ? '☑' : '☐'}</span><span>${escHtml(t.text)}</span></div>`;
      }).join('')
    : '<div class="text-[var(--muted-foreground)] font-mono">Aucun objectif défini.</div>';
  m.classList.remove('hidden');
}

function closeTodoModal() {
  document.getElementById('play-todo-modal')?.classList.add('hidden');
}

function togglePlayDifficulty() {
  if (!playState) return;
  playState.difficulty = playState.difficulty === 'casual' ? 'hard' : 'casual';
  const btn = document.getElementById('btn-play-difficulty');
  if (btn) btn.textContent = playState.difficulty === 'casual' ? '🎯 Mode: Casual' : '🎯 Mode: Hard';
  showToast(`Difficulté : ${playState.difficulty === 'casual' ? 'Casual (Simplifié)' : 'Hard (Classique)'}`);
}

function togglePlayFullscreen() {
  const cab = document.getElementById('play-cabinet');
  if (!cab) return;
  if (!document.fullscreenElement) {
    if (cab.requestFullscreen) cab.requestFullscreen().catch(() => {});
  } else {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }
}
