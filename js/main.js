/**
 * HappyMonkey — Initialisation et synchronisation du thème.
 * Fichier : js/main.js
 */

window.addEventListener('themechange', () => {
  if (appMode === 'editor') renderEditorCanvas();
});

window.addEventListener('DOMContentLoaded', () => {
  try {
    if (localStorage.getItem('happymonkey_theme') === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
  syncArtStyleSelectors();
  initEditorCanvasEvents();
  initPlayCanvasEvents();
  setCanvasTool('select');
  setAppMode('editor');
  // Animate editor canvas backgrounds & character generator (smooth 3D spin!)
  let tick = 0;
  setInterval(() => {
    tick++;
    if (appMode === 'editor' && editorTab === 'scenes' && !dragState && tick % 3 === 0) {
      renderEditorCanvas();
    } else if (appMode === 'editor' && editorTab === 'characters') {
      if ((charGen.anim === 'walk' || String(charGen.anim || '').startsWith('walk_')) && tick % 3 === 0) {
        charGen.walkFrame = (charGen.walkFrame + 1) % 4;
      }
      if (charGen.spin3d || tick % 3 === 0) renderCharGenPreview();
    }
  }, 65);
});
