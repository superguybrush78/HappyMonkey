/**
 * HappyMonkey — Moteur audio rétro (Web Audio) : SFX et musique synthétisés.
 * Fichier : js/audio/sound-engine.js
 */

const SoundEngine = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let musicEnabled = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.06, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function playSfx(kind) {
    if (!sfxEnabled) return;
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
    } else if (kind === 'unlock') {
      tone(587, 0.07, 'triangle', 0.06, 0);
      tone(880, 0.09, 'triangle', 0.06, 0.08);
      tone(1174, 0.18, 'triangle', 0.05, 0.16);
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
    }
  }

  // Caribbean pirate reggae-shanty chiptune loop
  const MELODY = [
    330, 0, 392, 440, 392, 0, 330, 294,
    262, 0, 294, 330, 294, 0, 247, 0,
    330, 0, 392, 494, 440, 0, 392, 330,
    294, 330, 262, 0, 247, 0, 220, 0
  ];
  const BASS = [
    110, 0, 165, 0, 110, 0, 165, 0,
    131, 0, 196, 0, 147, 0, 196, 0,
    110, 0, 165, 0, 131, 0, 196, 0,
    147, 0, 110, 0, 165, 0, 110, 0
  ];

  function startMusic() {
    stopMusic();
    musicEnabled = true;
    musicTimer = setInterval(() => {
      if (!musicEnabled) return;
      const m = MELODY[musicStep % MELODY.length];
      const b = BASS[musicStep % BASS.length];
      if (m) tone(m, 0.16, 'triangle', 0.035);
      if (b) tone(b, 0.19, 'square', 0.02);
      musicStep++;
    }, 220);
  }

  function stopMusic() {
    musicEnabled = false;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    playSfx,
    isSfxOn: () => sfxEnabled,
    setSfx: (v) => { sfxEnabled = !!v; },
    isMusicOn: () => musicEnabled,
    toggleMusic: () => { if (musicEnabled) stopMusic(); else startMusic(); return musicEnabled; },
    stopMusic
  };
})();
