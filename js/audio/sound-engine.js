/**
 * HappyMonkey — Moteur audio avancé (Web Audio) :
 * - Musiques par scène avec crossfade enchaîné (et maintien continu si même piste)
 * - Bruitages d'interaction & bruits de pas selon surface
 * - Lecture des pistes vocales avec ducking musical automatique
 * Fichier : js/audio/sound-engine.js
 */

function resolveSceneFootstepSurface(scene) {
  if (!scene) return 'wood';
  const explicit = scene.footstepSurface;
  if (explicit && explicit !== 'auto') return explicit;
  const bg = scene.bgPreset || 'dock';
  if (bg === 'beach' || bg === 'desert') return 'sand';
  if (bg === 'jungle') return 'grass';
  if (bg === 'cliff' || bg === 'custom') return 'stone';
  return 'wood'; // dock, tavern, ship
}

function resolveSceneMusicSpec(scene) {
  if (!scene) {
    return { key: 'synth:pirate_shanty', mode: 'synth', trackId: 'pirate_shanty', url: '', label: 'Thème Taverne / Caraïbes' };
  }
  const presetMap = {
    dock: 'dock_night',
    tavern: 'pirate_shanty',
    cliff: 'cliff_wind',
    beach: 'island_breeze',
    jungle: 'voodoo_drums',
    desert: 'desert_mystic',
    ship: 'high_seas',
    custom: 'dock_night'
  };
  const chosen = scene.musicTrack || 'auto';
  if (chosen === 'none') {
    return { key: 'none', mode: 'none', trackId: 'none', url: '', label: 'Silence' };
  }
  if (chosen === 'custom' && scene.musicUrl) {
    return {
      key: 'custom:' + scene.musicUrl,
      mode: 'custom',
      trackId: 'custom',
      url: scene.musicUrl,
      label: scene.musicTitle || 'Audio personnalisé'
    };
  }
  const trackId = (chosen === 'auto' || chosen === 'custom')
    ? (presetMap[scene.bgPreset || 'dock'] || 'pirate_shanty')
    : chosen;
  const labels = (typeof MUSIC_TRACKS !== 'undefined') ? MUSIC_TRACKS : {};
  return {
    key: 'synth:' + trackId,
    mode: 'synth',
    trackId,
    url: '',
    label: (labels[trackId] || trackId).replace(/^[^\wÀ-ÿ]+\s*/, '')
  };
}

