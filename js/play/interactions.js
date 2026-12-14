/**
 * HappyMonkey — Playtest : parole, déplacement, interactions et dialogues.
 * Fichier : js/play/interactions.js
 */

function evalSingleCond(expr) {
  const s = (expr || '').trim();
  if (!s) return true;
  if (s === 'ally_in_scene' || s.startsWith('ally_in_scene:')) {
    const targetId = s.includes(':') ? s.split(':')[1].trim() : '';
    if (typeof getAllPlayableHeroes !== 'function' || !playState) return false;
    return getAllPlayableHeroes().some(h => {
      if (h.id === (playState.activeHeroId || 'hero_main')) return false;
      if (targetId && h.id !== targetId) return false;
      const hScene = playState.heroStates?.[h.id]?.sceneId || h.startSceneId;
      return hScene === playState.sceneId;
    });
  }
  const m = s.match(/^([a-zA-Z0-9_]+)\s*(>=|<=|==|!=|>|<)\s*(-?\d+(?:\.\d+)?)$/);
  if (m) {
    const val = Number(playState?.flags?.[m[1]] ?? 0);
    const rhs = Number(m[3]);
    if (m[2] === '>=') return val >= rhs;
    if (m[2] === '<=') return val <= rhs;
    if (m[2] === '==') return val === rhs;
    if (m[2] === '!=') return val !== rhs;
    if (m[2] === '>') return val > rhs;
    if (m[2] === '<') return val < rhs;
  }
  if (s.startsWith('!')) return !playState?.flags?.[s.slice(1).trim()];
  return !!playState?.flags?.[s];
}

function checkFlagCond(condFlag) {
  if (!condFlag) return true;
  const raw = String(condFlag).trim();
  if (!raw) return true;
  if (raw.includes('||')) return raw.split('||').some(part => checkFlagCond(part));
  if (raw.includes('&&')) return raw.split('&&').every(part => evalSingleCond(part));
  return evalSingleCond(raw);
}

function sayLine(text, x, y, color, isHero, opts) {
  return new Promise(resolve => {
    if (!playState) { resolve(); return; }
    const voiceUrl = opts?.voiceUrl || '';
    const hasVoice = !!(voiceUrl && SoundEngine.isVoiceOn && SoundEngine.isVoiceOn());
    let rec = null;
    if (hasVoice && SoundEngine.playVoiceTrack) {
      rec = SoundEngine.playVoiceTrack(voiceUrl, {
        speaker: opts?.speaker || (isHero ? project.hero?.name : 'PNJ'),
        onDuration: (ms) => {
          if (playState?.speech && playState.speech.resolve === wrappedResolve && ms > 300) {
            playState.speech.expiresAt = Math.max(playState.speech.expiresAt, Date.now() + Math.min(18000, ms + 250));
          }
        },
        onEnded: () => {
          if (playState?.speech && playState.speech.resolve === wrappedResolve) {
            skipCurrentSpeech();
          }
        }
      });
    } else if (!opts?.silentBlip) {
      SoundEngine.playSfx('blip');
    }

    const dur = Math.max(1800, Math.min(6000, (text || '').length * 58));
    let done = false;
    const wrappedResolve = () => {
      if (done) return;
      done = true;
      if (SoundEngine.stopVoiceTrack) SoundEngine.stopVoiceTrack();
      resolve();
    };
    playState.speech = {
      text,
      x: Math.max(46, Math.min(GAME_W - 46, x)),
      y: Math.max(24, Math.min(GAME_H - 22, y)),
      color: color || '#ffffff',
      isHero,
      hasVoice: !!rec,
      expiresAt: Date.now() + dur,
      resolve: wrappedResolve
    };
  });
}

function skipCurrentSpeech() {
  if (SoundEngine.stopVoiceTrack) SoundEngine.stopVoiceTrack();
  if (playState?.speech) {
    const res = playState.speech.resolve;
    playState.speech = null;
    if (res) res();
  }
}

function walkHeroTo(x, y, speed) {
  return new Promise(resolve => {
    const sc = project.scenes.find(s => s.id === playState.sceneId);
    const clamped = clampToWalkbox(x, y, sc?.walkbox);
    const dist = Math.hypot(clamped.x - playState.hero.x, clamped.y - playState.hero.y);
    if (dist < 4) { resolve(); return; }
    playState.hero.targetX = clamped.x;
    playState.hero.targetY = clamped.y;
    playState.hero.walkSpeedOverride = speed ? Math.max(0.35, Math.min(6, Number(speed))) : 0;
    playState.hero.walking = true;
    playState.hero.onArrive = resolve;
  });
}


