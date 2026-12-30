/**
 * HappyMonkey — Moteur de cycles de sprites animés (4 directions, attente, parole, action, impatience).
 * Fichier : js/render/characters/sprite-animator.js
 */

const SPRITE_CYCLE_DEFS = [
  { id: 'idle',       icon: '🧍', label: 'Attente (Idle)',        short: 'Attente',  defaultFps: 4,  loop: true  },
  { id: 'walk_down',  icon: '↓',  label: 'Marche Bas (Face)',     short: 'Bas',      defaultFps: 8,  loop: true  },
  { id: 'walk_left',  icon: '←',  label: 'Marche Gauche',         short: 'Gauche',   defaultFps: 8,  loop: true  },
  { id: 'walk_right', icon: '→',  label: 'Marche Droite',         short: 'Droite',   defaultFps: 8,  loop: true  },
  { id: 'walk_up',    icon: '↑',  label: 'Marche Haut (Dos)',     short: 'Haut',     defaultFps: 8,  loop: true  },
  { id: 'talk',       icon: '💬', label: 'Parole (Talk)',         short: 'Parole',   defaultFps: 7,  loop: true  },
  { id: 'action',     icon: '✋', label: 'Action (Utiliser/Ouvrir)', short: 'Action', defaultFps: 9,  loop: false },
  { id: 'pickup_low', icon: '👇', label: 'Ramasser au sol',       short: 'Ramasser', defaultFps: 8,  loop: false },
  { id: 'look',       icon: '👁', label: 'Observer / Réfléchir',  short: 'Observer', defaultFps: 5,  loop: true  },
  { id: 'react',      icon: '😲', label: 'Réaction / Émotion',    short: 'Réaction', defaultFps: 7,  loop: false },
  { id: 'boredom',    icon: '😴', label: 'Impatience / Ennui (long idle)', short: 'Impatience', defaultFps: 3, loop: true }
];

function createDefaultSpriteAnim() {
  const cycles = {};
  SPRITE_CYCLE_DEFS.forEach(d => {
    cycles[d.id] = { fps: d.defaultFps, loop: d.loop, flipX: false, frames: [] };
  });
  return {
    enabled: false,
    fps: 8,
    pixelated: true,
    scale: 1.0,
    anchorY: 1.0,
    customCycles: [],
    cycles
  };
}

function getAllSpriteCycleDefs(spriteAnim) {
  const custom = Array.isArray(spriteAnim?.customCycles) ? spriteAnim.customCycles : [];
  return SPRITE_CYCLE_DEFS.concat(custom);
}

function ensureSpriteAnim(obj) {
  if (!obj) return createDefaultSpriteAnim();
  if (!obj.spriteAnim || typeof obj.spriteAnim !== 'object') {
    obj.spriteAnim = createDefaultSpriteAnim();
  }
  const sa = obj.spriteAnim;
  if (typeof sa.enabled !== 'boolean') sa.enabled = false;
  if (typeof sa.fps !== 'number' || Number.isNaN(sa.fps)) sa.fps = 8;
  if (typeof sa.pixelated !== 'boolean') sa.pixelated = true;
  if (typeof sa.scale !== 'number' || Number.isNaN(sa.scale)) sa.scale = 1.0;
  if (typeof sa.anchorY !== 'number' || Number.isNaN(sa.anchorY)) sa.anchorY = 1.0;
  if (!Array.isArray(sa.customCycles)) sa.customCycles = [];
  if (!sa.cycles || typeof sa.cycles !== 'object') sa.cycles = {};
  getAllSpriteCycleDefs(sa).forEach(d => {
    if (!sa.cycles[d.id] || typeof sa.cycles[d.id] !== 'object') {
      sa.cycles[d.id] = { fps: d.defaultFps || 8, loop: d.loop !== false, flipX: false, frames: [] };
    }
    if (!Array.isArray(sa.cycles[d.id].frames)) sa.cycles[d.id].frames = [];
    if (typeof sa.cycles[d.id].fps !== 'number') sa.cycles[d.id].fps = d.defaultFps || 8;
    if (typeof sa.cycles[d.id].loop !== 'boolean') sa.cycles[d.id].loop = d.loop !== false;
  });
  return sa;
}