const SoundEngine = (() => {
  let ctx = null;
  let masterMusicGain = null;
  let sfxEnabled = true;
  let userMusicMuted = false;
  let musicEnabled = true;
  let voiceEnabled = true;

  let activeDeck = null;       // { id, key, mode, trackId, url, label, gainNode, envGain, timer, audio, step, startedAt }
  let fadingDecks = [];        // decks currently fading out
  let envelopeTimer = null;    // drives smooth fades & HTMLAudio volume sync even if AudioContext suspended
  let duckFactor = 1.0;        // 1.0 normal, ~0.28 while voice track is active
  let targetDuckFactor = 1.0;
  const BASE_MUSIC_VOL = 0.72;
  let nextDeckId = 1;

  let lastTransition = null;   // { fromKey, toKey, reused, crossfaded, restarted, crossfadeMs, at }
  let sfxLog = [];             // recent SFX telemetry (last 40)
  let footSide = 1;

  let activeVoice = null;      // { url, speaker, audio, srcNode, startedAt, durationMs, onEnded }
  let noiseBuffer = null;

  const THEMES = {
    pirate_shanty: {
      tempoMs: 215,
      leadWave: 'triangle',
      bassWave: 'square',
      leadVol: 0.042,
      bassVol: 0.022,
      melody: [330, 0, 392, 440, 392, 0, 330, 294, 262, 0, 294, 330, 294, 0, 247, 0, 330, 0, 392, 494, 440, 0, 392, 330, 294, 330, 262, 0, 247, 0, 220, 0],
      bass:   [110, 0, 165, 0, 110, 0, 165, 0, 131, 0, 196, 0, 147, 0, 196, 0, 110, 0, 165, 0, 131, 0, 196, 0, 147, 0, 110, 0, 165, 0, 110, 0]
    },
    dock_night: {
      tempoMs: 280,
      leadWave: 'sine',
      bassWave: 'triangle',
      leadVol: 0.045,
      bassVol: 0.028,
      melody: [220, 0, 262, 330, 0, 294, 247, 0, 196, 0, 247, 294, 0, 262, 220, 0],
      bass:   [110, 0, 0, 110, 98, 0, 0, 98, 87, 0, 0, 87, 98, 0, 110, 0]
    },
    cliff_wind: {
      tempoMs: 320,
      leadWave: 'sine',
      bassWave: 'sine',
      leadVol: 0.038,
      bassVol: 0.032,
      melody: [392, 0, 0, 440, 0, 392, 330, 0, 294, 0, 330, 0, 262, 0, 0, 0],
      bass:   [131, 0, 0, 0, 147, 0, 0, 0, 110, 0, 0, 0, 98, 0, 0, 0]
    },
    voodoo_drums: {
      tempoMs: 195,
      leadWave: 'sawtooth',
      bassWave: 'triangle',
      leadVol: 0.026,
      bassVol: 0.038,
      melody: [247, 0, 294, 0, 311, 294, 0, 247, 220, 0, 247, 0, 294, 0, 185, 0],
      bass:   [92, 92, 0, 92, 110, 0, 92, 0, 92, 92, 0, 123, 110, 0, 92, 0]
    },
    desert_mystic: {
      tempoMs: 300,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.04,
      bassVol: 0.03,
      melody: [294, 0, 311, 370, 0, 349, 311, 0, 294, 0, 247, 277, 294, 0, 0, 0],
      bass:   [147, 0, 0, 147, 139, 0, 0, 139, 117, 0, 0, 117, 147, 0, 0, 0]
    },
    island_breeze: {
      tempoMs: 240,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.04,
      bassVol: 0.025,
      melody: [392, 440, 523, 0, 494, 440, 392, 0, 330, 392, 440, 0, 392, 330, 294, 0],
      bass:   [131, 0, 196, 0, 147, 0, 196, 0, 165, 0, 196, 0, 131, 0, 196, 0]
    },
    high_seas: {
      tempoMs: 200,
      leadWave: 'square',
      bassWave: 'triangle',
      leadVol: 0.03,
      bassVol: 0.032,
      melody: [294, 0, 349, 440, 0, 392, 349, 330, 294, 0, 330, 349, 392, 0, 440, 0],
      bass:   [147, 0, 147, 0, 175, 0, 175, 0, 131, 0, 131, 0, 147, 0, 147, 0]
    }
  };

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        ctx = new AC();
        masterMusicGain = ctx.createGain();
        masterMusicGain.gain.setValueAtTime(BASE_MUSIC_VOL * duckFactor, ctx.currentTime);
        masterMusicGain.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer() {
    const c = ensureCtx();
    if (!c) return null;
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(c.sampleRate * 0.25);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return noiseBuffer;
  }

  function tone(freq, dur, type = 'square', vol = 0.06, delay = 0, destNode = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(Math.max(0.0001, vol), now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(destNode || c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq = 800, filterType = 'bandpass', vol = 0.04, delay = 0) {
    const c = ensureCtx();
    const buf = getNoiseBuffer();
    if (!c || !buf) return;
    const now = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(filterFreq, now);
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function recordSfx(kind, meta) {
    sfxLog.push(Object.assign({ kind, at: Date.now() }, meta || {}));
    if (sfxLog.length > 40) sfxLog.shift();
  }

  function playSfx(kind) {
    if (!sfxEnabled) return;
    recordSfx(kind);
    if (kind === 'click') {
      tone(520, 0.04, 'square', 0.03);
    } else if (kind === 'blip') {
      tone(220 + Math.random() * 140, 0.035, 'triangle', 0.03);
    } else if (kind === 'pickup') {
      tone(392, 0.08, 'square', 0.05, 0);
      tone(523, 0.08, 'square', 0.05, 0.07);
      tone(659, 0.14, 'square', 0.05, 0.14);
    } else if (kind === 'door') {
      tone(140, 0.12, 'sawtooth', 0.04, 0);
      tone(110, 0.16, 'sawtooth', 0.04, 0.1);
    } else if (kind === 'chest_open') {
      tone(185, 0.09, 'sawtooth', 0.035, 0);
      tone(246, 0.12, 'triangle', 0.045, 0.07);
      tone(330, 0.14, 'triangle', 0.04, 0.14);
    } else if (kind === 'unlock') {
      tone(587, 0.07, 'triangle', 0.06, 0);
      tone(880, 0.09, 'triangle', 0.06, 0.08);
      tone(1174, 0.18, 'triangle', 0.05, 0.16);
    } else if (kind === 'magic') {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.12, 'sine', 0.04, i * 0.055));
    } else if (kind === 'sword') {
      noiseBurst(0.14, 2400, 'highpass', 0.055, 0);
      tone(1480, 0.12, 'triangle', 0.03, 0.01);
      tone(1920, 0.14, 'sine', 0.025, 0.03);
    } else if (kind === 'splash') {
      noiseBurst(0.22, 650, 'bandpass', 0.06, 0);
      tone(210, 0.09, 'sine', 0.035, 0.02);
    } else if (kind === 'paper') {
      noiseBurst(0.11, 1800, 'bandpass', 0.04, 0);
      noiseBurst(0.08, 2600, 'bandpass', 0.03, 0.06);
    } else if (kind === 'drink') {
      tone(310, 0.06, 'sine', 0.045, 0);
      tone(420, 0.07, 'sine', 0.045, 0.08);
      tone(520, 0.08, 'sine', 0.04, 0.16);
    } else if (kind === 'error') {
      tone(170, 0.12, 'sawtooth', 0.04, 0);
      tone(130, 0.15, 'sawtooth', 0.04, 0.1);
    } else if (kind === 'coin') {
      tone(987, 0.055, 'triangle', 0.045, 0);
      tone(1318, 0.085, 'triangle', 0.04, 0.045);
    } else if (kind === 'fanfare') {
      const notes = [392, 523, 659, 784, 659, 1046];
      const times = [0, 0.11, 0.22, 0.34, 0.48, 0.58];
      const durs  = [0.1, 0.1, 0.1, 0.12, 0.09, 0.35];
      notes.forEach((n, i) => tone(n, durs[i], 'square', 0.055, times[i]));
    } else if (kind === 'step_wood') {
      tone(115 + (footSide > 0 ? 12 : -8), 0.045, 'triangle', 0.035);
      noiseBurst(0.03, 420, 'lowpass', 0.025);
    } else if (kind === 'step_stone') {
      tone(210 + (footSide > 0 ? 22 : -14), 0.035, 'square', 0.02);
      noiseBurst(0.03, 1250, 'bandpass', 0.03);
    } else if (kind === 'step_sand') {
      noiseBurst(0.065, 950 + (footSide > 0 ? 120 : -80), 'bandpass', 0.028);
    } else if (kind === 'step_grass') {
      noiseBurst(0.055, 1600 + (footSide > 0 ? 180 : -120), 'highpass', 0.024);
    } else if (kind === 'step_metal') {
      tone(440 + (footSide > 0 ? 35 : -25), 0.06, 'triangle', 0.028);
      noiseBurst(0.04, 2200, 'highpass', 0.025);
    }
  }

  function playFootstep(surface, isNpc = false) {
    if (!sfxEnabled || surface === 'none') return;
    const surf = ['wood', 'stone', 'sand', 'grass', 'metal'].includes(surface) ? surface : 'wood';
    footSide = -footSide;
    const kind = `step_${surf}`;
    recordSfx(kind, { surface: surf, isNpc: !!isNpc, foot: footSide > 0 ? 'L' : 'R' });
    const mult = isNpc ? 0.65 : 1.0;
    if (surf === 'wood') {
      tone(118 + footSide * 10, 0.042, 'triangle', 0.032 * mult);
      noiseBurst(0.028, 420, 'lowpass', 0.022 * mult);
    } else if (surf === 'stone') {
      tone(215 + footSide * 18, 0.032, 'square', 0.018 * mult);
      noiseBurst(0.028, 1280, 'bandpass', 0.028 * mult);
    } else if (surf === 'sand') {
      noiseBurst(0.06, 920 + footSide * 110, 'bandpass', 0.026 * mult);
    } else if (surf === 'grass') {
      noiseBurst(0.05, 1650 + footSide * 160, 'highpass', 0.022 * mult);
    } else if (surf === 'metal') {
      tone(445 + footSide * 30, 0.055, 'triangle', 0.025 * mult);
      noiseBurst(0.035, 2200, 'highpass', 0.022 * mult);
    }
  }

  function destroyDeck(deck) {
    if (!deck) return;
    if (deck.timer) { clearInterval(deck.timer); deck.timer = null; }
    if (deck.audio) {
      try { deck.audio.pause(); deck.audio.src = ''; } catch (e) {}
      deck.audio = null;
    }
    if (deck.gainNode) {
      try { deck.gainNode.disconnect(); } catch (e) {}
      deck.gainNode = null;
    }
  }

  function applyDeckGain(deck) {
    if (!deck) return;
    const g = Math.max(0, Math.min(1, deck.envGain));
    const effective = Math.max(0, Math.min(1, g * BASE_MUSIC_VOL * duckFactor));
    if (deck.gainNode && ctx) {
      try {
        deck.gainNode.gain.setTargetAtTime(g, ctx.currentTime, 0.03);
      } catch (e) {}
    }
    if (deck.audio) {
      deck.audio.volume = effective;
    }
  }

  function ensureEnvelopeLoop() {
    if (envelopeTimer) return;
    envelopeTimer = setInterval(() => {
      const now = Date.now();
      let stillActive = false;

      // Smooth ducking interpolation
      if (Math.abs(targetDuckFactor - duckFactor) > 0.01) {
        duckFactor += (targetDuckFactor - duckFactor) * 0.35;
        if (Math.abs(targetDuckFactor - duckFactor) < 0.015) duckFactor = targetDuckFactor;
        stillActive = true;
      }
      if (masterMusicGain && ctx) {
        try {
          masterMusicGain.gain.setTargetAtTime(BASE_MUSIC_VOL * duckFactor, ctx.currentTime, 0.04);
        } catch (e) {}
      }

      const updateDeckFade = (deck) => {
        if (!deck) return false;
        if (deck.fadeDuration > 0 && deck.fadeEndAt > deck.fadeStartAt) {
          const t = Math.min(1, Math.max(0, (now - deck.fadeStartAt) / deck.fadeDuration));
          deck.envGain = deck.fadeFrom + (deck.fadeTo - deck.fadeFrom) * t;
          applyDeckGain(deck);
          if (t < 1) return true;
          deck.fadeDuration = 0;
          return false;
        }
        applyDeckGain(deck);
        return false;
      };

      if (activeDeck && updateDeckFade(activeDeck)) stillActive = true;

      for (let i = fadingDecks.length - 1; i >= 0; i--) {
        const fd = fadingDecks[i];
        const running = updateDeckFade(fd);
        if (!running && fd.envGain <= 0.01) {
          destroyDeck(fd);
          fadingDecks.splice(i, 1);
        } else {
          stillActive = true;
        }
      }

      if (!stillActive && fadingDecks.length === 0 && Math.abs(targetDuckFactor - duckFactor) <= 0.01) {
        clearInterval(envelopeTimer);
        envelopeTimer = null;
      }
    }, 35);
  }

  function createDeck(spec, initialGain) {
    const c = ensureCtx();
    let gainNode = null;
    if (c && masterMusicGain) {
      gainNode = c.createGain();
      gainNode.gain.setValueAtTime(Math.max(0.0001, initialGain), c.currentTime);
      gainNode.connect(masterMusicGain);
    }
    const deck = {
      id: nextDeckId++,
      key: spec.key,
      mode: spec.mode,
      trackId: spec.trackId,
      url: spec.url || '',
      label: spec.label || spec.trackId,
      gainNode,
      envGain: initialGain,
      fadeFrom: initialGain,
      fadeTo: initialGain,
      fadeStartAt: Date.now(),
      fadeEndAt: Date.now(),
      fadeDuration: 0,
      step: 0,
      timer: null,
      audio: null,
      startedAt: Date.now()
    };

    if (spec.mode === 'custom' && spec.url) {
      try {
        const audio = new Audio(spec.url);
        audio.loop = true;
        audio.volume = Math.max(0, Math.min(1, initialGain * BASE_MUSIC_VOL * duckFactor));
        deck.audio = audio;
        audio.play().catch(() => {});
      } catch (e) {}
    } else if (spec.mode === 'synth') {
      const th = THEMES[spec.trackId] || THEMES.pirate_shanty;
      deck.timer = setInterval(() => {
        if (!musicEnabled || (!activeDeck || (activeDeck.id !== deck.id && !fadingDecks.includes(deck)))) return;
        const m = th.melody[deck.step % th.melody.length];
        const b = th.bass[deck.step % th.bass.length];
        const dest = deck.gainNode || masterMusicGain;
        if (m) tone(m, (th.tempoMs * 0.72) / 1000, th.leadWave, th.leadVol, 0, dest);
        if (b) tone(b, (th.tempoMs * 0.85) / 1000, th.bassWave, th.bassVol, 0, dest);
        deck.step++;
      }, th.tempoMs);
    }
    return deck;
  }

  function fadeDeckTo(deck, targetGain, durationMs) {
    if (!deck) return;
    const dur = Math.max(0, parseInt(durationMs, 10) || 0);
    if (dur <= 0) {
      deck.envGain = targetGain;
      deck.fadeDuration = 0;
      applyDeckGain(deck);
      return;
    }
    deck.fadeFrom = deck.envGain;
    deck.fadeTo = targetGain;
    deck.fadeStartAt = Date.now();
    deck.fadeEndAt = deck.fadeStartAt + dur;
    deck.fadeDuration = dur;
    ensureEnvelopeLoop();
  }

  function transitionSceneMusic(scene, opts = {}) {
    const spec = resolveSceneMusicSpec(scene);
    const crossfadeMs = opts.crossfadeMs != null ? Math.max(0, parseInt(opts.crossfadeMs, 10) || 0) : 700;
    if (opts.forceEnable) {
      userMusicMuted = false;
      musicEnabled = true;
    }

    if (!musicEnabled || userMusicMuted) {
      lastTransition = {
        fromKey: activeDeck?.key || null,
        toKey: spec.key,
        deckId: activeDeck?.id || null,
        reused: false,
        crossfaded: false,
        restarted: false,
        played: false,
        at: Date.now()
      };
      return lastTransition;
    }

    if (spec.mode === 'none') {
      const prev = activeDeck;
      if (prev) {
        activeDeck = null;
        fadingDecks.push(prev);
        fadeDeckTo(prev, 0, crossfadeMs);
      }
      lastTransition = {
        fromKey: prev?.key || null,
        toKey: 'none',
        deckId: null,
        reused: false,
        crossfaded: !!prev,
        restarted: false,
        played: false,
        at: Date.now()
      };
      return lastTransition;
    }

    // Same track across two scenes -> do NOT restart, keep playing seamlessly!
    if (activeDeck && activeDeck.key === spec.key && !opts.forceRestart) {
      lastTransition = {
        fromKey: activeDeck.key,
        toKey: spec.key,
        deckId: activeDeck.id,
        reused: true,
        crossfaded: false,
        restarted: false,
        played: true,
        at: Date.now()
      };
      return lastTransition;
    }

    const prev = activeDeck;
    if (prev) {
      fadingDecks.push(prev);
      fadeDeckTo(prev, 0, crossfadeMs);
    }

    const initGain = prev ? 0.001 : (crossfadeMs > 0 ? 0.05 : 1);
    const next = createDeck(spec, initGain);
    activeDeck = next;
    fadeDeckTo(next, 1.0, prev ? crossfadeMs : Math.min(300, crossfadeMs));

    lastTransition = {
      fromKey: prev?.key || null,
      toKey: spec.key,
      deckId: next.id,
      reused: false,
      crossfaded: !!prev,
      restarted: false,
      played: true,
      crossfadeMs,
      at: Date.now()
    };
    return lastTransition;
  }

  function startMusic(sceneOrOpts) {
    userMusicMuted = false;
    musicEnabled = true;
    const sc = (sceneOrOpts && sceneOrOpts.id) ? sceneOrOpts : (typeof getActiveScene === 'function' ? getActiveScene() : null);
    transitionSceneMusic(sc, { crossfadeMs: 250, forceEnable: true });
    return true;
  }

  function startPlaytestMusic(scene) {
    if (userMusicMuted) {
      musicEnabled = false;
      return transitionSceneMusic(scene, { crossfadeMs: 0 });
    }
    musicEnabled = true;
    return transitionSceneMusic(scene, { crossfadeMs: 250 });
  }

  function stopMusic(preserveUserMute = true) {
    musicEnabled = false;
    if (!preserveUserMute) userMusicMuted = true;
    if (activeDeck) {
      destroyDeck(activeDeck);
      activeDeck = null;
    }
    fadingDecks.forEach(destroyDeck);
    fadingDecks = [];
    if (envelopeTimer) {
      clearInterval(envelopeTimer);
      envelopeTimer = null;
    }
  }

  function setDucking(on) {
    targetDuckFactor = on ? 0.28 : 1.0;
    ensureEnvelopeLoop();
  }

  function stopVoiceTrack() {
    const v = activeVoice;
    if (v) {
      if (v.audio) {
        try { v.audio.pause(); v.audio.onended = null; v.audio.onerror = null; } catch (e) {}
      }
      if (v.srcNode) {
        try { v.srcNode.onended = null; v.srcNode.stop(); } catch (e) {}
      }
      activeVoice = null;
    }
    setDucking(false);
  }

  function playVoiceTrack(voiceUrl, meta = {}) {
    stopVoiceTrack();
    if (!voiceEnabled || !voiceUrl) return null;
    const rec = {
      url: voiceUrl,
      speaker: meta.speaker || '',
      audio: null,
      srcNode: null,
      startedAt: Date.now(),
      durationMs: 0,
      onEnded: meta.onEnded || null
    };
    activeVoice = rec;
    setDucking(true);

    const finish = () => {
      if (activeVoice !== rec) return;
      activeVoice = null;
      setDucking(false);
      if (typeof rec.onEnded === 'function') rec.onEnded();
    };

    try {
      const audio = new Audio(voiceUrl);
      rec.audio = audio;
      audio.onloadedmetadata = () => {
        if (isFinite(audio.duration) && audio.duration > 0) {
          rec.durationMs = Math.round(audio.duration * 1000);
          if (typeof meta.onDuration === 'function') meta.onDuration(rec.durationMs);
        }
      };
      audio.onended = finish;
      audio.onerror = finish;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
      finish();
    }
    return rec;
  }

  return {
    playSfx,
    playFootstep,
    resolveSceneMusicSpec,
    resolveSceneFootstepSurface,
    transitionSceneMusic,
    startMusic,
    startPlaytestMusic,
    stopMusic,
    isSfxOn: () => sfxEnabled,
    setSfx: (v) => { sfxEnabled = !!v; },
    isMusicOn: () => !userMusicMuted && musicEnabled,
    setMusicOn: (v, sc) => {
      if (v) return startMusic(sc);
      stopMusic(false);
      return false;
    },
    toggleMusic: (sc) => {
      if (!userMusicMuted && musicEnabled) {
        stopMusic(false);
        return false;
      }
      return startMusic(sc);
    },
    isVoiceOn: () => voiceEnabled,
    setVoice: (v) => { voiceEnabled = !!v; if (!voiceEnabled) stopVoiceTrack(); },
    toggleVoice: () => { voiceEnabled = !voiceEnabled; if (!voiceEnabled) stopVoiceTrack(); return voiceEnabled; },
    playVoiceTrack,
    stopVoiceTrack,
    getMusicState: () => ({
      enabled: musicEnabled,
      userMuted: userMusicMuted,
      key: activeDeck?.key || null,
      trackId: activeDeck?.trackId || null,
      mode: activeDeck?.mode || null,
      label: activeDeck?.label || 'Aucune',
      deckId: activeDeck?.id || null,
      startedAt: activeDeck?.startedAt || null,
      fadingCount: fadingDecks.length,
      ducking: targetDuckFactor < 0.99,
      duckFactor,
      targetDuckFactor,
      effectiveMusicGain: Number((BASE_MUSIC_VOL * duckFactor * (activeDeck ? activeDeck.envGain : 0)).toFixed(3)),
      normalMusicGain: Number((BASE_MUSIC_VOL * (activeDeck ? activeDeck.envGain : 1)).toFixed(3))
    }),
    getLastMusicTransition: () => lastTransition,
    getRecentSfxLog: () => sfxLog.slice(),
    clearSfxLog: () => { sfxLog = []; },
    getVoiceState: () => ({
      enabled: voiceEnabled,
      active: !!activeVoice,
      url: activeVoice?.url || '',
      speaker: activeVoice?.speaker || '',
      ducking: targetDuckFactor < 0.99
    }),
    getVoiceAmplitude: () => {
      if (!activeVoice) return 0;
      if (activeVoice.analyser && activeVoice.bins) {
        activeVoice.analyser.getByteTimeDomainData(activeVoice.bins);
        let sum = 0;
        for (let i = 0; i < activeVoice.bins.length; i++) {
          sum += Math.abs(activeVoice.bins[i] - 128);
        }
        return Math.min(1, (sum / activeVoice.bins.length) / 32);
      }
      return 0.45 + 0.35 * Math.abs(Math.sin(Date.now() * 0.022));
    }
  };
})();
