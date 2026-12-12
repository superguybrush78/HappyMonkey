/**
 * HappyMonkey — Icônes d’objets d’inventaire (data URL).
 * Fichier : js/render/characters/item-icons.js
 */

function renderItemIconDataUrl(iconId, customDataUrl) {
  if (customDataUrl) return customDataUrl;
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 16, 16);
  if (iconId === 'key') {
    ctx.fillStyle = '#c98a3b';
    ctx.fillRect(2, 5, 5, 6);
    ctx.clearRect(3, 6, 3, 4);
    ctx.fillRect(7, 7, 7, 2);
    ctx.fillRect(10, 9, 2, 3);
    ctx.fillRect(13, 9, 2, 2);
    ctx.fillStyle = '#f7d58b';
    ctx.fillRect(3, 5, 3, 1);
  } else if (iconId === 'grog') {
    ctx.fillStyle = '#8b95a8';
    ctx.fillRect(4, 5, 8, 9);
    ctx.fillRect(12, 7, 2, 5);
    ctx.fillStyle = '#a9f06c';
    ctx.fillRect(4, 2, 8, 4);
    ctx.fillStyle = '#e8f7b2';
    ctx.fillRect(5, 3, 3, 2);
  } else if (iconId === 'map') {
    ctx.fillStyle = '#e8d29c';
    ctx.fillRect(2, 3, 12, 10);
    ctx.fillStyle = '#b89858';
    ctx.fillRect(2, 3, 12, 1);
    ctx.fillRect(2, 12, 12, 1);
    ctx.fillStyle = '#a82838';
    ctx.fillRect(9, 6, 3, 3);
    ctx.fillStyle = '#5c462b';
    ctx.fillRect(4, 7, 4, 1);
    ctx.fillRect(6, 9, 2, 1);
  } else if (iconId === 'shovel') {
    ctx.fillStyle = '#9e6234';
    ctx.fillRect(7, 2, 2, 8);
    ctx.fillRect(5, 2, 6, 1);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(5, 10, 6, 4);
    ctx.fillRect(6, 14, 4, 1);
  } else if (iconId === 'chicken') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4, 6, 8, 6);
    ctx.fillRect(9, 3, 4, 4);
    ctx.fillStyle = '#f0544f';
    ctx.fillRect(12, 4, 2, 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(6, 7, 4, 4); // pulley in the middle!
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(7, 8, 2, 2);
  } else if (iconId === 'coin') {
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#fff0a6';
    ctx.fillRect(5, 5, 3, 3);
  } else if (iconId === 'sword') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(10, 2, 2, 8);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(7, 10, 8, 2);
    ctx.fillStyle = '#754626';
    ctx.fillRect(10, 12, 2, 3);
  } else if (iconId === 'gem') {
    ctx.fillStyle = '#e63946';
    ctx.fillRect(5, 3, 6, 10);
    ctx.fillRect(3, 5, 10, 6);
    ctx.fillStyle = '#ffb4a2';
    ctx.fillRect(5, 5, 3, 2);
  } else if (iconId === 'rope') {
    ctx.fillStyle = '#c9975b';
    ctx.fillRect(3, 4, 10, 8);
    ctx.clearRect(5, 6, 6, 4);
    ctx.fillStyle = '#8f6234';
    ctx.fillRect(4, 5, 8, 1);
  } else if (iconId === 'lantern') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(5, 3, 6, 2);
    ctx.fillRect(5, 12, 6, 2);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(5, 5, 6, 7);
  } else if (iconId === 'bottle') {
    ctx.fillStyle = '#2e8756';
    ctx.fillRect(6, 2, 4, 3);
    ctx.fillRect(4, 5, 8, 9);
    ctx.fillStyle = '#e8d29c';
    ctx.fillRect(6, 7, 4, 4);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(3, 2, 10, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(5, 4, 6, 2);
  }
  return c.toDataURL();
}