function addCustomSpriteCycle(spriteAnim, opts) {
  const sa = spriteAnim;
  if (!sa) return null;
  if (!Array.isArray(sa.customCycles)) sa.customCycles = [];
  if (!sa.cycles || typeof sa.cycles !== 'object') sa.cycles = {};
  const rawLabel = String(opts?.label || '').trim() || 'Action perso';
  const slug = rawLabel.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'action';
  let id = 'custom_' + slug;
  let suffix = 2;
  while (sa.cycles[id] || SPRITE_CYCLE_DEFS.some(d => d.id === id)) {
    id = `custom_${slug}_${suffix++}`;
  }
  const def = {
    id,
    icon: String(opts?.icon || '✨').trim() || '✨',
    label: rawLabel,
    short: rawLabel.slice(0, 14),
    defaultFps: Math.max(1, Math.min(24, parseInt(opts?.fps, 10) || 8)),
    loop: opts?.loop !== false,
    custom: true
  };
  sa.customCycles.push(def);
  sa.cycles[id] = { fps: def.defaultFps, loop: def.loop, flipX: false, frames: [] };
  return def;
}

function deleteCustomSpriteCycle(spriteAnim, cycleId) {
  if (!spriteAnim || !Array.isArray(spriteAnim.customCycles)) return false;
  const idx = spriteAnim.customCycles.findIndex(c => c.id === cycleId);
  if (idx < 0) return false;
  spriteAnim.customCycles.splice(idx, 1);
  if (spriteAnim.cycles) delete spriteAnim.cycles[cycleId];
  return true;
}

function countTotalSpriteFrames(spriteAnim) {
  if (!spriteAnim || !spriteAnim.cycles) return 0;
  let total = 0;
  getAllSpriteCycleDefs(spriteAnim).forEach(d => {
    const arr = spriteAnim.cycles[d.id]?.frames;
    if (Array.isArray(arr)) total += arr.length;
  });
  return total;
}

function hasActiveSpriteAnim(charObj) {
  const sa = charObj?.spriteAnim;
  if (!sa || !sa.enabled) return false;
  return countTotalSpriteFrames(sa) > 0;
}

/**
 * Selects the best available cycle & frame for the requested character state.
 * Supports all 10 Point & Click cycles + any user-defined custom cycles,
 * automatic horizontal mirroring between walk_right <-> walk_left, and clean fallback chains.
 */
