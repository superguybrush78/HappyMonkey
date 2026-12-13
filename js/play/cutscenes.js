/**
 * HappyMonkey — Cut-scenes vidéo plein écran, cinématiques chorégraphiées (moteur) et encart vidéo (PiP).
 * Fichier : js/play/cutscenes.js
 */

// =========================================================================
// CUT-SCENES VIDÉO PLEIN ÉCRAN & ENCART VIDÉO / PORTRAIT EN CONVERSATION (PiP)
// =========================================================================
let activeCutsceneResolve = null;
let activeCutsceneTimer = null;
let videoInsetEnabled = true;

function togglePlayVideoInset() {
  videoInsetEnabled = !videoInsetEnabled;
  const btn = document.getElementById('btn-video-inset-toggle');
  if (btn) btn.textContent = videoInsetEnabled ? '📹 Encart: ON' : '📹 Encart: OFF';
  if (!videoInsetEnabled) hideVideoInset();
}

function showVideoInset({ speakerName, videoUrl, portraitUrl, charCfg, speaking }) {
  if (!videoInsetEnabled) return;
  const box = document.getElementById('play-video-inset');
  const vid = document.getElementById('play-inset-video');
  const img = document.getElementById('play-inset-img');
  const spk = document.getElementById('play-inset-speaker');
  const mode = document.getElementById('play-inset-mode');
  const wave = document.getElementById('play-inset-wave');
  if (!box || !vid || !img) return;

  box.classList.remove('hidden');
  box.classList.toggle('hm-inset-speaking', !!speaking);
  if (spk) spk.textContent = (speakerName || 'Interlocuteur').slice(0, 18);
  if (wave) wave.classList.toggle('hidden', !speaking);

  if (videoUrl) {
    img.classList.add('hidden');
    vid.classList.remove('hidden');
    if (vid.dataset.src !== videoUrl) {
      vid.dataset.src = videoUrl;
      vid.src = videoUrl;
    }
    if (mode) mode.textContent = speaking ? 'VIDÉO' : 'PAUSE';
    if (speaking) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  } else {
    vid.pause();
    vid.classList.add('hidden');
    img.classList.remove('hidden');
    const resolvedUrl = portraitUrl || (charCfg ? renderCharacterToDataUrl(charCfg, getArtStyle()) : '');
    if (resolvedUrl) img.src = resolvedUrl;
    if (mode) mode.textContent = portraitUrl ? 'PORTRAIT' : 'LIVE';
  }
}

function hideVideoInset() {
  const box = document.getElementById('play-video-inset');
  const vid = document.getElementById('play-inset-video');
  if (vid) { try { vid.pause(); } catch (e) {} }
  if (box) {
    box.classList.add('hidden');
    box.classList.remove('hm-inset-speaking');
  }
}

function setChoreoHudVisible(visible, title, skippable, letterbox) {
  const hud = document.getElementById('play-choreo-hud');
  const topBar = document.getElementById('play-choreo-top');
  const botBar = document.getElementById('play-choreo-bottom');
  const titleEl = document.getElementById('play-choreo-title');
  const skipBtn = document.getElementById('play-choreo-skip');
  if (!hud) return;
  hud.classList.toggle('hidden', !visible);
  if (topBar) topBar.classList.toggle('hidden', !visible || !letterbox);
  if (botBar) botBar.classList.toggle('hidden', !visible || !letterbox);
  if (titleEl) titleEl.textContent = title ? `🎭 ${title}` : '🎭 CINÉMATIQUE';
  if (skipBtn) skipBtn.classList.toggle('hidden', skippable === false);
}

function skipActiveCutscene(force) {
  // 1. Skip full-screen video / storyboard cutscene if open
  const ov = document.getElementById('play-cutscene-overlay');
  const vid = document.getElementById('play-cutscene-video');
  if (activeCutsceneTimer) { clearTimeout(activeCutsceneTimer); activeCutsceneTimer = null; }
  if (vid) { try { vid.pause(); vid.onended = null; vid.onerror = null; } catch (e) {} }
  if (ov) ov.classList.add('hidden');
  const res = activeCutsceneResolve;
  activeCutsceneResolve = null;

  // 2. Skip choreographed engine cutscene if running
  const cc = playState?.choreoCutscene;
  if (cc) {
    if (!force && cc.cutscene?.skippable === false) return;
    cc.skipped = true;
    if (typeof cc.cancelStep === 'function') {
      const fn = cc.cancelStep;
      cc.cancelStep = null;
      fn();
    }
    skipCurrentSpeech();
    hideVideoInset();
    if (playState) {
      playState.hero.walking = false;
      playState.hero.onArrive = null;
      Object.values(playState.npcPos || {}).forEach(p => {
        p.walking = false;
        p.onArrive = null;
      });
      playState.choreoFade = null;
      playState.fadeAlpha = 0;
    }
    return;
  }

  if (playState) playState.cutsceneActive = false;
  if (res) res();
}