async function executeInteraction(hs, verbId, itemId) {
  playState.busy = true;
  playState.selectedVerb = null;
  playState.selectedItem = null;
  updateMi3HeldItemUI();
  renderPlayVerbs();
  renderPlayInventory();
  updatePlaySentence();

  if (hs.walkTo) {
    await walkHeroTo(hs.walkTo.x, hs.walkTo.y);
  }
  const nPosInit = hs.type === 'npc' && typeof getLiveNpcPosition === 'function' ? getLiveNpcPosition(hs) : null;
  const centerX = nPosInit ? nPosInit.x : (hs.x + hs.w / 2);
  playState.hero.facing = centerX >= playState.hero.x ? 1 : -1;
  playState.hero.dir = playState.hero.facing >= 0 ? 'right' : 'left';
  if (verbId === 'pick') {
    playState.hero.actionKind = 'pickup_low';
    playState.hero.actionUntil = Date.now() + 620;
  } else if (['open', 'close', 'push', 'pull', 'use', 'give'].includes(verbId)) {
    playState.hero.actionKind = 'action';
    playState.hero.actionUntil = Date.now() + 580;
  } else if (verbId === 'look') {
    playState.hero.actionKind = 'look';
    playState.hero.actionUntil = Date.now() + 650;
  }

  const rules = hs.interactions || [];
  let match = rules.find(r =>
    r.verb === verbId &&
    (r.itemId || '') === (itemId || '') &&
    checkFlagCond(r.condFlag)
  );
  // In MI3 mode, if using/giving an item on a target, also check the alternate verb (use <-> give)
  if (!match && itemId) {
    const alt = verbId === 'give' ? 'use' : 'give';
    match = rules.find(r => r.verb === alt && r.itemId === itemId && checkFlagCond(r.condFlag));
  }

  if (!match) {
    playState.hero.actionKind = 'react';
    playState.hero.actionUntil = Date.now() + 620;
    SoundEngine.playSfx('error');
    const vDef = project.verbs.find(v => v.id === verbId);
    const fallback = itemId
      ? "Je ne pense pas que ça marche ensemble."
      : (vDef?.defaultReply || "Je ne peux pas faire ça.");
    await sayLine(fallback, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true);
    playState.busy = false;
    return;
  }

  const matchActions = match.actions || [];
  const hasExplicitSfx = matchActions.some(a => a && a.type === 'sfx');
  if (hs.interactionSfx && hs.interactionSfx !== 'none') {
    SoundEngine.playSfx(hs.interactionSfx);
  } else if (!hasExplicitSfx && hs.interactionSfx !== 'none') {
    if (hs.type === 'exit' && (verbId === 'open' || verbId === 'use')) {
      SoundEngine.playSfx('door');
    } else if (verbId === 'pick') {
      SoundEngine.playSfx('pickup');
    } else if (verbId === 'open' || verbId === 'close') {
      SoundEngine.playSfx('door');
    } else if (verbId === 'use' || verbId === 'give' || verbId === 'push' || verbId === 'pull') {
      SoundEngine.playSfx('click');
    }
  }

  for (const act of matchActions) {
    if (!playState || appMode !== 'play') break;
    if (act.type === 'say_hero' && act.text) {
      await sayLine(act.text, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true, {
        voiceUrl: act.voiceUrl || '',
        speaker: project.hero?.name || 'Héros'
      });
    } else if (act.type === 'say_npc' && act.text) {
      const nPos = hs.type === 'npc' && typeof getLiveNpcPosition === 'function' ? getLiveNpcPosition(hs) : null;
      const nx = nPos ? nPos.x : (hs.x + hs.w / 2);
      const ny = nPos ? Math.max(24, nPos.y - 36) : Math.max(24, hs.y - 6);
      const npcDlg = project.dialogues.find(d => d.id === hs.dialogueId);
      showVideoInset({
        speakerName: hs.name,
        videoUrl: npcDlg?.videoUrl || hs.videoUrl || '',
        portraitUrl: npcDlg?.portraitUrl || hs.happyPortraitUrl || '',
        charCfg: resolveNpcCharCfg(hs.npcPreset || 'captain', hs.charConfig),
        speaking: true
      });
      await sayLine(act.text, nx, ny, hs.speechColor || '#ffcf6b', false, {
        voiceUrl: act.voiceUrl || '',
        speaker: hs.name
      });
      hideVideoInset();
    } else if (act.type === 'give_item' && act.target) {
      if (!playState.inventory.includes(act.target)) {
        playState.inventory.push(act.target);
        renderPlayInventory();
      }
    } else if (act.type === 'remove_item' && act.target) {
      playState.inventory = playState.inventory.filter(x => x !== act.target);
      renderPlayInventory();
    } else if (act.type === 'set_flag' && act.target) {
      playState.flags[act.target] = act.value !== false;
      renderPlayDebug();
    } else if (act.type === 'set_visible' && act.target) {
      playState.visibility[act.target] = act.value !== false;
    } else if (act.type === 'sfx') {
      SoundEngine.playSfx(act.value || 'click');
    } else if (act.type === 'play_anim') {
      const dur = Math.max(150, Math.min(5000, parseInt(act.durationMs, 10) || 700));
      const cycId = act.cycleId || 'action';
      if (!act.target || act.target === '__hero__') {
        playState.hero.actionKind = cycId;
        playState.hero.actionUntil = Date.now() + dur;
      } else {
        if (!playState.npcAnims) playState.npcAnims = {};
        playState.npcAnims[act.target] = { cycleId: cycId, until: Date.now() + dur };
      }
      await new Promise(res => setTimeout(res, dur));
    } else if (act.type === 'play_choreo' && act.target) {
      if (typeof playChoreoCutscene === 'function') {
        await playChoreoCutscene(act.target);
      }
    } else if (act.type === 'play_cutscene') {
      const curSc = project.scenes.find(s => s.id === playState.sceneId);
      await playCutscene({
        url: act.url || '',
        title: act.title || curSc?.name || 'Cut-scene',
        text: act.text || '',
        prompt: act.prompt || curSc?.videoPrompt || '',
        stillUrl: curSc?.bgDataUrl || ''
      });
    } else if (act.type === 'open_minigame') {
      if (typeof openMinigameModal === 'function') openMinigameModal(act.config || act);
    } else if (act.type === 'start_flashback' && act.target) {
      if (typeof startPlayFlashback === 'function') startPlayFlashback(act.target, act.heroId || '', act.returnFlag || '');
    } else if (act.type === 'end_flashback') {
      if (typeof endPlayFlashback === 'function') endPlayFlashback();
    } else if (act.type === 'change_scene' && act.target) {
      const nextSc = project.scenes.find(s => s.id === act.target);
      if (nextSc) {
        playState.sceneId = nextSc.id;
        playState.hero.x = act.x ?? nextSc.spawn?.x ?? 160;
        playState.hero.y = act.y ?? nextSc.spawn?.y ?? 124;
        playState.hero.targetX = playState.hero.x;
        playState.hero.targetY = playState.hero.y;
        playState.npcPos = {};
        playState.fadeAlpha = 1;
        playState.fadeDir = -1;
        playState.hoveredTarget = null;
        if (typeof SoundEngine !== 'undefined' && SoundEngine.transitionSceneMusic) {
          SoundEngine.transitionSceneMusic(nextSc, { crossfadeMs: 700 });
        }
        populatePlaySceneJump();
        updatePlaySentence();
        renderPlayDebug();
        if (nextSc.introCutsceneUrl && !playState.seenCutscenes?.[nextSc.id]) {
          if (!playState.seenCutscenes) playState.seenCutscenes = {};
          playState.seenCutscenes[nextSc.id] = true;
          await playCutscene({
            url: nextSc.introCutsceneUrl,
            title: nextSc.name,
            text: nextSc.happyDescription || '',
            prompt: nextSc.videoPrompt || '',
            stillUrl: nextSc.bgDataUrl || ''
          });
        }
        if (typeof triggerSceneEntryChoreo === 'function') {
          await triggerSceneEntryChoreo(nextSc.id);
        }
      }
    } else if (act.type === 'dialogue' && act.target) {
      const dlg = project.dialogues.find(d => d.id === act.target);
      if (dlg) {
        await runDialogue(dlg, hs);
      }
    } else if (act.type === 'victory') {
      document.getElementById('play-victory-title').textContent = act.title || 'Victoire !';
      document.getElementById('play-victory-text').textContent = act.text || '';
      document.getElementById('play-victory-overlay').classList.remove('hidden');
      break;
    }
  }
  playState.busy = false;
}

