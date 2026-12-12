/**
 * HappyMonkey — Aiguillage du rendu de décor selon le style artistique.
 * Fichier : js/render/backgrounds/scene-background.js
 */

function drawSceneBackground(ctx, scene, timeMs, artStyle) {
  if (scene.bgPreset === 'custom' && scene.bgDataUrl) {
    const img = getCachedImage(scene.bgDataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, GAME_W, GAME_H);
      return;
    }
  }
  const style = artStyle || 'mi3_hd';
  if (style === 'mi3_hd') drawMi3HdBackground(ctx, scene.bgPreset || 'dock', timeMs);
  else if (style === 'thimbleweed_neo') drawThimbleweedBackground(ctx, scene.bgPreset || 'dock', timeMs);
  else if (style === 'grim_25d' || style === 'webgl_pbr') drawGrim25dBackground(ctx, scene.bgPreset || 'dock', timeMs);
  else drawBuiltInBackground(ctx, scene.bgPreset || 'dock', timeMs);
}