function resolveSpriteAnimFrame(spriteAnim, stateName, dir, facing, timeMs) {
  if (!spriteAnim || !spriteAnim.enabled || !spriteAnim.cycles) return null;
  const cycles = spriteAnim.cycles;
  const hasFrames = (k) => Array.isArray(cycles[k]?.frames) && cycles[k].frames.length > 0;

  let chosenKey = null;
  let autoFlip = false;
  const dirClean = dir || (facing < 0 ? 'left' : 'right');

  // Direct match for user-defined custom cycles (e.g. custom_grimper)
  if (stateName && stateName.startsWith('custom_') && hasFrames(stateName)) {
    chosenKey = stateName;
    autoFlip = facing < 0;
  } else if (stateName === 'pickup_low') {
    if (hasFrames('pickup_low')) { chosenKey = 'pickup_low'; autoFlip = facing < 0; }
    else if (hasFrames('action')) { chosenKey = 'action'; autoFlip = facing < 0; }
  } else if (stateName === 'look') {
    if (hasFrames('look')) { chosenKey = 'look'; autoFlip = facing < 0; }
  } else if (stateName === 'react') {
    if (hasFrames('react')) { chosenKey = 'react'; autoFlip = facing < 0; }
  } else if (stateName === 'boredom') {
    if (hasFrames('boredom')) { chosenKey = 'boredom'; autoFlip = facing < 0; }
    // sans frames 'boredom' : repli naturel sur 'idle' (Attente)
  } else if (stateName === 'action' && hasFrames('action')) {
    chosenKey = 'action';
    autoFlip = facing < 0;
  } else if (stateName === 'talk' && hasFrames('talk')) {
    chosenKey = 'talk';
    autoFlip = facing < 0;
  } else if (stateName === 'walk') {
    const exact = 'walk_' + dirClean;
    if (hasFrames(exact)) {
      chosenKey = exact;
    } else if (dirClean === 'left' && hasFrames('walk_right')) {
      chosenKey = 'walk_right';
      autoFlip = true;
    } else if (dirClean === 'right' && hasFrames('walk_left')) {
      chosenKey = 'walk_left';
      autoFlip = true;
    } else if (hasFrames('walk_right')) {
      chosenKey = 'walk_right';
      autoFlip = facing < 0;
    } else if (hasFrames('walk_left')) {
      chosenKey = 'walk_left';
      autoFlip = facing >= 0;
    } else if (hasFrames('walk_down')) {
      chosenKey = 'walk_down';
    } else if (hasFrames('walk_up')) {
      chosenKey = 'walk_up';
    }
  } else if (stateName && stateName.startsWith('walk_')) {
    if (hasFrames(stateName)) {
      chosenKey = stateName;
    } else if (stateName === 'walk_left' && hasFrames('walk_right')) {
      chosenKey = 'walk_right';
      autoFlip = true;
    } else if (stateName === 'walk_right' && hasFrames('walk_left')) {
      chosenKey = 'walk_left';
      autoFlip = true;
    }
  }

  // Fallback to idle, then to first non-empty cycle
  if (!chosenKey) {
    if (hasFrames('idle')) {
      chosenKey = 'idle';
      autoFlip = facing < 0;
    } else {
      for (let i = 0; i < SPRITE_CYCLE_DEFS.length; i++) {
        const k = SPRITE_CYCLE_DEFS[i].id;
        if (hasFrames(k)) {
          chosenKey = k;
          autoFlip = (k === 'walk_right' && facing < 0) || (k === 'walk_left' && facing >= 0);
          break;
        }
      }
    }
  }

  if (!chosenKey) return null;
  const cyc = cycles[chosenKey];
  const frames = cyc.frames;
  const fps = Math.max(1, Math.min(30, Number(cyc.fps || spriteAnim.fps || 8)));
  const elapsedIdx = Math.floor((timeMs || Date.now()) / (1000 / fps));
  const frameIdx = cyc.loop !== false
    ? (elapsedIdx % frames.length)
    : Math.min(frames.length - 1, elapsedIdx % frames.length);
  const flipX = Boolean(autoFlip) !== Boolean(cyc.flipX);

  return {
    cycleKey: chosenKey,
    frameIdx,
    frameUrl: frames[frameIdx],
    flipX
  };
}

const spriteAnimLastFrameCache = new WeakMap();

/**
 * Draws an animated custom sprite frame anchored at feet (x, y) in 320x148 world coordinates.
 * Returns true when the custom animation handles the frame, including while its image loads.
 * The last loaded frame is held during loading to avoid flashing the procedural character.
 */
