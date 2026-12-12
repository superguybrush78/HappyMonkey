/**
 * HappyMonkey — Rendu des personnages 3D style Grim.
 * Fichier : js/render/characters/grim-3d.js
 */

// GRIM FANDANGO REMASTERED — SMOOTH-SHADED CINEMATIC REAL-TIME 3D CHARACTER RENDERER (ZERO DEPENDENCIES!)
function drawGrim3dCharacter(ctx, x, y, scale, yawRad, walkFrame, talking, cfg, timeMs, sceneBg) {
  const c = cfg || {};
  const now = timeMs || Date.now();
  const t = now / 1000;
  const bodyType = c.bodyType || 'normal';
  const isGhost = bodyType === 'ghost';
  const isCalavera = bodyType === 'calavera';
  const sx = bodyType === 'stocky' ? 1.2 : (bodyType === 'small' ? 0.86 : 1.0);
  const sy = bodyType === 'tall' ? 1.12 : (bodyType === 'small' ? 0.86 : 1.0);

  const stridePhase = (walkFrame || 0) * (Math.PI / 2);
  const isWalking = !!walkFrame;
  const legAng = isWalking ? Math.sin(stridePhase) * 0.48 : 0;
  const breath = Math.sin(t * 2.1) * 0.16;
  const bobY = (isWalking ? Math.abs(Math.sin(stridePhase)) * 0.95 : breath) + (isGhost ? 2.5 + Math.sin(t * 2.8) * 1.5 : 0);

  const skin = isGhost ? '#74f5a8' : (isCalavera ? '#f7f2e4' : (c.skinColor || '#f2c6a0'));
  const hair = c.hairColor || '#f2c94c';
  const hatCol = c.hatColor || '#1e1929';
  const prim = c.primaryColor || '#2b5ea8';
  const sec = c.secondaryColor || '#f2efe9';
  const pants = c.pantsColor || '#2a223b';
  const outfit = c.outfitStyle || 'pirate';
  const hatStyle = c.hatStyle || 'none';
  const faceExtra = c.faceExtra || 'none';
  const prop = c.prop || 'none';

  function hexRgb(hex) {
    const s = (hex || '#888888').replace('#', '');
    const n = parseInt(s.length === 3 ? s.split('').map(ch => ch + ch).join('') : s, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixHex(hexA, hexB, f) {
    const a = hexRgb(hexA), b = hexRgb(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * f);
    const g = Math.round(a[1] + (b[1] - a[1]) * f);
    const bl = Math.round(a[2] + (b[2] - a[2]) * f);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  // Scene-aware 3-point cinema lighting (key + hemisphere ambient + Fresnel rim + fill)
  const bg = sceneBg || 'tavern';
  const lightCfg = bg === 'tavern'
    ? { lx: -0.52, ly: 0.64, lz: 0.56, key: [255, 214, 152], ambTop: [54, 42, 62], ambBot: [46, 26, 20], rim: [255, 92, 130], rim2: [255, 196, 110], rimStr: 0.42 }
    : bg === 'dock'
    ? { lx: -0.46, ly: 0.68, lz: 0.56, key: [204, 224, 255], ambTop: [34, 52, 82], ambBot: [32, 26, 22], rim: [104, 202, 255], rim2: [255, 198, 118], rimStr: 0.46 }
    : bg === 'cliff'
    ? { lx: -0.58, ly: 0.62, lz: 0.52, key: [195, 222, 255], ambTop: [38, 56, 92], ambBot: [20, 24, 38], rim: [130, 208, 255], rim2: [160, 185, 235], rimStr: 0.44 }
    : bg === 'beach'
    ? { lx: -0.48, ly: 0.66, lz: 0.57, key: [255, 228, 178], ambTop: [46, 62, 92], ambBot: [52, 42, 30], rim: [120, 216, 248], rim2: [255, 210, 140], rimStr: 0.38 }
    : { lx: -0.50, ly: 0.65, lz: 0.56, key: [255, 218, 162], ambTop: [42, 48, 72], ambBot: [42, 28, 18], rim: [110, 196, 245], rim2: [255, 188, 108], rimStr: 0.40 };

  // Half-vector H = normalize(L + V) with V = (0, 0, 1) for Blinn-Phong specular
  const hLen = Math.hypot(lightCfg.lx, lightCfg.ly, lightCfg.lz + 1) || 1;
  const hx = lightCfg.lx / hLen, hy = lightCfg.ly / hLen, hz = (lightCfg.lz + 1) / hLen;
  // Secondary warm/cool fill from opposite side
  const f2x = 0.64, f2y = 0.25, f2z = 0.72;

  const MATS = {
    cloth:     { specPow: 12, specInt: 0.12, sss: 0.0,  rimM: 1.0 },
    velvet:    { specPow: 8,  specInt: 0.16, sss: 0.04, rimM: 1.45 },
    leather:   { specPow: 26, specInt: 0.46, sss: 0.0,  rimM: 1.15 },
    skin:      { specPow: 18, specInt: 0.22, sss: 0.20, rimM: 0.95 },
    bone:      { specPow: 34, specInt: 0.44, sss: 0.05, rimM: 1.1 },
    hair:      { specPow: 24, specInt: 0.36, sss: 0.04, rimM: 1.2 },
    metal:     { specPow: 46, specInt: 0.88, sss: 0.0,  rimM: 1.35 },
    glass:     { specPow: 64, specInt: 0.95, sss: 0.0,  rimM: 1.4 },
    eye_white: { specPow: 42, specInt: 0.62, sss: 0.05, rimM: 0.5 },
    matte:     { specPow: 6,  specInt: 0.04, sss: 0.0,  rimM: 0.4 }
  };

  function shadeMat(hex, nx, ny, nz, matName, emissive) {
    const [r, g, b] = hexRgb(hex);
    if (emissive) {
      return `rgb(${Math.min(255, Math.round(r * 1.12 + 16))},${Math.min(255, Math.round(g * 1.12 + 14))},${Math.min(255, Math.round(b * 1.12 + 10))})`;
    }
    const m = MATS[matName] || MATS.cloth;
    const ndl = Math.max(0, nx * lightCfg.lx + ny * lightCfg.ly + nz * lightCfg.lz);
    // Soft wrap diffuse for organic realism
    const wrapDiff = Math.max(0, (nx * lightCfg.lx + ny * lightCfg.ly + nz * lightCfg.lz + 0.18) / 1.18);
    const ndf2 = Math.max(0, nx * f2x + ny * f2y + nz * f2z);
    // Hemisphere ambient (sky top vs warm floor bounce)
    const hemi = ny * 0.5 + 0.5;
    const ar = (lightCfg.ambBot[0] + (lightCfg.ambTop[0] - lightCfg.ambBot[0]) * hemi) / 255;
    const ag = (lightCfg.ambBot[1] + (lightCfg.ambTop[1] - lightCfg.ambBot[1]) * hemi) / 255;
    const ab = (lightCfg.ambBot[2] + (lightCfg.ambTop[2] - lightCfg.ambBot[2]) * hemi) / 255;

    // Blinn-Phong specular highlight
    const ndh = Math.max(0, nx * hx + ny * hy + nz * hz);
    const spec = ndl > 0.02 ? Math.pow(ndh, m.specPow) * m.specInt : 0;

    // Fresnel grazing-angle rim light
    const fresnel = Math.pow(Math.max(0, 1 - Math.abs(nz)), 2.2) * lightCfg.rimStr * m.rimM;
    const rimCol = nx >= 0 ? lightCfg.rim : lightCfg.rim2;

    // Subsurface skin warmth right near the light terminator
    const sssTerm = m.sss > 0 ? Math.exp(-Math.pow((ndl - 0.22) * 3.4, 2)) * m.sss : 0;

    const keyR = lightCfg.key[0] / 255, keyG = lightCfg.key[1] / 255, keyB = lightCfg.key[2] / 255;
    const fillR = lightCfg.rim2[0] / 255, fillG = lightCfg.rim2[1] / 255, fillB = lightCfg.rim2[2] / 255;

    const lr = 0.26 + ar * 0.42 + wrapDiff * 0.78 * keyR + ndf2 * 0.20 * fillR + sssTerm * 0.45;
    const lg = 0.26 + ag * 0.42 + wrapDiff * 0.78 * keyG + ndf2 * 0.20 * fillG + sssTerm * 0.14;
    const lb = 0.26 + ab * 0.42 + wrapDiff * 0.78 * keyB + ndf2 * 0.20 * fillB + sssTerm * 0.05;

    const specR = spec * (matName === 'metal' ? (r * 0.65 + 90) : 255 * keyR);
    const specG = spec * (matName === 'metal' ? (g * 0.65 + 90) : 255 * keyG);
    const specB = spec * (matName === 'metal' ? (b * 0.65 + 90) : 255 * keyB);

    const rr = Math.min(255, Math.max(0, Math.round(r * lr + specR + fresnel * rimCol[0])));
    const gg = Math.min(255, Math.max(0, Math.round(g * lg + specG + fresnel * rimCol[1])));
    const bb = Math.min(255, Math.max(0, Math.round(b * lb + specB + fresnel * rimCol[2])));
    return `rgb(${rr},${gg},${bb})`;
  }

  const cosY = Math.cos(yawRad || 0), sinY = Math.sin(yawRad || 0);
  const tiltX = 0.15;
  const cosT = Math.cos(tiltX), sinT = Math.sin(tiltX);
  const fov = 165;
  const faces = [];

  function xform(vx, vy, vz, pivX, pivY, pivZ, pitchX, rollZ) {
    let px = vx - pivX, py = vy - pivY, pz = vz - pivZ;
    if (rollZ) {
      const cr = Math.cos(rollZ), sr = Math.sin(rollZ);
      const nx = px * cr - py * sr;
      const ny = px * sr + py * cr;
      px = nx; py = ny;
    }
    if (pitchX) {
      const cp = Math.cos(pitchX), sp = Math.sin(pitchX);
      const ny = py * cp - pz * sp;
      const nz = py * sp + pz * cp;
      py = ny; pz = nz;
    }
    px += pivX; py += pivY; pz += pivZ;
    px *= sx; py *= sy; pz *= sx;
    const rx = px * cosY + pz * sinY;
    const rz = -px * sinY + pz * cosY;
    const ry = py + bobY;
    const ty = ry * cosT - rz * sinT;
    const tz = ry * sinT + rz * cosT;
    return [rx, ty, tz];
  }

  function pushPoly(pts, col, matName = 'cloth', emissive = false, doubleSided = false, zBias = 0) {
    if (pts.length < 3) return;
    const p0 = pts[0], p1 = pts[1], p2 = pts[2];
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
    const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const nlen = Math.hypot(nx, ny, nz) || 1;
    nx /= nlen; ny /= nlen; nz /= nlen;
    if (!doubleSided && nz < -0.05) return;
    if (doubleSided && nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    let avgZ = 0;
    const proj = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      avgZ += p[2];
      const sc = fov / (fov - p[2]);
      proj.push([p[0] * sc, -p[1] * sc]);
    }
    faces.push({ z: avgZ / pts.length + zBias, pts: proj, fill: shadeMat(col, nx, ny, nz, matName, emissive) });
  }

  // Smooth N-sided Sculpted Lathe Solid: rings = [[y, rx, rz, zShift?, xShift?], ...]
  function addLathe(cx, cy, cz, rings, sides, col, matName = 'cloth', pivX = 0, pivY = 0, pivZ = 0, pitchX = 0, rollZ = 0, emissive = false, capTop = true, capBot = true, zBias = 0) {
    const ringPts = [];
    for (let r = 0; r < rings.length; r++) {
      const [ry, rx, rz, zs = 0, xs = 0] = rings[r];
      const row = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const vx = cx + xs + Math.sin(ang) * rx;
        const vz = cz + zs + Math.cos(ang) * rz;
        row.push(xform(vx, cy + ry, vz, pivX, pivY, pivZ, pitchX, rollZ));
      }
      ringPts.push(row);
    }
    for (let r = 0; r < ringPts.length - 1; r++) {
      const a = ringPts[r], b = ringPts[r + 1];
      for (let i = 0; i < sides; i++) {
        const ni = (i + 1) % sides;
        pushPoly([a[i], a[ni], b[ni], b[i]], col, matName, emissive, false, zBias);
      }
    }
    if (capTop && rings[rings.length - 1][1] > 0.12) {
      pushPoly(ringPts[ringPts.length - 1], col, matName, emissive, false, zBias);
    }
    if (capBot && rings[0][1] > 0.12) {
      pushPoly([...ringPts[0]].reverse(), col, matName, emissive, false, zBias);
    }
  }

  function addBox(cx, cy, cz, w, h, d, col, matName = 'cloth', pivX = 0, pivY = 0, pivZ = 0, pitchX = 0, taperTop = 1, emissive = false, zBias = 0) {
    const hw = w / 2, hh = h / 2, hd = d / 2, tw = hw * taperTop, td = hd * taperTop;
    const raw = [
      [cx - hw, cy - hh, cz - hd], [cx + hw, cy - hh, cz - hd],
      [cx + hw, cy - hh, cz + hd], [cx - hw, cy - hh, cz + hd],
      [cx - tw, cy + hh, cz - td], [cx + tw, cy + hh, cz - td],
      [cx + tw, cy + hh, cz + td], [cx - tw, cy + hh, cz + td]
    ];
    const pts = raw.map(p => xform(p[0], p[1], p[2], pivX, pivY, pivZ, pitchX, 0));
    const quads = [[0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]];
    for (const q of quads) pushPoly([pts[q[0]], pts[q[1]], pts[q[2]], pts[q[3]]], col, matName, emissive, false, zBias);
  }

  function addDecal(rawPts, col, matName, pivX, pivY, pivZ, pitchX, emissive = false, zBias = 0.55) {
    const pts = rawPts.map(p => xform(p[0], p[1], p[2], pivX, pivY, pivZ, pitchX, 0));
    pushPoly(pts, col, matName, emissive, false, zBias);
  }

  // Compute rotated joint position in local un-yawed space for 2-segment limbs
  function jointEnd(px, py, pz, len, pitchX, rollZ) {
    let dx = len * Math.sin(rollZ);
    let dy = -len * Math.cos(rollZ);
    const ny = dy * Math.cos(pitchX);
    const nz = dy * Math.sin(pitchX);
    return [px + dx, py + ny, pz + nz];
  }

  const clothMat = (outfit === 'coat' || outfit === 'robe') ? 'velvet' : (outfit === 'armor' ? 'metal' : (outfit === 'stillsuit' ? 'leather' : 'cloth'));
  const leatherDark = '#2d1a11';
  const leatherMid = '#4a2a19';
  const skinDark = mixHex(skin, '#6e3428', 0.34);
  const lipCol = isGhost ? '#34d399' : mixHex(skin, '#993d44', 0.42);
  const browCol = mixHex(hair, '#140e0c', 0.38);
  const irisCol = isGhost ? '#ef4444' : (outfit === 'stillsuit' ? '#38bdf8' : (hair.toLowerCase() === '#f2c94c' || hair.toLowerCase() === '#eab308' ? '#3b82f6' : '#4a6b53'));

  // 1. ARTICULATED 2-SEGMENT LEGS (THIGH + KNEE + CALF + SCULPTED LEATHER BOOTS) OR ROBE / GHOST TAIL
  if (isGhost) {
    const sway = Math.sin(t * 2.6) * 1.1;
    addLathe(0, 1.5, 0, [
      [0, 0.5, 0.5, -1.6, sway],
      [3.2, 2.2, 1.9, -0.8, sway * 0.5],
      [7.4, 3.8, 3.0, -0.2, sway * 0.2],
      [11.6, 4.3, 3.2, 0, 0],
      [14.2, 3.8, 2.9, 0, 0]
    ], 12, prim, 'velvet');
  } else if (outfit === 'robe') {
    const hemWave = isWalking ? Math.sin(stridePhase) * 0.55 : 0;
    addLathe(0, 0.4, 0, [
      [0, 6.2, 4.7, hemWave * 0.6],
      [3.8, 5.5, 4.2, hemWave * 0.2],
      [8.6, 4.4, 3.5, 0],
      [13.8, 3.6, 2.9, 0]
    ], 12, prim, 'velvet');
    // Draped embroidered center stole
    addDecal([[-1.35, 0.9, 4.82], [1.35, 0.9, 4.82], [1.15, 13.8, 3.12], [-1.15, 13.8, 3.12]], sec, 'velvet', 0, 0, 0, 0, false, 0.35);
  } else {
    // Pelvis / hip block connecting legs seamlessly
    addLathe(0, 11.8, 0, [
      [0, 3.4, 2.6], [1.8, 3.7, 2.8], [3.2, 3.6, 2.7]
    ], 10, pants, 'cloth');

    [-1, 1].forEach(side => {
      const hx = side * 1.92;
      const hipY = 13.8;
      const hipAng = side < 0 ? legAng : -legAng;
      // Natural knee flexion during walking stride
      const kneeBend = isWalking ? (0.14 + Math.max(0, -hipAng) * 0.72 + Math.max(0, hipAng) * 0.45) : 0.04;
      const shinAng = hipAng + kneeBend;

      // Thigh (8-sided anatomical taper)
      addLathe(hx, hipY - 5.9, 0, [
        [0, 1.32, 1.38],
        [2.4, 1.55, 1.62, 0.08],
        [5.8, 1.82, 1.88, 0]
      ], 8, pants, 'cloth', hx, hipY, 0, hipAng, 0);

      // Knee joint world-local coords
      const [kx, ky, kz] = jointEnd(hx, hipY, 0, 5.7, hipAng, 0);
      // Calf (anatomic muscle curve)
      addLathe(kx, ky - 5.5, kz, [
        [0, 1.02, 1.08],
        [2.4, 1.34, 1.44, -0.18],
        [5.4, 1.32, 1.38, 0.05]
      ], 8, pants, 'cloth', kx, ky, kz, shinAng, 0);

      // Ankle joint -> Sculpted glossy leather dress shoe / pirate boot
      const [ax, ay, az] = jointEnd(kx, ky, kz, 5.4, shinAng, 0);
      const bootPitch = shinAng * 0.45;
      addLathe(ax, Math.max(0.05, ay - 2.65), az + 0.55, [
        [0, 1.38, 2.65, 0.35],
        [0.85, 1.42, 2.72, 0.25],
        [1.65, 1.32, 1.85, -0.35],
        [2.85, 1.24, 1.32, -0.55],
        [3.55, 1.34, 1.40, -0.55] // subtle turned boot cuff
      ], 8, outfit === 'pirate' ? leatherMid : leatherDark, 'leather', ax, ay, az, bootPitch, 0);
    });
  }

  // 2. ANATOMICAL 12-SIDED SCULPTED TORSO, COAT, LAPELS, COLLAR & BELT
  if (outfit === 'coat' || outfit === 'pirate') {
    addLathe(0, 7.8, 0, [
      [0, 5.2, 3.8],       // tailored flared coat hem
      [3.6, 4.0, 3.1],     // hip curve
      [6.2, 3.45, 2.75],   // slender tailored waist
      [10.2, 4.45, 3.35],  // ribcage
      [13.6, 5.15, 3.55],  // broad anatomical chest/shoulders
      [15.3, 4.35, 3.10],  // shoulder slope
      [16.1, 2.45, 2.05]   // collar base
    ], 12, prim, clothMat);
    // Sculpted upturned Art Déco jacket collar
    addLathe(0, 23.0, -0.25, [
      [0, 2.55, 2.25], [1.25, 2.75, 2.45, -0.2]
    ], 10, mixHex(prim, '#0b0a12', 0.22), clothMat, 0, 0, 0, 0, 0, false, false, false);
  } else if (outfit === 'armor') {
    addLathe(0, 13.0, 0, [
      [0, 3.7, 2.85], [3.6, 4.2, 3.3], [7.8, 5.25, 3.85], [10.2, 4.5, 3.3], [11.0, 2.6, 2.15]
    ], 12, prim, 'metal');
    // Sculpted domed metallic pauldrons
    [-1, 1].forEach(side => {
      addLathe(side * 5.35, 20.6, 0, [
        [0, 1.85, 2.25], [1.4, 2.35, 2.75], [2.5, 1.7, 2.0], [3.0, 0.65, 0.8]
      ], 10, '#cbd5e1', 'metal');
    });
  } else if (outfit === 'stillsuit') {
    addLathe(0, 12.8, 0, [
      [0, 3.55, 2.75], [3.6, 3.85, 3.0], [8.2, 4.9, 3.45], [10.4, 4.15, 3.0], [11.2, 2.35, 1.95]
    ], 12, prim, 'leather');
    // Stillsuit chest armor harness + glowing Fremen blue moisture sensor
    addDecal([[-2.1, 14.8, 3.25], [2.1, 14.8, 3.25], [2.8, 22.6, 3.65], [-2.8, 22.6, 3.65]], sec, 'leather', 0, 0, 0, 0, false, 0.35);
    addDecal([[-0.42, 16.0, 3.55], [0.42, 16.0, 3.55], [0.42, 21.8, 3.82], [-0.42, 21.8, 3.82]], '#38bdf8', 'glass', 0, 0, 0, 0, true, 0.55);
  } else {
    addLathe(0, 12.8, 0, [
      [0, 3.8, 2.9], [3.2, 3.55, 2.75], [7.8, 4.85, 3.45], [10.2, 4.2, 3.05], [11.1, 2.4, 2.0]
    ], 12, prim, clothMat);
  }

  // Tailored Shirt V-Front, Sculpted Jacket Lapels, Tie & Brass Belt Buckle
  if (outfit !== 'stillsuit' && outfit !== 'armor') {
    // Crisp inner dress shirt V
    addDecal([[-0.85, 14.6, 3.02], [0.85, 14.6, 3.02], [2.25, 23.1, 3.55], [-2.25, 23.1, 3.55]], sec, 'cloth', 0, 0, 0, 0, false, 0.32);
    // Left & right sculpted lapels (slightly richer shade of primary coat)
    const lapelCol = mixHex(prim, '#090910', 0.16);
    addDecal([[-2.25, 23.1, 3.58], [-1.05, 16.4, 3.28], [-2.75, 19.2, 3.52], [-3.3, 22.2, 3.56]], lapelCol, clothMat, 0, 0, 0, 0, false, 0.42);
    addDecal([[2.25, 23.1, 3.58], [3.3, 22.2, 3.56], [2.75, 19.2, 3.52], [1.05, 16.4, 3.28]], lapelCol, clothMat, 0, 0, 0, 0, false, 0.42);
    // Noir tie / cravat accent
    if (outfit === 'coat' || outfit === 'suit_checkered' || isCalavera) {
      const tieCol = isCalavera ? '#b91c1c' : mixHex(prim, '#111118', 0.48);
      addDecal([[-0.38, 15.8, 3.34], [0.38, 15.8, 3.34], [0.52, 22.4, 3.68], [-0.52, 22.4, 3.68]], tieCol, 'velvet', 0, 0, 0, 0, false, 0.48);
    }
  }
  if (outfit === 'suit_checkered') {
    addDecal([[-3.4, 17.6, 3.48], [3.4, 17.6, 3.48], [3.4, 18.4, 3.54], [-3.4, 18.4, 3.54]], sec, 'cloth', 0, 0, 0, 0, false, 0.44);
    addDecal([[-3.7, 20.2, 3.62], [3.7, 20.2, 3.62], [3.7, 21.0, 3.66], [-3.7, 21.0, 3.66]], sec, 'cloth', 0, 0, 0, 0, false, 0.44);
  }
  // Leather Belt + Metallic Brass Buckle
  addLathe(0, 13.5, 0, [[0, 3.75, 2.95], [1.35, 3.72, 2.92]], 12, leatherDark, 'leather');
  addBox(0, 14.18, 3.04, 1.85, 1.42, 0.48, '#f0be42', 'metal', 0, 0, 0, 0, 1, false, 0.35);
  addBox(0, 14.18, 3.16, 0.85, 0.72, 0.36, leatherDark, 'leather', 0, 0, 0, 0, 1, false, 0.45);

  // 3. ARTICULATED 2-SEGMENT ARMS (DELTOID SHOULDER + UPPER ARM + ELBOW + FOREARM + HAND)
  const armCol = (outfit === 'pirate' || outfit === 'vest') ? sec : prim;
  const armMat = (outfit === 'pirate' || outfit === 'vest') ? 'cloth' : clothMat;
  const talkGest = talking ? Math.sin(t * 7.5) * 0.16 : 0;
  [-1, 1].forEach(side => {
    const shX = side * 4.72;
    const shY = 22.4;
    const baseSwing = side < 0 ? -legAng * 0.78 : legAng * 0.78;
    const upperAng = baseSwing + (side > 0 && talking ? -0.18 + talkGest : 0);
    const flare = side * 0.09;
    // Natural slight forward elbow bend
    const elbowBend = -0.22 - Math.max(0, -upperAng) * 0.35 - (side > 0 && talking ? 0.38 + talkGest * 0.8 : 0);
    const foreAng = upperAng + elbowBend;

    // Smooth deltoid shoulder cap bridging torso & arm
    addLathe(shX * 0.94, shY - 0.95, 0, [
      [0, 1.48, 1.55], [1.1, 1.62, 1.68], [2.05, 0.95, 1.05]
    ], 8, armCol, armMat);

    // Upper arm
    addLathe(shX, shY - 4.7, 0, [
      [0, 1.18, 1.22], [2.4, 1.32, 1.38], [4.6, 1.45, 1.52]
    ], 8, armCol, armMat, shX, shY, 0, upperAng, flare);

    // Elbow joint -> Forearm + shirt cuff
    const [ex, ey, ez] = jointEnd(shX, shY, 0, 4.6, upperAng, flare);
    addLathe(ex, ey - 4.4, ez, [
      [0, 0.92, 0.96], [2.2, 1.12, 1.16], [4.4, 1.18, 1.22]
    ], 8, armCol, armMat, ex, ey, ez, foreAng, flare * 0.5);
    // Subtle white dress cuff
    if (outfit === 'coat' || outfit === 'suit_checkered' || outfit === 'pirate') {
      addLathe(ex, ey - 4.65, ez, [[0, 0.96, 1.0], [0.55, 0.98, 1.02]], 8, sec, 'cloth', ex, ey, ez, foreAng, flare * 0.5);
    }

    // Wrist -> Sculpted Hand or Gleaming Silver Pirate Hook
    const [wx, wy, wz] = jointEnd(ex, ey, ez, 4.5, foreAng, flare * 0.5);
    if (side > 0 && prop === 'hook') {
      addLathe(wx, wy - 1.9, wz + 0.25, [
        [0, 0.35, 0.35, 0.55], [0.95, 0.72, 0.72, 0.35], [1.85, 0.95, 0.95, 0]
      ], 8, '#dce4ee', 'metal', wx, wy, wz, foreAng, flare * 0.4);
    } else {
      addLathe(wx, wy - 2.05, wz + 0.15, [
        [0, 0.58, 0.72, 0.18], [0.95, 0.88, 1.04, 0.12], [1.95, 0.78, 0.86, 0]
      ], 8, isCalavera ? '#ede6d4' : skin, isCalavera ? 'bone' : 'skin', wx, wy, wz, foreAng, flare * 0.4);
    }
  });

  // 4. ANATOMICAL NECK + SMOOTH 12-SIDED HEAD OR REMASTERED MANNY CALAVERA SKULL
  const talkTilt = talking ? -0.04 - Math.abs(Math.sin(t * 10.5)) * 0.06 : 0;
  const jawOpen = talking ? Math.abs(Math.sin(t * 11.5)) : 0;
  const headPivY = 24.8;

  // Sculpted neck with realistic shadow under chin
  addLathe(0, 23.2, -0.05, [
    [0, 1.55, 1.52], [1.3, 1.32, 1.32], [2.5, 1.24, 1.26]
  ], 10, isCalavera ? '#ded6c1' : mixHex(skin, '#542c22', 0.14), isCalavera ? 'bone' : 'skin');

  if (isCalavera) {
    // REMASTERED 12-SIDED PORCELAIN MANNY CALAVERA SKULL (smooth brow, zygomatic arches, recessed orbits, articulated jaw!)
    addLathe(0, 26.0, -0.05, [
      [0, 1.85, 2.05, 0.45],   // upper maxilla
      [1.45, 3.05, 3.32, 0.25],// prominent sculpted cheekbones
      [2.95, 3.25, 3.55, 0.12],// brow ridge
      [4.65, 3.35, 3.68, -0.05],// cranium parietal
      [6.05, 2.68, 2.95, -0.15],// upper dome
      [6.92, 1.15, 1.28, -0.18] // skull crown
    ], 12, '#f8f4e8', 'bone', 0, headPivY, 0, talkTilt);

    // Articulated sculpted lower jawbone
    addLathe(0, 24.45 - jawOpen * 0.48, 0.75, [
      [0, 1.32, 1.55, 0.15],
      [0.95, 1.88, 2.08, 0.12],
      [2.05, 1.98, 2.15, 0.05]
    ], 10, '#ebe3cf', 'bone', 0, headPivY + 0.4, 0, talkTilt + jawOpen * 0.14);

    // Deep 3D sculpted eye sockets (dark hollow + subtle inner rim)
    [-1, 1].forEach(side => {
      const ex = side * 1.48;
      addDecal([
        [ex - 0.85, 27.6, 3.32], [ex + 0.85, 27.6, 3.32],
        [ex + 0.95, 28.4, 3.36], [ex + 0.65, 29.25, 3.30],
        [ex - 0.65, 29.25, 3.30], [ex - 0.95, 28.4, 3.36]
      ], '#0e0a14', 'matte', 0, headPivY, 0, talkTilt, false, 0.68);
    });
    // Inverted heart nasal cavity
    addDecal([[-0.48, 26.85, 3.48], [0.48, 26.85, 3.48], [0, 27.95, 3.58]], '#100c18', 'matte', 0, headPivY, 0, talkTilt, false, 0.72);
    // Sculpted grinning Calavera teeth line
    addDecal([[-1.35, 25.45 - jawOpen * 0.35, 2.95], [1.35, 25.45 - jawOpen * 0.35, 2.95], [1.28, 25.92 - jawOpen * 0.1, 3.04], [-1.28, 25.92 - jawOpen * 0.1, 3.04]], '#1b1420', 'matte', 0, headPivY + 0.4, 0, talkTilt + jawOpen * 0.12, false, 0.74);
    // Vertical tooth divisions
    for (let ti = -0.9; ti <= 0.91; ti += 0.45) {
      addDecal([[ti - 0.08, 25.3 - jawOpen * 0.3, 3.02], [ti + 0.08, 25.3 - jawOpen * 0.3, 3.02], [ti + 0.08, 26.05 - jawOpen * 0.1, 3.1], [ti - 0.08, 26.05 - jawOpen * 0.1, 3.1]], '#dfd6c2', 'bone', 0, headPivY + 0.4, 0, talkTilt + jawOpen * 0.12, false, 0.76);
    }
  } else {
    // SMOOTH 12-SIDED REALISTIC ANATOMICAL HUMAN HEAD (chin -> jaw -> cheek -> temple -> dome)
    addLathe(0, 24.85, 0, [
      [0, 1.32, 1.52, 0.45],     // chin
      [1.05, 2.42, 2.68, 0.32],  // jawline
      [2.45, 3.02, 3.28, 0.18],  // cheeks
      [4.05, 3.18, 3.46, 0.08],  // cheekbones / temples
      [5.55, 3.10, 3.42, 0],     // forehead
      [6.95, 2.38, 2.66, -0.1],  // crown
      [7.85, 0.95, 1.08, -0.14]  // skull apex
    ], 12, skin, 'skin', 0, headPivY, 0, talkTilt);

    // Sculpted 3D Ears on left & right sides
    [-1, 1].forEach(side => {
      addLathe(side * 3.12, 27.6, -0.25, [
        [0, 0.38, 0.62], [0.75, 0.46, 0.78], [1.55, 0.36, 0.58]
      ], 6, skinDark, 'skin', 0, headPivY, 0, talkTilt);
    });

    // True 3D Sculpted Nose (left slope, right slope, and underside tip)
    const nTop = xform(0, 29.05, 3.45, 0, headPivY, 0, talkTilt, 0);
    const nTip = xform(0, 27.65, 4.18, 0, headPivY, 0, talkTilt, 0);
    const nL = xform(-0.56, 27.45, 3.38, 0, headPivY, 0, talkTilt, 0);
    const nR = xform(0.56, 27.45, 3.38, 0, headPivY, 0, talkTilt, 0);
    const nBot = xform(0, 27.28, 3.46, 0, headPivY, 0, talkTilt, 0);
    pushPoly([nL, nTip, nTop], skin, 'skin', false, false, 0.35);
    pushPoly([nTip, nR, nTop], skin, 'skin', false, false, 0.35);
    pushPoly([nL, nBot, nTip], skinDark, 'skin', false, false, 0.35);
    pushPoly([nBot, nR, nTip], skinDark, 'skin', false, false, 0.35);

    // Sculpted Eyebrows
    [-1, 1].forEach(side => {
      const bx1 = side * 0.68, bx2 = side * 2.15;
      const lPts = side < 0
        ? [[bx2, 29.38, 3.24], [bx1, 29.55, 3.44], [bx1, 29.88, 3.42], [bx2, 29.68, 3.22]]
        : [[bx1, 29.55, 3.44], [bx2, 29.38, 3.24], [bx2, 29.68, 3.22], [bx1, 29.88, 3.42]];
      addDecal(lPts, browCol, 'hair', 0, headPivY, 0, talkTilt, false, 0.56);
    });

    // Lifelike Multi-Layer Eyes (Upper Lash + White Sclera + Colored Iris + Pupil + Specular Catchlight!)
    const blinking = (Math.floor(now / 110) % 34 === 0);
    [-1, 1].forEach(side => {
      const ex = side * 1.32;
      const ez = 3.34;
      if (blinking) {
        addDecal([[ex - 0.62, 28.58, ez], [ex + 0.62, 28.58, ez], [ex + 0.58, 28.74, ez], [ex - 0.58, 28.74, ez]], '#2b1b18', 'matte', 0, headPivY, 0, talkTilt, false, 0.62);
      } else {
        // Subtle dark upper eyelash arch
        addDecal([[ex - 0.68, 28.86, ez - 0.02], [ex + 0.68, 28.86, ez - 0.02], [ex + 0.56, 29.06, ez - 0.04], [ex - 0.56, 29.06, ez - 0.04]], '#1e1416', 'matte', 0, headPivY, 0, talkTilt, false, 0.58);
        // Glossy white sclera
        addDecal([[ex - 0.62, 28.34, ez], [ex + 0.62, 28.34, ez], [ex + 0.56, 28.92, ez], [ex - 0.56, 28.92, ez]], isGhost ? '#dc2626' : '#f7f5f0', 'eye_white', 0, headPivY, 0, talkTilt, isGhost, 0.62);
        // Colored iris
        addDecal([[ex - 0.34, 28.38, ez + 0.04], [ex + 0.34, 28.38, ez + 0.04], [ex + 0.32, 28.88, ez + 0.04], [ex - 0.32, 28.88, ez + 0.04]], irisCol, 'glass', 0, headPivY, 0, talkTilt, isGhost || outfit === 'stillsuit', 0.68);
        // Deep black pupil
        addDecal([[ex - 0.18, 28.48, ez + 0.07], [ex + 0.18, 28.48, ez + 0.07], [ex + 0.17, 28.78, ez + 0.07], [ex - 0.17, 28.78, ez + 0.07]], '#0c0912', 'matte', 0, headPivY, 0, talkTilt, false, 0.72);
        // Crisp white eye catchlight (gives instant life!)
        addDecal([[ex - 0.22, 28.72, ez + 0.10], [ex - 0.05, 28.72, ez + 0.10], [ex - 0.05, 28.86, ez + 0.10], [ex - 0.22, 28.86, ez + 0.10]], '#ffffff', 'glass', 0, headPivY, 0, talkTilt, true, 0.76);
      }
    });

    // Sculpted Natural Lips / Animated Speaking Mouth
    if (talking && jawOpen > 0.28) {
      const mh = 0.25 + jawOpen * 0.65;
      addDecal([[-0.88, 26.25 - mh * 0.5, 3.18], [0.88, 26.25 - mh * 0.5, 3.18], [0.78, 26.45 + mh * 0.35, 3.26], [-0.78, 26.45 + mh * 0.35, 3.26]], '#4a141c', 'matte', 0, headPivY, 0, talkTilt, false, 0.60);
      addDecal([[-0.58, 26.42 + mh * 0.12, 3.24], [0.58, 26.42 + mh * 0.12, 3.24], [0.54, 26.58 + mh * 0.2, 3.28], [-0.54, 26.58 + mh * 0.2, 3.28]], '#f4f0e6', 'bone', 0, headPivY, 0, talkTilt, false, 0.64);
    } else {
      // Subtle sculpted closed lips
      addDecal([[-0.85, 26.26, 3.22], [0.85, 26.26, 3.22], [0.68, 26.54, 3.28], [-0.68, 26.54, 3.28]], lipCol, 'skin', 0, headPivY, 0, talkTilt, false, 0.56);
    }

    // Layered 12-Sided Sculpted 3D Hair with Glossy Specular Highlight
    const hStyle = c.hairStyle || 'ponytail';
    if (hStyle !== 'bald') {
      addLathe(0, 29.15, -0.32, [
        [0, 3.38, 3.58],
        [1.15, 3.44, 3.64],
        [2.45, 3.05, 3.26],
        [3.42, 2.15, 2.34],
        [3.92, 0.92, 1.02]
      ], 12, hair, 'hair', 0, headPivY, 0, talkTilt);
      // Side hair volume framing temples
      [-1, 1].forEach(side => {
        addLathe(side * 2.85, 27.8, -0.75, [
          [0, 0.65, 1.35], [1.2, 0.82, 1.65], [2.2, 0.72, 1.45]
        ], 8, hair, 'hair', 0, headPivY, 0, talkTilt);
      });
      if (hStyle === 'ponytail') {
        addLathe(0, 22.8, -3.95, [
          [0, 0.45, 0.48, -1.1], [2.4, 1.25, 1.32, -0.45], [5.2, 1.32, 1.38, 0.05], [6.6, 0.85, 0.88, 0.45]
        ], 8, hair, 'hair', 0, headPivY, 0, talkTilt);
      } else if (hStyle === 'long') {
        addLathe(0, 21.6, -1.95, [
          [0, 3.55, 1.95, -0.85], [3.6, 3.85, 2.35, -0.35], [7.4, 3.55, 3.15, 0.65]
        ], 10, hair, 'hair', 0, headPivY, 0, talkTilt);
      } else if (hStyle === 'mohawk') {
        addBox(0, 33.4, -0.25, 1.35, 3.4, 6.8, hair, 'hair', 0, headPivY, 0, talkTilt, 0.55);
      }
    }
  }

  // 5. SCULPTED 3D FACE EXTRAS (BEARDS, MUSTACHE, EYEPATCH, GLASSES)
  if (faceExtra === 'beard_full' || faceExtra === 'beard_long') {
    const bh = faceExtra === 'beard_long' ? 6.6 : 3.1;
    addLathe(0, 26.2 - bh, 1.45, [
      [0, 0.78, 0.72, 0.45], [bh * 0.5, 2.45, 1.85, 0.35], [bh, 3.05, 2.15, 0.15]
    ], 10, hair, 'hair', 0, headPivY, 0, talkTilt);
  } else if (faceExtra === 'mustache') {
    addLathe(0, 26.65, 3.35, [[0, 2.05, 0.55], [0.68, 1.85, 0.62]], 8, hair, 'hair', 0, headPivY, 0, talkTilt, 0, false, true, true, 0.45);
  } else if (faceExtra === 'goatee') {
    addLathe(0, 23.6, 2.35, [[0, 0.38, 0.38], [1.4, 1.15, 0.92], [2.4, 1.35, 0.98]], 8, hair, 'hair', 0, headPivY, 0, talkTilt);
  } else if (faceExtra === 'eyepatch') {
    addDecal([[0.58, 28.22, 3.56], [2.15, 28.15, 3.38], [2.05, 29.25, 3.34], [0.58, 29.28, 3.52]], '#151218', 'leather', 0, headPivY, 0, talkTilt, false, 0.78);
    // Diagonal strap
    addDecal([[-2.5, 30.2, 3.1], [2.1, 28.8, 3.38], [2.1, 29.1, 3.36], [-2.5, 30.5, 3.08]], '#1d1820', 'leather', 0, headPivY, 0, talkTilt, false, 0.72);
  } else if (faceExtra === 'glasses') {
    [-1, 1].forEach(side => {
      const gx = side * 1.32;
      addDecal([[gx - 0.85, 28.15, 3.62], [gx + 0.85, 28.15, 3.62], [gx + 0.82, 29.24, 3.60], [gx - 0.82, 29.24, 3.60]], '#93c5fd', 'glass', 0, headPivY, 0, talkTilt, false, 0.78);
    });
  }

  // 6. SMOOTH 12-SIDED SCULPTED 3D HATS
  if (hatStyle === 'tricorn' || hatStyle === 'captain_plume') {
    // Authentic 3-pointed rolled pirate tricorn brim + 12-sided crown + gold trim
    addLathe(0, 31.2, -0.1, [[0, 6.8, 6.8], [1.35, 7.5, 7.5]], 3, hatCol, 'leather', 0, headPivY, 0, talkTilt);
    addLathe(0, 31.8, -0.1, [[0, 3.85, 4.0], [2.2, 3.4, 3.55], [3.35, 1.45, 1.5]], 12, hatCol, 'leather', 0, headPivY, 0, talkTilt);
    addLathe(0, 31.95, -0.1, [[0, 3.94, 4.08], [0.65, 3.90, 4.04]], 12, '#eab308', 'metal', 0, headPivY, 0, talkTilt);
    if (hatStyle === 'captain_plume') {
      addLathe(-3.1, 33.4, -1.1, [
        [0, 0.5, 0.65], [1.8, 1.25, 1.55, -0.4, -0.8], [3.8, 1.35, 1.65, -0.9, -1.6], [5.4, 0.45, 0.6, -1.4, -2.2]
      ], 8, '#dc2626', 'velvet', 0, headPivY, 0, talkTilt);
    }
  } else if (hatStyle === 'voodoo') {
    addLathe(0, 31.2, -0.1, [[0, 6.6, 6.6], [0.75, 6.45, 6.45]], 12, hatCol, 'velvet', 0, headPivY, 0, talkTilt);
    addLathe(0, 31.85, -0.1, [[0, 3.45, 3.45], [1.8, 3.55, 3.55], [6.4, 4.35, 4.35]], 12, hatCol, 'velvet', 0, headPivY, 0, talkTilt);
    addLathe(0, 32.1, -0.1, [[0, 3.62, 3.62], [1.15, 3.68, 3.68]], 12, '#f5c542', 'metal', 0, headPivY, 0, talkTilt);
  } else if (hatStyle === 'hood') {
    addLathe(0, 24.4, -0.65, [
      [0, 4.85, 4.35], [3.8, 4.65, 4.55, -0.35], [7.8, 4.05, 4.28, -0.75], [9.65, 1.45, 1.85, -1.55]
    ], 12, hatCol, 'velvet', 0, headPivY, 0, talkTilt);
  } else if (hatStyle === 'crown') {
    addLathe(0, 31.6, 0, [[0, 3.5, 3.5], [2.1, 4.0, 4.0]], 10, '#facc15', 'metal', 0, headPivY, 0, talkTilt);
  } else if (hatStyle === 'helmet') {
    addLathe(0, 28.6, 0, [[0, 3.85, 4.05], [2.6, 3.95, 4.15], [4.6, 2.85, 3.0], [5.5, 0.95, 1.0]], 12, '#cbd5e1', 'metal', 0, headPivY, 0, talkTilt);
    addBox(0, 34.4, -0.2, 1.05, 2.1, 5.6, hatCol, 'velvet', 0, headPivY, 0, talkTilt, 0.5);
  } else if (hatStyle === 'straw') {
    addLathe(0, 31.2, 0, [[0, 7.6, 7.6], [0.68, 7.2, 7.2]], 12, '#eab308', 'cloth', 0, headPivY, 0, talkTilt);
    addLathe(0, 31.7, 0, [[0, 3.75, 3.75], [2.1, 3.1, 3.1], [2.95, 1.25, 1.25]], 12, '#eab308', 'cloth', 0, headPivY, 0, talkTilt);
    addLathe(0, 31.85, 0, [[0, 3.88, 3.88], [0.85, 3.78, 3.78]], 12, '#dc2626', 'velvet', 0, headPivY, 0, talkTilt);
  } else if (hatStyle === 'bandana') {
    addLathe(0, 30.0, 0, [[0, 3.62, 3.8], [1.85, 3.52, 3.68]], 12, hatCol, 'cloth', 0, headPivY, 0, talkTilt);
  }

  // 7. DETAILED 3D PROPS WITH METALLIC / GLASS SHADING
  const rUpper = legAng * 0.78 + (talking ? -0.18 + talkGest : 0);
  const rFore = rUpper - 0.22 - Math.max(0, -rUpper) * 0.35 - (talking ? 0.38 + talkGest * 0.8 : 0);
  const [rEx, rEy, rEz] = jointEnd(4.72, 22.4, 0, 4.6, rUpper, 0.09);
  const [rWx, rWy, rWz] = jointEnd(rEx, rEy, rEz, 4.5, rFore, 0.045);

  if (prop === 'cutlass') {
    addBox(rWx, rWy - 0.6, rWz + 1.1, 1.1, 1.4, 2.2, '#d97706', 'metal', rWx, rWy, rWz, rFore);
    addBox(rWx, rWy - 0.4, rWz + 6.4, 0.55, 1.15, 9.8, '#e2e8f0', 'metal', rWx, rWy, rWz, rFore, 0.32);
  } else if (prop === 'staff') {
    addLathe(7.6, 0.2, 1.8, [[0, 0.62, 0.62], [32.5, 0.72, 0.72]], 8, '#6e4022', 'leather');
    addLathe(7.6, 32.3, 1.8, [[0, 0.5, 0.5], [1.6, 2.1, 2.1], [3.2, 0.4, 0.4]], 10, '#ffe57f', 'glass', 0, 0, 0, 0, 0, true);
  } else if (prop === 'lantern') {
    addLathe(rWx, rWy - 5.2, rWz + 1.2, [[0, 1.25, 1.25], [0.85, 1.65, 1.65], [3.6, 1.65, 1.65], [4.5, 0.65, 0.65]], 8, '#fde047', 'glass', rWx, rWy, rWz, rFore * 0.4, 0, true);
  } else if (prop === 'mug') {
    addLathe(rWx, rWy - 2.6, rWz + 1.6, [[0, 1.45, 1.45], [3.4, 1.72, 1.72]], 8, '#7c3610', 'leather', rWx, rWy, rWz, rFore * 0.5);
    addLathe(rWx, rWy + 0.8, rWz + 1.6, [[0, 1.76, 1.76], [0.85, 1.25, 1.25]], 8, '#fef08a', 'cloth', rWx, rWy, rWz, rFore * 0.5, 0, true);
  } else if (prop === 'parrot') {
    addLathe(-5.6, 23.6, 0.2, [[0, 0.95, 1.15], [2.1, 1.7, 1.9], [4.1, 1.35, 1.45], [5.1, 0.65, 0.75]], 8, '#e63946', 'velvet');
    addBox(-5.6, 27.2, 2.0, 0.95, 0.95, 1.5, '#facc15', 'leather', 0, 0, 0, 0, 0.42);
  }

  // Sort back-to-front (Painter's Algorithm)
  faces.sort((a, b) => a.z - b.z);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // A. REAL-TIME GLOSSY FLOOR REFLECTION (physically distance-attenuated on polished marble / wet timber!)
  if (!isGhost && (bg === 'tavern' || bg === 'dock')) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-18, 0.2, 36, 17);
    ctx.clip();
    ctx.scale(1, -0.44);
    const baseAlpha = bg === 'tavern' ? 0.22 : 0.14;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.65;
    for (let fi = 0; fi < faces.length; fi++) {
      const f = faces[fi];
      const midY = -f.pts[0][1]; // height above ground in logical units (0..35)
      const att = Math.max(0.06, 1 - midY / 33);
      ctx.globalAlpha = baseAlpha * att * att;
      ctx.fillStyle = f.fill;
      ctx.strokeStyle = f.fill;
      ctx.beginPath();
      ctx.moveTo(f.pts[0][0], f.pts[0][1]);
      for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // B. DIRECTIONAL CINEMATIC CAST SHADOW + SOFT AMBIENT OCCLUSION UNDER FEET
  const shGrad = ctx.createRadialGradient(3.4, 0.9, 1.2, 3.8, 1.1, 11.5);
  if (isGhost) {
    shGrad.addColorStop(0, 'rgba(72,255,168,0.34)');
    shGrad.addColorStop(1, 'rgba(72,255,168,0)');
  } else {
    shGrad.addColorStop(0, 'rgba(0,0,0,0.56)');
    shGrad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(3.6, 1.0, 11.2, 3.4, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Tight dark contact occlusion right under soles
  if (!isGhost) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 0.3, 5.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // C. SEAMLESS SMOOTH-SHADED 3D RENDER PASS (NO DARK WIREFRAME OUTLINES!)
  if (isGhost) ctx.globalAlpha = 0.84;
  ctx.lineWidth = 0.62;
  ctx.lineJoin = 'round';
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    ctx.fillStyle = f.fill;
    ctx.strokeStyle = f.fill; // Closes subpixel seams invisibly for true smooth-shaded 3D!
    ctx.beginPath();
    ctx.moveTo(f.pts[0][0], f.pts[0][1]);
    for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // D. VOLUMETRIC LANTERN / STAFF AMBIENT GLOW HALO
  if (prop === 'lantern' || prop === 'staff') {
    const gx = prop === 'staff' ? 7.6 * cosY : 5.5 * cosY;
    const gy = prop === 'staff' ? -33.5 : -13.5;
    const glow = ctx.createRadialGradient(gx, gy, 0.8, gx, gy, 11.5);
    glow.addColorStop(0, 'rgba(255,232,140,0.45)');
    glow.addColorStop(0.5, 'rgba(255,195,80,0.14)');
    glow.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, 11.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
