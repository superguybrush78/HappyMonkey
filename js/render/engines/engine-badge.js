/**
 * HappyMonkey — Badge d’affichage du moteur actif.
 * Fichier : js/render/engines/engine-badge.js
 */

function drawEngineBadge(ctx, artStyle, webglActive, isOverlay, canvasW = GAME_W) {
  ctx.save();
  let label = 'GRIM 2.5D (2D)';
  let dot = '#f59e0b';
  let bg = 'rgba(12, 10, 18, 0.72)';
  let border = 'rgba(245, 158, 11, 0.55)';
  let txtCol = '#fde68a';
  if (artStyle === 'webgl_pbr') {
    if (webglActive) {
      label = isOverlay ? 'WEBGL 3D PBR • OVERLAY' : 'WEBGL 3D PBR • GPU';
      dot = '#38bdf8';
      bg = 'rgba(6, 18, 32, 0.76)';
      border = 'rgba(56, 189, 248, 0.65)';
      txtCol = '#e0f2fe';
    } else {
      label = isOverlay ? '3D PBR • CPU OVERLAY' : '3D PBR • CPU 3D (WebGL off)';
      dot = '#22d3ee';
      bg = 'rgba(8, 22, 34, 0.82)';
      border = 'rgba(34, 211, 238, 0.65)';
      txtCol = '#cffafe';
    }
  } else if (artStyle === 'mi3_hd') {
    label = 'PEINT HD • MI3';
    dot = '#a78bfa';
    border = 'rgba(167, 139, 250, 0.55)';
    txtCol = '#ede9fe';
  } else if (artStyle === 'thimbleweed_neo') {
    label = 'THIMBLEWEED NEO-PIXEL';
    dot = '#f472b6';
    bg = 'rgba(8, 14, 24, 0.82)';
    border = 'rgba(56, 232, 255, 0.65)';
    txtCol = '#a5f3fc';
  } else if (artStyle === 'retro_pixel') {
    label = 'VGA 320×148';
    dot = '#34d399';
    border = 'rgba(52, 211, 153, 0.55)';
    txtCol = '#d1fae5';
  }
  ctx.font = 'bold 5.2px "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(label).width;
  const bw = tw + 11;
  const bh = 9.5;
  const x = canvasW - bw - 4;
  const y = 4;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 0.6;
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 2.5);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeRect(x, y, bw, bh);
  }
  ctx.fillStyle = dot;
  ctx.beginPath();
  ctx.arc(x + 4.2, y + bh / 2, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = txtCol;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 7.5, y + bh / 2 + 0.3);
  ctx.restore();
}