async function runDialogue(dlg, hs) {
  const isMi3 = getUiStyle() === 'mi3';
  const npcX = hs ? hs.x + hs.w / 2 : 160;
  const npcY = hs ? Math.max(24, hs.y - 6) : 50;
  const npcColor = dlg.speakerColor || hs?.speechColor || '#ffcf6b';
  const npcCfg = hs ? resolveNpcCharCfg(hs.npcPreset || 'captain', hs.charConfig) : null;
  const heroCfg = resolveHeroCharCfg(project.hero);
  const showNpcInset = (speaking) => showVideoInset({
    speakerName: dlg.speakerName || dlg.name,
    videoUrl: dlg.videoUrl || hs?.videoUrl || '',
    portraitUrl: dlg.portraitUrl || hs?.happyPortraitUrl || '',
    charCfg: npcCfg,
    speaking
  });
  const showHeroInset = (speaking) => showVideoInset({
    speakerName: project.hero?.name || 'Héros',
    videoUrl: project.hero?.videoUrl || '',
    portraitUrl: project.hero?.portraitUrl || '',
    charCfg: heroCfg,
    speaking
  });

  let currentNodeId = dlg.startNodeId || dlg.nodes[0]?.id;
  playState.dialogue = { dlg, nodeId: currentNodeId };
  closeMi3Coin();
  closeMi3Chest();

  if (isMi3) {
    document.getElementById('mi3-hud').classList.add('hidden');
    document.getElementById('mi3-dialogue-overlay').classList.remove('hidden');
    document.getElementById('mi3-dialogue-speaker').textContent = `💬 ${dlg.speakerName || dlg.name}`;
  } else {
    document.getElementById('play-scumm-panel').classList.add('hidden');
    document.getElementById('play-dialogue-panel').classList.remove('hidden');
    document.getElementById('play-dialogue-speaker').textContent = `💬 ${dlg.speakerName || dlg.name}`;
    document.getElementById('play-sentence-bar').textContent = `En conversation avec ${dlg.speakerName || dlg.name}`;
  }

  showNpcInset(false);

  while (currentNodeId && currentNodeId !== 'END' && appMode === 'play' && playState) {
    const node = dlg.nodes.find(n => n.id === currentNodeId);
    if (!node) break;
    if (node.npcText) {
      showNpcInset(true);
      await sayLine(node.npcText, npcX, npcY, npcColor, false, {
        voiceUrl: node.npcVoiceUrl || '',
        speaker: dlg.speakerName || dlg.name
      });
      showNpcInset(false);
    }
    const avail = (node.choices || []).filter(ch => {
      if (ch.condFlag && !checkFlagCond(ch.condFlag)) return false;
      if (ch.condItem && !playState.inventory.includes(ch.condItem)) return false;
      return true;
    });
    if (avail.length === 0) break;

    const chosen = await new Promise(resolve => {
      const container = document.getElementById(isMi3 ? 'mi3-dialogue-choices' : 'play-dialogue-choices');
      container.innerHTML = avail.map((ch, idx) => isMi3 ? `
        <button type="button" data-cidx="${idx}"
          class="w-full text-left px-3 py-1.5 rounded bg-[#2b170c] hover:bg-[#472613] border border-[#73451d] hover:border-[#ffd978] text-xs sm:text-sm font-mono text-[#ffefc2] transition-colors">
          ▸ ${escHtml(ch.text)}
        </button>
      ` : `
        <button type="button" data-cidx="${idx}"
          class="w-full text-left px-3 py-1.5 rounded bg-[#161229] hover:bg-[#2a214a] border border-[#2d244a] hover:border-[#7de2ff] text-xs sm:text-sm font-mono text-[#e9e4ff] transition-colors">
          ▸ ${escHtml(ch.text)}
        </button>
      `).join('');
      container.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => {
          container.innerHTML = '<div class="text-xs font-mono text-[#d6b88a] italic">...</div>';
          resolve(avail[parseInt(btn.dataset.cidx, 10)]);
        };
      });
    });

    showHeroInset(true);
    await sayLine(chosen.text, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true, {
      voiceUrl: chosen.heroVoiceUrl || '',
      speaker: project.hero?.name || 'Héros'
    });
    if (chosen.setFlag) {
      playState.flags[chosen.setFlag] = true;
      renderPlayDebug();
    }
    if (chosen.removeItem) {
      playState.inventory = playState.inventory.filter(x => x !== chosen.removeItem);
      renderPlayInventory();
    }
    if (chosen.giveItem && !playState.inventory.includes(chosen.giveItem)) {
      SoundEngine.playSfx('pickup');
      playState.inventory.push(chosen.giveItem);
      renderPlayInventory();
    }
    if (chosen.npcReply) {
      showNpcInset(true);
      await sayLine(chosen.npcReply, npcX, npcY, npcColor, false, {
        voiceUrl: chosen.npcVoiceUrl || '',
        speaker: dlg.speakerName || dlg.name
      });
      showNpcInset(false);
    }
    currentNodeId = chosen.nextNodeId || 'END';
  }

  hideVideoInset();
  if (playState) playState.dialogue = null;
  document.getElementById('mi3-dialogue-overlay').classList.add('hidden');
  document.getElementById('play-dialogue-panel').classList.add('hidden');
  document.getElementById('play-scumm-panel').classList.remove('hidden');
  if (getUiStyle() === 'mi3') {
    document.getElementById('mi3-hud').classList.remove('hidden');
  }
  updatePlaySentence();
}