function playCutscene({ url, title, text, prompt, stillUrl }) {
  return new Promise(resolve => {
    skipActiveCutscene(true);
    const ov = document.getElementById('play-cutscene-overlay');
    const vid = document.getElementById('play-cutscene-video');
    const sb = document.getElementById('play-cutscene-storyboard');
    const still = document.getElementById('play-cutscene-still');
    const titleEl = document.getElementById('play-cutscene-title');
    const promptEl = document.getElementById('play-cutscene-prompt-preview');
    const subEl = document.getElementById('play-cutscene-subtitle');
    const badgeEl = document.getElementById('play-cutscene-badge');
    if (!ov) { resolve(); return; }

    activeCutsceneResolve = resolve;
    if (playState) playState.cutsceneActive = true;
    closeMi3Coin();
    closeMi3Chest();
    hideVideoInset();
    ov.classList.remove('hidden');
    if (subEl) subEl.textContent = text || '';

    const showStoryboard = () => {
      vid.classList.add('hidden');
      sb.classList.remove('hidden');
      if (badgeEl) badgeEl.textContent = '🎬 CUT-SCENE (STORYBOARD)';
      if (titleEl) titleEl.textContent = title || 'Cut-scene';
      if (promptEl) promptEl.textContent = prompt ? `Prompt vidéo : « ${prompt.slice(0, 175)} »` : '';
      if (stillUrl) {
        still.src = stillUrl;
        still.classList.remove('hidden');
        still.classList.remove('hm-kenburns');
        void still.offsetWidth;
        still.classList.add('hm-kenburns');
      } else {
        still.classList.add('hidden');
      }
      const dur = Math.max(3200, Math.min(6500, ((text || '').length + 40) * 52));
      activeCutsceneTimer = setTimeout(() => skipActiveCutscene(), dur);
    };

    if (url) {
      sb.classList.add('hidden');
      vid.classList.remove('hidden');
      if (badgeEl) badgeEl.textContent = `🎬 CUT-SCENE VIDÉO${title ? ' · ' + title.toUpperCase() : ''}`;
      vid.src = url;
      vid.currentTime = 0;
      vid.onended = () => skipActiveCutscene();
      vid.onerror = () => showStoryboard();
      vid.play().catch(() => showStoryboard());
    } else {
      showStoryboard();
    }
  });
}

// =========================================================================
// CINÉMATIQUES CHORÉGRAPHIÉES (CUTSCENES MOTEUR — SCUMM / AGS)
// =========================================================================

function getLiveNpcPosition(hs) {
  if (!hs) return { x: 160, y: 120, facing: -1, dir: 'left', yaw: -0.52, walking: false, walkFrame: 0, walkTick: 0 };
  const pos = playState?.npcPos?.[hs.id];
  if (pos) return pos;
  const facing = hs.facing || -1;
  return {
    x: hs.x + hs.w / 2,
    y: hs.y + hs.h,
    facing,
    dir: facing < 0 ? 'left' : 'right',
    yaw: facing >= 0 ? 0.52 : -0.52,
    walking: false,
    walkFrame: 0,
    walkTick: 0
  };
}

function ensureLiveNpcPos(hs) {
  if (!playState) return null;
  if (!playState.npcPos) playState.npcPos = {};
  if (!playState.npcPos[hs.id]) {
    const facing = hs.facing || -1;
    playState.npcPos[hs.id] = {
      x: hs.x + hs.w / 2,
      y: hs.y + hs.h,
      targetX: hs.x + hs.w / 2,
      targetY: hs.y + hs.h,
      facing,
      dir: facing < 0 ? 'left' : 'right',
      yaw: facing >= 0 ? 0.52 : -0.52,
      walking: false,
      walkFrame: 0,
      walkTick: 0,
      speed: 1.65,
      onArrive: null
    };
  }
  return playState.npcPos[hs.id];
}

