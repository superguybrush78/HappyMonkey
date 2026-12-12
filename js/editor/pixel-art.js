/**
 * HappyMonkey — Onglet Atelier Pixel Art.
 * Fichier : js/editor/pixel-art.js
 */

let paState = {
  mode: 'icon', // 'icon' (16x16), 'sprite' (24x32), 'bg' (160x74)
  w: 16, h: 16, zoom: 18,
  tool: 'pen',
  color: '#f5c542',
  drawing: false,
  buffer: null, // offscreen canvas
  undoStack: []
};

function initPixelArtTab() {
  const pal = document.getElementById('pa-palette');
  if (!pal.hasChildNodes()) {
    pal.innerHTML = MI_PALETTE.map(c => `
      <button type="button" onclick="setPaColor('${c}')" class="w-full aspect-square rounded border border-[var(--border)] hover:scale-110 transition-transform" style="background:${c}" title="${c}"></button>
    `).join('');
    initPixelArtCanvasEvents();
  }
  if (!paState.buffer) switchPixelArtMode(paState.mode);
  setPaTool(paState.tool);
  renderPaTargetControls();
}

function switchPixelArtMode(mode) {
  paState.mode = mode;
  if (mode === 'icon') { paState.w = 16; paState.h = 16; paState.zoom = 18; }
  else if (mode === 'sprite') { paState.w = 24; paState.h = 32; paState.zoom = 11; }
  else { paState.w = 160; paState.h = 74; paState.zoom = 3; }

  const buf = document.createElement('canvas');
  buf.width = paState.w;
  buf.height = paState.h;
  const bctx = buf.getContext('2d');
  if (mode === 'bg') {
    bctx.fillStyle = '#121029';
    bctx.fillRect(0, 0, paState.w, paState.h);
  }
  paState.buffer = buf;
  paState.undoStack = [];
  renderPixelArtCanvas();
  renderPaTargetControls();
}

function setPaTool(tool) {
  paState.tool = tool;
  document.querySelectorAll('.pa-tool-btn').forEach(btn => {
    const active = btn.dataset.patool === tool;
    btn.className = active
      ? 'pa-tool-btn px-2 py-1 rounded text-xs font-semibold border bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
      : 'pa-tool-btn px-2 py-1 rounded text-xs border bg-[var(--background)] border-[var(--border)]';
  });
}

function setPaColor(hex) {
  paState.color = hex;
  document.getElementById('pa-custom-color').value = hex;
  document.getElementById('pa-color-hex').textContent = hex;
}

function pushPaUndo() {
  if (!paState.buffer) return;
  paState.undoStack.push(paState.buffer.toDataURL());
  if (paState.undoStack.length > 25) paState.undoStack.shift();
}

function paUndo() {
  const prev = paState.undoStack.pop();
  if (!prev) return;
  const img = new Image();
  img.onload = () => {
    const bctx = paState.buffer.getContext('2d');
    bctx.clearRect(0, 0, paState.w, paState.h);
    bctx.drawImage(img, 0, 0);
    renderPixelArtCanvas();
  };
  img.src = prev;
}

function paClear() {
  pushPaUndo();
  const bctx = paState.buffer.getContext('2d');
  bctx.clearRect(0, 0, paState.w, paState.h);
  renderPixelArtCanvas();
}

function renderPixelArtCanvas() {
  const canvas = document.getElementById('pixelart-canvas');
  if (!canvas || !paState.buffer) return;
  canvas.width = paState.w * paState.zoom;
  canvas.height = paState.h * paState.zoom;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  // Checkerboard background for transparency
  for (let y = 0; y < paState.h; y++) {
    for (let x = 0; x < paState.w; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#1c1b29' : '#262436';
      ctx.fillRect(x * paState.zoom, y * paState.zoom, paState.zoom, paState.zoom);
    }
  }
  ctx.drawImage(paState.buffer, 0, 0, canvas.width, canvas.height);

  if (document.getElementById('pa-grid')?.checked && paState.zoom >= 6) {
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= paState.w; x++) {
      ctx.beginPath(); ctx.moveTo(x * paState.zoom, 0); ctx.lineTo(x * paState.zoom, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= paState.h; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * paState.zoom); ctx.lineTo(canvas.width, y * paState.zoom); ctx.stroke();
    }
  }
}

