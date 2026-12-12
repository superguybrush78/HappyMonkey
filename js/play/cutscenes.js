/**
 * HappyMonkey — Cut-scenes vidéo plein écran et encart vidéo (PiP).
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

function skipActiveCutscene() {
  const ov = document.getElementById('play-cutscene-overlay');
  const vid = document.getElementById('play-cutscene-video');
  if (activeCutsceneTimer) { clearTimeout(activeCutsceneTimer); activeCutsceneTimer = null; }
  if (vid) { try { vid.pause(); vid.onended = null; vid.onerror = null; } catch (e) {} }
  if (ov) ov.classList.add('hidden');
  if (playState) playState.cutsceneActive = false;
  const res = activeCutsceneResolve;
  activeCutsceneResolve = null;
  if (res) res();
}

function playCutscene({ url, title, text, prompt, stillUrl }) {
  return new Promise(resolve => {
    skipActiveCutscene();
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
