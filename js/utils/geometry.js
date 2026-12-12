/**
 * HappyMonkey — Géométrie : point dans polygone, walkbox, échelle en profondeur.
 * Fichier : js/utils/geometry.js
 */

function pointInPoly(x, y, poly) {
  if (!poly || poly.length < 3) return true;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.0001) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function nearestPointOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { x: ax, y: ay };
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + t * dx, y: ay + t * dy };
}

function clampToWalkbox(x, y, poly) {
  if (!poly || poly.length < 3) {
    return { x: Math.max(12, Math.min(GAME_W - 12, x)), y: Math.max(70, Math.min(GAME_H - 6, y)) };
  }
  if (pointInPoly(x, y, poly)) return { x, y };
  let best = { x: poly[0].x, y: poly[0].y };
  let bestDist = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const p = nearestPointOnSegment(x, y, a.x, a.y, b.x, b.y);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function calcScaleForY(y, scene) {
  const poly = scene.walkbox || [];
  let minY = 92, maxY = 144;
  if (poly.length >= 3) {
    minY = Math.min(...poly.map(p => p.y));
    maxY = Math.max(...poly.map(p => p.y));
  }
  const span = Math.max(1, maxY - minY);
  const t = Math.max(0, Math.min(1, (y - minY) / span));
  const sMin = scene.walkScale?.min ?? 0.65;
  const sMax = scene.walkScale?.max ?? 1.15;
  return sMin + (sMax - sMin) * t;
}