function walkNpcTo(hotspotId, x, y, speed) {
  return new Promise(resolve => {
    if (!playState) { resolve(); return; }
    const sc = project.scenes.find(s => s.id === playState.sceneId);
    const hs = (sc?.hotspots || []).find(h => h.id === hotspotId);
    if (!hs) { resolve(); return; }
    const pos = ensureLiveNpcPos(hs);
    const tx = Math.max(10, Math.min(GAME_W - 10, Number(x) || pos.x));
    const ty = Math.max(40, Math.min(GAME_H - 4, Number(y) || pos.y));
    const dist = Math.hypot(tx - pos.x, ty - pos.y);
    if (dist < 2.5) {
      pos.x = tx;
      pos.y = ty;
      pos.walking = false;
      resolve();
      return;
    }
    pos.targetX = tx;
    pos.targetY = ty;
    pos.speed = Math.max(0.4, Math.min(6, Number(speed) || 1.65));
    pos.walking = true;
    pos.onArrive = resolve;
  });
}

function applyCharacterFacing(targetId, dir) {
  if (!playState) return;
  const cleanDir = ['left', 'right', 'up', 'down'].includes(dir) ? dir : 'right';
  const facing = cleanDir === 'left' ? -1 : 1;
  const yawMap = { right: 0.55, left: -0.55, down: 0, up: Math.PI };
  if (!targetId || targetId === '__hero__') {
    playState.hero.dir = cleanDir;
    if (cleanDir === 'left' || cleanDir === 'right') playState.hero.facing = facing;
    playState.hero.yaw = yawMap[cleanDir] ?? 0.45;
  } else {
    const sc = project.scenes.find(s => s.id === playState.sceneId);
    const hs = (sc?.hotspots || []).find(h => h.id === targetId);
    if (hs) {
      const pos = ensureLiveNpcPos(hs);
      pos.dir = cleanDir;
      if (cleanDir === 'left' || cleanDir === 'right') pos.facing = facing;
      pos.yaw = yawMap[cleanDir] ?? -0.52;
    }
  }
}

function runChoreoFade(colorName, dir, durationMs, cc) {
  return new Promise(resolve => {
    if (!playState) { resolve(); return; }
    const colorHex = colorName === 'white' ? '#ffffff' : '#000000';
    const isIn = dir === 'in';
    const dur = Math.max(80, Math.min(5000, parseInt(durationMs, 10) || 600));
    const fadeObj = {
      color: colorHex,
      fromAlpha: isIn ? 1 : 0,
      toAlpha: isIn ? 0 : 1,
      alpha: isIn ? 1 : 0,
      startTime: Date.now(),
      durationMs: dur,
      resolve: () => {
        if (fadeObj.toAlpha <= 0 && playState && playState.choreoFade === fadeObj) {
          playState.choreoFade = null;
        }
        resolve();
      }
    };
    playState.fadeAlpha = 0;
    playState.choreoFade = fadeObj;
    if (cc) {
      cc.cancelStep = () => {
        if (playState && playState.choreoFade === fadeObj) playState.choreoFade = null;
        resolve();
      };
    }
  });
}

