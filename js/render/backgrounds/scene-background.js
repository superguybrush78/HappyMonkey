/**
 * HappyMonkey — Aiguillage du rendu de décor selon le style artistique.
 * Fichier : js/render/backgrounds/scene-background.js
 */

function drawSceneBackground(ctx, scene, timeMs, artStyle, flagsMap) {
  const vis = (typeof resolveSceneVisual === 'function')
    ? resolveSceneVisual(scene, flagsMap)
    : { bgPreset: scene?.bgPreset || 'dock', bgDataUrl: scene?.bgDataUrl || null };
  if (vis.bgPreset === 'custom' && vis.bgDataUrl) {
    const img = getCachedImage(vis.bgDataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, GAME_W, GAME_H);
      return;
    }
  }
  const preset = vis.bgPreset || 'dock';
  const style = artStyle || 'mi3_hd';
  if (style === 'mi3_hd') drawMi3HdBackground(ctx, preset, timeMs);
  else if (style === 'thimbleweed_neo') drawThimbleweedBackground(ctx, preset, timeMs);
  else if (style === 'grim_25d' || style === 'webgl_pbr') drawGrim25dBackground(ctx, preset, timeMs);
  else drawBuiltInBackground(ctx, preset, timeMs);
}