function drawAnimatedSpriteCycle(ctx, x, y, scale, spriteAnim, stateName, dir, facing, timeMs) {
  const res = resolveSpriteAnimFrame(spriteAnim, stateName, dir, facing, timeMs);
  if (!res || !res.frameUrl) return false;

  const currentImg = getCachedImage(res.frameUrl);
  const currentReady = currentImg && currentImg.complete && currentImg.naturalWidth > 0;
  let img = currentReady ? currentImg : null;
  let flipX = res.flipX;

  if (img) {
    spriteAnimLastFrameCache.set(spriteAnim, { img, flipX });
  } else {
    const last = spriteAnimLastFrameCache.get(spriteAnim);
    if (last?.img?.complete && last.img.naturalWidth > 0) {
      img = last.img;
      flipX = last.flipX;
    }
  }

  // The imported animation owns the rendering even before its first frame is ready.
  // Callers must not replace it with the old procedural representation while loading.
  if (!img) return true;

  const baseH = 36 * (spriteAnim.scale || 1.0);
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const drawH = baseH;
  const drawW = Math.max(10, Math.min(64, drawH * aspect));
  const anchorY = typeof spriteAnim.anchorY === 'number' ? spriteAnim.anchorY : 1.0;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  // Soft ground contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, -1, Math.max(6, drawW * 0.34), 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (flipX) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = !spriteAnim.pixelated;
  ctx.drawImage(img, -drawW / 2, -drawH * anchorY, drawW, drawH);
  ctx.restore();
  return true;
}

function hexToRgbColor(hex) {
  const clean = String(hex || '#00ff00').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map(ch => ch + ch).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function rgbToHexColor(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function sampleImagePixelHex(img, px, py) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return '#00ff00';
  const x = Math.max(0, Math.min(img.naturalWidth - 1, Math.floor(px)));
  const y = Math.max(0, Math.min(img.naturalHeight - 1, Math.floor(py)));
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, x, y, 1, 1, 0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return rgbToHexColor(d[0], d[1], d[2]);
}

/**
 * Removes a target chroma-key background color from a 2D canvas context
 * using Euclidean RGB distance with smooth edge feathering.
 */
function applyChromaKeyToCanvas(ctx, w, h, chromaOpts) {
  if (!chromaOpts || !chromaOpts.enabled || w <= 0 || h <= 0) return;
  const key = hexToRgbColor(chromaOpts.color || '#00ff00');
  const tol = Math.max(0, Math.min(220, Number(chromaOpts.tolerance ?? 38)));
  const feather = Math.max(0, Math.min(60, Number(chromaOpts.feather ?? 12)));
  const maxDist = tol + feather;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const dr = d[i] - key.r;
    const dg = d[i + 1] - key.g;
    const db = d[i + 2] - key.b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= tol) {
      d[i + 3] = 0;
    } else if (feather > 0 && dist < maxDist) {
      const ratio = (dist - tol) / feather;
      d[i + 3] = Math.round(d[i + 3] * ratio);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Slices a loaded HTMLImageElement (spritesheet) into individual PNG data URLs
 * for a given row (or across all cells if rowIndex < 0), with optional Chroma Key removal.
 */
function sliceSpritesheetToFrames(img, cols, rows, rowIndex, maxFrames, chromaOpts) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return [];
  const c = Math.max(1, Math.min(32, parseInt(cols, 10) || 4));
  const r = Math.max(1, Math.min(32, parseInt(rows, 10) || 1));
  const cellW = Math.floor(img.naturalWidth / c);
  const cellH = Math.floor(img.naturalHeight / r);
  if (cellW < 2 || cellH < 2) return [];

  const out = [];
  const limit = maxFrames > 0 ? maxFrames : c * r;
  const startRow = rowIndex >= 0 ? Math.min(r - 1, rowIndex) : 0;
  const endRow = rowIndex >= 0 ? startRow : r - 1;

  const off = document.createElement('canvas');
  off.width = cellW;
  off.height = cellH;
  const octx = off.getContext('2d');

  for (let row = startRow; row <= endRow; row++) {
    for (let col = 0; col < c; col++) {
      if (out.length >= limit) break;
      octx.clearRect(0, 0, cellW, cellH);
      octx.drawImage(img, col * cellW, row * cellH, cellW, cellH, 0, 0, cellW, cellH);
      if (chromaOpts && chromaOpts.enabled) {
        applyChromaKeyToCanvas(octx, cellW, cellH, chromaOpts);
      }
      out.push(off.toDataURL('image/png'));
    }
  }
  return out;
}