function applyChoreoStepInstant(st) {
  if (!playState || !st) return;
  if (st.type === 'set_flag' && st.target) {
    playState.flags[st.target] = st.value !== false;
    renderPlayDebug();
  } else if (st.type === 'give_item' && st.target) {
    if (!playState.inventory.includes(st.target)) {
      playState.inventory.push(st.target);
      renderPlayInventory();
    }
  } else if (st.type === 'set_visible' && st.target) {
    playState.visibility[st.target] = st.value !== false;
  } else if (st.type === 'move') {
    const sc = project.scenes.find(s => s.id === playState.sceneId);
    if (!st.target || st.target === '__hero__') {
      const cl = clampToWalkbox(Number(st.x) || playState.hero.x, Number(st.y) || playState.hero.y, sc?.walkbox);
      playState.hero.x = cl.x;
      playState.hero.y = cl.y;
      playState.hero.targetX = cl.x;
      playState.hero.targetY = cl.y;
      playState.hero.walking = false;
      playState.hero.walkFrame = 0;
    } else {
      const hs = (sc?.hotspots || []).find(h => h.id === st.target);
      if (hs) {
        const pos = ensureLiveNpcPos(hs);
        pos.x = Math.max(10, Math.min(GAME_W - 10, Number(st.x) || pos.x));
        pos.y = Math.max(40, Math.min(GAME_H - 4, Number(st.y) || pos.y));
        pos.targetX = pos.x;
        pos.targetY = pos.y;
        pos.walking = false;
        pos.walkFrame = 0;
      }
    }
  } else if (st.type === 'face') {
    applyCharacterFacing(st.target, st.dir);
  } else if (st.type === 'change_scene' && st.target) {
    const nextSc = project.scenes.find(s => s.id === st.target);
    if (nextSc) {
      playState.sceneId = nextSc.id;
      playState.hero.x = st.x ?? nextSc.spawn?.x ?? 160;
      playState.hero.y = st.y ?? nextSc.spawn?.y ?? 124;
      playState.hero.targetX = playState.hero.x;
      playState.hero.targetY = playState.hero.y;
      playState.hero.walking = false;
      playState.npcPos = {};
      playState.hoveredTarget = null;
      if (typeof SoundEngine !== 'undefined' && SoundEngine.transitionSceneMusic) {
        SoundEngine.transitionSceneMusic(nextSc, { crossfadeMs: 700 });
      }
      populatePlaySceneJump();
      updatePlaySentence();
      renderPlayDebug();
    }
  }
}

