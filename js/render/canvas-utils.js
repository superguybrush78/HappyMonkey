/**
 * HappyMonkey — Utilitaires canvas : cache d’images, rectangle pixel, résolution.
 * Fichier : js/render/canvas-utils.js
 */

const imgCache = new Map();
function getCachedImage(dataUrl) {
  if (!dataUrl) return null;
  if (imgCache.has(dataUrl)) return imgCache.get(dataUrl);
  const img = new Image();
  img.src = dataUrl;
  imgCache.set(dataUrl, img);
  return img;
}

function drawPixelRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}


function syncCanvasResolution(canvas, logicalW, logicalH, artStyle) {
  const isPixel = artStyle === 'retro_pixel';
  const mult = isPixel ? 1 : 3;
  const tw = logicalW * mult;
  const th = logicalH * mult;
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
  if (canvas.classList) {
    canvas.classList.toggle('pixelated', isPixel);
  }
  return mult;
}