function paFloodFill(sx, sy, fillHex) {
  const bctx = paState.buffer.getContext('2d');
  const imgData = bctx.getImageData(0, 0, paState.w, paState.h);
  const d = imgData.data;
  const idx = (x, y) => (y * paState.w + x) * 4;
  const start = idx(sx, sy);
  const tr = d[start], tg = d[start + 1], tb = d[start + 2], ta = d[start + 3];
  const fr = parseInt(fillHex.slice(1, 3), 16);
  const fg = parseInt(fillHex.slice(3, 5), 16);
  const fb = parseInt(fillHex.slice(5, 7), 16);
  if (tr === fr && tg === fg && tb === fb && ta === 255) return;
  const stack = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= paState.w || y >= paState.h) continue;
    const i = idx(x, y);
    if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;
    d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  bctx.putImageData(imgData, 0, 0);
}

function paPlot(evt) {
  const canvas = document.getElementById('pixelart-canvas');
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((evt.clientX - rect.left) * (paState.w / rect.width));
  const y = Math.floor((evt.clientY - rect.top) * (paState.h / rect.height));
  if (x < 0 || y < 0 || x >= paState.w || y >= paState.h) return;
  const bctx = paState.buffer.getContext('2d');
  const size = parseInt(document.getElementById('pa-brush')?.value || '1', 10);

  if (paState.tool === 'pick') {
    const px = bctx.getImageData(x, y, 1, 1).data;
    if (px[3] > 0) {
      const hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('');
      setPaColor(hex);
      setPaTool('pen');
    }
    return;
  }
  if (paState.tool === 'fill') {
    paFloodFill(x, y, paState.color);
    renderPixelArtCanvas();
    return;
  }
  if (paState.tool === 'eraser') {
    bctx.clearRect(x, y, size, size);
  } else {
    bctx.fillStyle = paState.color;
    bctx.fillRect(x, y, size, size);
  }
  renderPixelArtCanvas();
}

function initPixelArtCanvasEvents() {
  const canvas = document.getElementById('pixelart-canvas');
  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    pushPaUndo();
    paState.drawing = true;
    paPlot(e);
  });
  canvas.addEventListener('mousemove', e => {
    if (!paState.drawing || paState.tool === 'fill' || paState.tool === 'pick') return;
    paPlot(e);
  });
  window.addEventListener('mouseup', () => { paState.drawing = false; });
}

function renderPaTargetControls() {
  const el = document.getElementById('pa-target-controls');
  if (paState.mode === 'bg') {
    const opts = project.scenes.map(s => `<option value="${s.id}" ${s.id === activeSceneId ? 'selected' : ''}>${escHtml(s.name)}</option>`).join('');
    el.innerHTML = `<label class="flex flex-col gap-1"><span class="text-[var(--muted-foreground)]">Scène cible</span><select id="pa-target-id" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]">${opts}</select></label>`;
  } else if (paState.mode === 'icon') {
    const opts = project.items.map(it => `<option value="${it.id}">${escHtml(it.name)}</option>`).join('');
    el.innerHTML = `<label class="flex flex-col gap-1"><span class="text-[var(--muted-foreground)]">Objet d'inventaire cible</span><select id="pa-target-id" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]">${opts}</select></label>`;
  } else {
    const sc = getActiveScene();
    const opts = (sc?.hotspots || []).map(h => `<option value="${h.id}">${escHtml(h.name)}</option>`).join('');
    el.innerHTML = `<label class="flex flex-col gap-1"><span class="text-[var(--muted-foreground)]">Hotspot / PNJ (scène active)</span><select id="pa-target-id" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]">${opts}</select></label>`;
  }
}

function applyPixelArtToTarget() {
  if (!paState.buffer) return;
  const dataUrl = paState.buffer.toDataURL();
  const targetId = document.getElementById('pa-target-id')?.value;
  if (paState.mode === 'bg') {
    const sc = project.scenes.find(s => s.id === targetId);
    if (sc) { sc.bgPreset = 'custom'; sc.bgDataUrl = dataUrl; saveProject(); showToast(`Décor appliqué à « ${sc.name} »`); }
  } else if (paState.mode === 'icon') {
    const it = project.items.find(i => i.id === targetId);
    if (it) { it.customIcon = dataUrl; saveProject(); showToast(`Icône appliquée à « ${it.name} »`); }
  } else {
    const sc = getActiveScene();
    const hs = sc?.hotspots.find(h => h.id === targetId);
    if (hs) { hs.spriteDataUrl = dataUrl; saveProject(); showToast(`Sprite appliqué à « ${hs.name} »`); }
  }
}

function downloadPixelArtPng() {
  if (!paState.buffer) return;
  const a = document.createElement('a');
  a.href = paState.buffer.toDataURL('image/png');
  a.download = `pixelart_${paState.mode}.png`;
  a.click();
}