async function playChoreoCutscene(cutsceneOrId) {
  if (!playState || appMode !== 'play') return;
  const cut = typeof cutsceneOrId === 'string'
    ? (typeof getChoreoCutsceneById === 'function' ? getChoreoCutsceneById(cutsceneOrId) : null)
    : cutsceneOrId;
  if (!cut || !Array.isArray(cut.steps) || cut.steps.length === 0) return;

  // Cancel any prior cutscene cleanly
  if (playState.cutsceneActive) skipActiveCutscene(true);

  const prevBusy = playState.busy;
  playState.busy = true;
  playState.cutsceneActive = true;
  closeMi3Coin();
  closeMi3Chest();
  hideVideoInset();
  const mi3Hud = document.getElementById('mi3-hud');
  if (mi3Hud && getUiStyle() === 'mi3') mi3Hud.classList.add('hidden');

  setChoreoHudVisible(true, cut.name, cut.skippable !== false, cut.letterbox !== false);

  const cc = {
    cutscene: cut,
    skipped: false,
    stepIdx: 0,
    cancelStep: null
  };
  playState.choreoCutscene = cc;

  const steps = cut.steps;
  for (let i = 0; i < steps.length; i++) {
    cc.stepIdx = i;
    if (cc.skipped || !playState || appMode !== 'play') {
      // Fast-forward remaining stateful effects so skipping never causes a softlock
      if (playState && appMode === 'play') {
        for (let j = i; j < steps.length; j++) {
          applyChoreoStepInstant(steps[j]);
        }
      }
      break;
    }

    const st = steps[i];
    cc.cancelStep = null;

    if (st.type === 'move') {
      const spd = Math.max(0.4, Math.min(6, Number(st.speed) || 1.65));
      if (!st.target || st.target === '__hero__') {
        await new Promise(resolve => {
          cc.cancelStep = () => {
            if (playState) {
              playState.hero.walking = false;
              playState.hero.onArrive = null;
            }
            resolve();
          };
          walkHeroTo(Number(st.x) || 160, Number(st.y) || 124, spd).then(resolve);
        });
      } else {
        await new Promise(resolve => {
          cc.cancelStep = () => {
            const p = playState?.npcPos?.[st.target];
            if (p) { p.walking = false; p.onArrive = null; }
            resolve();
          };
          walkNpcTo(st.target, Number(st.x) || 160, Number(st.y) || 124, spd).then(resolve);
        });
      }
      if (cc.skipped) {
        // Ensure the character reached final position on skip
        applyChoreoStepInstant(st);
      }
    } else if (st.type === 'face') {
      applyCharacterFacing(st.target, st.dir);
    } else if (st.type === 'say' && st.text) {
      const sc = project.scenes.find(s => s.id === playState.sceneId);
      if (st.target === '__narrator__') {
        await new Promise(resolve => {
          cc.cancelStep = () => { skipCurrentSpeech(); resolve(); };
          sayLine(st.text, GAME_W / 2, 34, st.color || '#fde68a', false, { voiceUrl: st.voiceUrl || '', speaker: 'Narrateur' }).then(resolve);
        });
      } else if (!st.target || st.target === '__hero__') {
        await new Promise(resolve => {
          cc.cancelStep = () => { skipCurrentSpeech(); resolve(); };
          sayLine(st.text, playState.hero.x, playState.hero.y - 34, st.color || project.hero.speechColor || '#ffffff', true, { voiceUrl: st.voiceUrl || '', speaker: project.hero?.name || 'Héros' }).then(resolve);
        });
      } else {
        const hs = (sc?.hotspots || []).find(h => h.id === st.target);
        const pos = hs ? getLiveNpcPosition(hs) : { x: GAME_W / 2, y: 80 };
        if (hs) {
          const npcDlg = (project.dialogues || []).find(d => d.id === hs.dialogueId);
          showVideoInset({
            speakerName: hs.name,
            videoUrl: npcDlg?.videoUrl || hs.videoUrl || '',
            portraitUrl: npcDlg?.portraitUrl || hs.happyPortraitUrl || '',
            charCfg: resolveNpcCharCfg(hs.npcPreset || 'captain', hs.charConfig),
            speaking: true
          });
        }
        await new Promise(resolve => {
          cc.cancelStep = () => { skipCurrentSpeech(); hideVideoInset(); resolve(); };
          sayLine(st.text, pos.x, Math.max(24, pos.y - 36), st.color || hs?.speechColor || '#ffcf6b', false, { voiceUrl: st.voiceUrl || '', speaker: hs?.name || 'PNJ' }).then(() => {
            hideVideoInset();
            resolve();
          });
        });
      }
    } else if (st.type === 'anim') {
      const dur = Math.max(150, Math.min(5000, parseInt(st.durationMs, 10) || 700));
      const cycId = st.cycleId || 'action';
      if (!st.target || st.target === '__hero__') {
        playState.hero.actionKind = cycId;
        playState.hero.actionUntil = Date.now() + dur;
      } else {
        if (!playState.npcAnims) playState.npcAnims = {};
        playState.npcAnims[st.target] = { cycleId: cycId, until: Date.now() + dur };
      }
      await new Promise(resolve => {
        const t = setTimeout(resolve, dur);
        cc.cancelStep = () => { clearTimeout(t); resolve(); };
      });
    } else if (st.type === 'sfx') {
      SoundEngine.playSfx(st.value || 'click');
    } else if (st.type === 'fade') {
      await runChoreoFade(st.color || 'black', st.dir || 'in', st.durationMs || 600, cc);
    } else if (st.type === 'wait') {
      const dur = Math.max(50, Math.min(10000, parseInt(st.durationMs, 10) || 600));
      await new Promise(resolve => {
        const t = setTimeout(resolve, dur);
        cc.cancelStep = () => { clearTimeout(t); resolve(); };
      });
    } else if (st.type === 'set_flag' || st.type === 'give_item' || st.type === 'set_visible' || st.type === 'change_scene') {
      applyChoreoStepInstant(st);
    }
  }

  // Cleanup
  setChoreoHudVisible(false, '', true, true);
  hideVideoInset();
  if (playState) {
    playState.choreoCutscene = null;
    playState.cutsceneActive = false;
    playState.choreoFade = null;
    playState.busy = prevBusy;
    if (mi3Hud && getUiStyle() === 'mi3' && !playState.dialogue) {
      mi3Hud.classList.remove('hidden');
    }
    updatePlaySentence();
    renderPlayDebug();
  }
}

async function triggerSceneEntryChoreo(sceneId) {
  if (!playState || appMode !== 'play') return false;
  if (typeof getSceneEntryChoreoCutscenes !== 'function') return false;
  const list = getSceneEntryChoreoCutscenes(sceneId);
  let played = false;
  for (const cut of list) {
    if (!playState || appMode !== 'play') break;
    if (cut.once && playState.seenChoreoCutscenes?.[cut.id]) continue;
    if (cut.condFlag && !checkFlagCond(cut.condFlag)) continue;
    if (!playState.seenChoreoCutscenes) playState.seenChoreoCutscenes = {};
    playState.seenChoreoCutscenes[cut.id] = true;
    played = true;
    await playChoreoCutscene(cut);
  }
  return played;
}
