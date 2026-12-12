/**
 * HappyMonkey — Moteur 3D logiciel (projection, parallaxe, miroirs, projecteurs).
 * Fichier : js/render/engines/soft3d-engine.js
 */

// =========================================================================
// HAPPYMONKEY REAL-TIME SOFTWARE 3D PBR ENGINE (ZERO-WEBGL 3D FALLBACK!)
// Runs genuine 3D perspective projection, live parallax camera, enclosing
// 3D rooms, planar mirror reflections & volumetric spotlights on ANY iframe/GPU!
// =========================================================================
function createHappyMonkeySoft3DEngine() {
  let camSmoothX = 0;

  function mkCam(camPos, target, fovDeg, aspect) {
    const fx = target[0] - camPos[0], fy = target[1] - camPos[1], fz = target[2] - camPos[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    const zx = -fx / fl, zy = -fy / fl, zz = -fz / fl;
    let rx = zz, ry = 0, rz = -zx; // up=[0,1,0] x z
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl; rz /= rl;
    const ux = zy * rz - zz * ry, uy = zz * rx - zx * rz, uz = zx * ry - zy * rx;
    const f = 1 / Math.tan((fovDeg * Math.PI / 180) / 2);
    return { pos: camPos, rx, ry, rz, ux, uy, uz, zx, zy, zz, f, aspect };
  }

  function projPt(cam, x, y, z, w, h) {
    const dx = x - cam.pos[0], dy = y - cam.pos[1], dz = z - cam.pos[2];
    const vx = dx * cam.rx + dy * cam.ry + dz * cam.rz;
    const vy = dx * cam.ux + dy * cam.uy + dz * cam.uz;
    const vz = -(dx * cam.zx + dy * cam.zy + dz * cam.zz); // forward distance > 0
    if (vz < 0.35) return null;
    const ndcX = (vx * cam.f / cam.aspect) / vz;
    const ndcY = (vy * cam.f) / vz;
    return [(ndcX * 0.5 + 0.5) * w, (0.5 - ndcY * 0.5) * h, vz];
  }

  function shadeRGB(base, nx, ny, nz, cx, cy, cz, cam, lightCfg, metallic, emissive) {
    const sd = lightCfg.sunDir;
    const ndl = Math.max(0, nx * sd[0] + ny * sd[1] + nz * sd[2]);
    const vx = cam.pos[0] - cx, vy = cam.pos[1] - cy, vz = cam.pos[2] - cz;
    const vl = Math.hypot(vx, vy, vz) || 1;
    const vnx = vx / vl, vny = vy / vl, vnz = vz / vl;
    const hx = sd[0] + vnx, hy = sd[1] + vny, hz = sd[2] + vnz;
    const hl = Math.hypot(hx, hy, hz) || 1;
    const ndh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
    const specP = metallic > 0.5 ? 22 : 10;
    const spec = Math.pow(ndh, specP) * (metallic > 0.5 ? 0.95 : 0.32);
    const hemi = ny * 0.5 + 0.5;
    let r = base[0] * (lightCfg.ambBot[0] * (1 - hemi) + lightCfg.ambTop[0] * hemi + lightCfg.sunCol[0] * ndl * 0.65) + lightCfg.sunCol[0] * spec;
    let g = base[1] * (lightCfg.ambBot[1] * (1 - hemi) + lightCfg.ambTop[1] * hemi + lightCfg.sunCol[1] * ndl * 0.65) + lightCfg.sunCol[1] * spec;
    let b = base[2] * (lightCfg.ambBot[2] * (1 - hemi) + lightCfg.ambTop[2] * hemi + lightCfg.sunCol[2] * ndl * 0.65) + lightCfg.sunCol[2] * spec;

    for (let i = 0; i < lightCfg.pts.length; i++) {
      const p = lightCfg.pts[i];
      const px = p.pos[0] - cx, py = p.pos[1] - cy, pz = p.pos[2] - cz;
      const d = Math.hypot(px, py, pz);
      if (d < p.rad && d > 0.01) {
        const att = Math.pow(1 - d / p.rad, 1.7);
        const pl = Math.max(0.18, (nx * px + ny * py + nz * pz) / d);
        r += base[0] * p.col[0] * att * pl * 0.55;
        g += base[1] * p.col[1] * att * pl * 0.55;
        b += base[2] * p.col[2] * att * pl * 0.55;
      }
    }
    if (emissive) { r += emissive[0]; g += emissive[1]; b += emissive[2]; }
    const fog = Math.min(0.75, Math.max(0, (vl - 7.5) * lightCfg.fogDens));
    r = r * (1 - fog) + lightCfg.fogCol[0] * fog;
    g = g * (1 - fog) + lightCfg.fogCol[1] * fog;
    b = b * (1 - fog) + lightCfg.fogCol[2] * fog;
    const c255 = v => Math.max(0, Math.min(255, Math.round((v / (1 + v * 0.42)) * 255)));
    return `rgb(${c255(r)},${c255(g)},${c255(b)})`;
  }

  function getLightCfg(bgId, t) {
    const f1 = 0.90 + 0.10 * Math.sin(t * 7.0);
    if (bgId === 'tavern') return {
      skyTop: '#0a040d', skyBot: '#1c0a14',
      ambTop: [0.34, 0.20, 0.28], ambBot: [0.18, 0.08, 0.09],
      sunDir: [-0.42, 0.72, 0.55], sunCol: [1.25, 0.96, 0.62],
      fogCol: [0.09, 0.03, 0.06], fogDens: 0.032, reflective: true,
      pts: [
        { pos: [0, 4.1, -3.1], col: [1.5 * f1, 0.35 * f1, 0.62 * f1], rad: 10 },
        { pos: [0, 4.9, 0.6], col: [1.3, 0.95, 0.48], rad: 9.5 },
        { pos: [-5.4, 1.5, 0.2], col: [1.2 * f1, 0.8 * f1, 0.32 * f1], rad: 6.5 },
        { pos: [5.4, 1.5, 0.2], col: [1.2, 0.8, 0.32], rad: 6.5 }
      ]
    };
    if (bgId === 'desert') return {
      skyTop: '#4a2110', skyBot: '#a35624',
      ambTop: [0.68, 0.44, 0.26], ambBot: [0.34, 0.18, 0.10],
      sunDir: [-0.52, 0.58, 0.62], sunCol: [1.75, 1.25, 0.68],
      fogCol: [0.62, 0.34, 0.16], fogDens: 0.036, reflective: false,
      pts: [
        { pos: [-5.6, 2.2, -2.2], col: [0.35, 1.15, 1.85], rad: 8 },
        { pos: [0, 2.0, -5.8], col: [1.5, 0.82, 0.32], rad: 9 }
      ]
    };
    if (bgId === 'cliff') return {
      skyTop: '#060c1a', skyBot: '#162845',
      ambTop: [0.24, 0.32, 0.48], ambBot: [0.10, 0.12, 0.18],
      sunDir: [-0.52, 0.68, 0.52], sunCol: [0.95, 1.15, 1.52],
      fogCol: [0.09, 0.15, 0.26], fogDens: 0.036, reflective: false,
      pts: [{ pos: [-4.5, 2.0, -1.2], col: [1.65 * f1, 0.90 * f1, 0.32 * f1], rad: 9 }]
    };
    if (bgId === 'ship') return {
      skyTop: '#050a14', skyBot: '#101d32',
      ambTop: [0.24, 0.30, 0.46], ambBot: [0.12, 0.12, 0.16],
      sunDir: [-0.42, 0.78, 0.48], sunCol: [1.15, 1.25, 1.50],
      fogCol: [0.07, 0.11, 0.19], fogDens: 0.034, reflective: true,
      pts: [
        { pos: [-4.2, 4.4, -1.6], col: [1.45, 1.05, 0.55], rad: 9.5 },
        { pos: [0, 4.6, 0.4], col: [1.25, 1.40, 1.75], rad: 10 },
        { pos: [4.2, 4.4, -1.6], col: [1.45, 1.05, 0.55], rad: 9.5 }
      ]
    };
    if (bgId === 'beach') return {
      skyTop: '#061224', skyBot: '#18364d',
      ambTop: [0.28, 0.36, 0.48], ambBot: [0.20, 0.16, 0.12],
      sunDir: [-0.45, 0.72, 0.52], sunCol: [1.15, 1.22, 1.38],
      fogCol: [0.10, 0.19, 0.28], fogDens: 0.030, reflective: false,
      pts: [{ pos: [4.6, 1.1, -1.4], col: [1.8 * f1, 0.92 * f1, 0.30 * f1], rad: 9 }]
    };
    // dock
    return {
      skyTop: '#050c19', skyBot: '#12243b',
      ambTop: [0.22, 0.32, 0.48], ambBot: [0.11, 0.11, 0.15],
      sunDir: [-0.46, 0.68, 0.55], sunCol: [0.90, 1.15, 1.50],
      fogCol: [0.07, 0.14, 0.23], fogDens: 0.036, reflective: true,
      pts: [
        { pos: [-5.8, 3.8, -1.5], col: [1.65 * f1, 1.15 * f1, 0.50 * f1], rad: 10 },
        { pos: [4.2, 2.2, -5.5], col: [1.1, 0.75, 0.35], rad: 8.5 }
      ]
    };
  }

  function buildSceneQuads(bgId, t, cam, lightCfg, w, h, mirrorY) {
    const quads = [];
    const sy = mirrorY ? -1 : 1;
    const pushFace = (pts3, nx, ny, nz, base, metallic, emissive, stroke) => {
      const p2 = [];
      let avgZ = 0, cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < pts3.length; i++) {
        const x = pts3[i][0], y = pts3[i][1] * sy, z = pts3[i][2];
        const pr = projPt(cam, x, y, z, w, h);
        if (!pr) return;
        p2.push(pr);
        avgZ += pr[2]; cx += x; cy += y; cz += z;
      }
      const n = pts3.length;
      avgZ /= n; cx /= n; cy /= n; cz /= n;
      // Backface check in screen space
      const ax = p2[1][0] - p2[0][0], ay = p2[1][1] - p2[0][1];
      const bx = p2[2][0] - p2[0][0], by = p2[2][1] - p2[0][1];
      const cross = ax * by - ay * bx;
      if (!mirrorY && cross > 0) return;
      if (mirrorY && cross < 0) return;
      const col = shadeRGB(base, nx, ny * sy, nz, cx, cy, cz, cam, lightCfg, metallic || 0, emissive || null);
      quads.push({ z: avgZ, p2, col, stroke: stroke || null });
    };

    const pushBox = (x, y, z, sx, syB, sz, base, metallic, emissive, stroke) => {
      const hx = sx / 2, hy = syB / 2, hz = sz / 2;
      const v = [
        [x - hx, y - hy, z + hz], [x + hx, y - hy, z + hz], [x + hx, y + hy, z + hz], [x - hx, y + hy, z + hz],
        [x - hx, y - hy, z - hz], [x + hx, y - hy, z - hz], [x + hx, y + hy, z - hz], [x - hx, y + hy, z - hz]
      ];
      pushFace([v[0], v[1], v[2], v[3]], 0, 0, 1, base, metallic, emissive, stroke);  // front
      pushFace([v[5], v[4], v[7], v[6]], 0, 0, -1, base, metallic, emissive, stroke); // back
      pushFace([v[3], v[2], v[6], v[7]], 0, 1, 0, base, metallic, emissive, stroke);  // top
      pushFace([v[4], v[5], v[1], v[0]], 0, -1, 0, base, metallic, emissive, stroke); // bottom
      pushFace([v[1], v[5], v[6], v[2]], 1, 0, 0, base, metallic, emissive, stroke);  // right
      pushFace([v[4], v[0], v[3], v[7]], -1, 0, 0, base, metallic, emissive, stroke); // left
    };

    const pushCyl = (x, y0, z, rx, hC, rz, segs, base, metallic, emissive) => {
      const y1 = y0 + hC;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const am = (a0 + a1) / 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        pushFace([
          [x + c0 * rx, y0, z + s0 * rz], [x + c1 * rx, y0, z + s1 * rz],
          [x + c1 * rx, y1, z + s1 * rz], [x + c0 * rx, y1, z + s0 * rz]
        ], Math.cos(am), 0, Math.sin(am), base, metallic, emissive);
      }
      // Top cap
      const cap = [];
      for (let i = segs - 1; i >= 0; i--) {
        const a = (i / segs) * Math.PI * 2;
        cap.push([x + Math.cos(a) * rx, y1, z + Math.sin(a) * rz]);
      }
      pushFace(cap, 0, 1, 0, base, metallic, emissive);
    };

    if (bgId === 'tavern') {
      // Enclosing 3D Back Wall & Side Walls with Golden Art Déco Pilasters!
      pushBox(0, 3.6, -4.5, 22, 7.6, 0.35, [0.36, 0.13, 0.17], 0.1);
      pushBox(-9.5, 3.6, 0.4, 0.4, 7.6, 10.6, [0.30, 0.11, 0.15], 0.1);
      pushBox(9.5, 3.6, 0.4, 0.4, 7.6, 10.6, [0.30, 0.11, 0.15], 0.1);
      [-7.5, -4.6, 4.6, 7.5].forEach(px => pushBox(px, 3.6, -4.2, 0.26, 7.4, 0.28, [0.90, 0.72, 0.28], 0.9));
      // Overhead 3D Ceiling Beams + Hanging Brass Art Déco Chandelier!
      [-2.6, 0.6].forEach(bz => pushBox(0, 5.55, bz, 19.6, 0.36, 0.44, [0.24, 0.09, 0.12], 0.1));
      pushCyl(0, 4.75, 0.6, 0.06, 0.85, 0.06, 6, [0.92, 0.74, 0.28], 0.95);
      pushCyl(0, 4.65, 0.6, 1.35, 0.14, 1.35, 10, [0.92, 0.74, 0.28], 0.92);
      for (let ci = 0; ci < 6; ci++) {
        const ang = (ci / 6) * Math.PI * 2 + t * 0.16;
        pushCyl(Math.cos(ang) * 1.18, 4.72, 0.6 + Math.sin(ang) * 1.18, 0.13, 0.24, 0.13, 6, [1, 0.94, 0.65], 0.1, [0.95, 0.74, 0.28]);
      }
      // Backlit Mirror + Liquor Shelves + 10 3D Bottles
      pushBox(0, 3.1, -4.25, 8.2, 4.2, 0.08, [0.32, 0.18, 0.16], 0.4, [0.16, 0.09, 0.06], 'rgba(240,190,72,0.45)');
      const bCols = [[0.85, 0.36, 0.06], [0.12, 0.62, 0.28], [0.72, 0.10, 0.22], [0.92, 0.66, 0.10], [0.10, 0.56, 0.74]];
      for (let i = 0; i < 10; i++) {
        const bx = -3.1 + i * 0.68, by = i % 2 === 0 ? 1.92 : 2.72, bc = bCols[i % bCols.length];
        pushCyl(bx, by, -3.72, 0.11, 0.55, 0.11, 6, bc, 0.35, [bc[0] * 0.25, bc[1] * 0.25, bc[2] * 0.25]);
      }
      // Glowing Pink Neon Sign Box
      pushBox(0, 4.28, -3.95, 5.2, 1.05, 0.18, [0.12, 0.03, 0.07], 0.1, [0.42, 0.08, 0.18], '#ff6b9d');
      // Mahogany & Brass Bar Counter + 3 3D Red Leather Barstools
      pushBox(0, 0.78, -2.85, 8.8, 1.56, 0.95, [0.44, 0.16, 0.18], 0.2);
      pushBox(0, 1.60, -2.80, 9.2, 0.14, 1.15, [0.92, 0.74, 0.28], 0.92);
      [-3.1, -1.6, 2.8].forEach(sx => {
        pushCyl(sx, 0, -1.85, 0.06, 0.92, 0.06, 6, [0.90, 0.72, 0.26], 0.9);
        pushCyl(sx, 0.92, -1.85, 0.30, 0.16, 0.30, 8, [0.80, 0.12, 0.20], 0.25);
      });
      // Two Flanking 3D Café Tables + Glowing Lamps + Foreground Brass Stanchions
      [-5.4, 5.4].forEach(tx => {
        pushCyl(tx, 0, 0.2, 0.07, 1.04, 0.07, 6, [0.38, 0.14, 0.16], 0.3);
        pushCyl(tx, 1.04, 0.2, 0.76, 0.09, 0.76, 10, [0.44, 0.16, 0.20], 0.5);
        pushCyl(tx, 1.13, 0.2, 0.13, 0.30, 0.13, 6, [1.0, 0.92, 0.60], 0.1, [0.95, 0.68, 0.25]);
      });
      [-7.2, 7.2].forEach(px => {
        pushCyl(px, 0, 3.1, 0.06, 1.18, 0.06, 6, [0.92, 0.74, 0.26], 0.95);
        pushCyl(px, 1.16, 3.1, 0.11, 0.14, 0.11, 6, [0.96, 0.80, 0.32], 0.95);
      });
    } else if (bgId === 'ship') {
      // 3D ARENA / INDUSTRIAL RIGGING & OVERHEAD FLOODLIGHTS!
      pushBox(0, 0.72, -3.7, 19.0, 1.44, 0.44, [0.36, 0.22, 0.14], 0.2);
      pushBox(0, 1.48, -3.7, 19.4, 0.16, 0.58, [0.76, 0.58, 0.28], 0.85);
      [-7.4, 7.4].forEach(cx => {
        pushCyl(cx, 0, -3.5, 0.24, 6.0, 0.24, 8, [0.34, 0.38, 0.46], 0.85);
        pushCyl(cx, 0, 2.7, 0.20, 6.0, 0.20, 8, [0.34, 0.38, 0.46], 0.85);
      });
      pushBox(0, 5.25, -1.6, 16.2, 0.34, 0.38, [0.30, 0.35, 0.44], 0.88);
      pushBox(0, 5.25, 1.4, 16.2, 0.30, 0.34, [0.30, 0.35, 0.44], 0.88);
      pushCyl(0, 0, -3.1, 0.38, 7.2, 0.38, 8, [0.44, 0.26, 0.15], 0.25);
      [[-4.2, 4.75, -1.6], [0, 4.75, 0.4], [4.2, 4.75, -1.6]].forEach(([lx, ly, lz]) => {
        pushCyl(lx, ly, lz, 0.30, 0.28, 0.30, 8, [0.24, 0.27, 0.32], 0.9);
        pushCyl(lx, ly - 0.14, lz, 0.22, 0.16, 0.22, 8, [1.0, 0.96, 0.80], 0.1, [1.2, 1.0, 0.65]);
      });
    } else if (bgId === 'desert') {
      // ARRAKIS BRUTALIST SIETCH MONOLITHS & AMBER GATEWAY!
      pushBox(-7.4, 2.4, -4.6, 3.2, 6.4, 2.8, [0.60, 0.40, 0.24], 0.1);
      pushBox(7.6, 2.2, -4.8, 3.5, 6.0, 2.6, [0.56, 0.37, 0.22], 0.1);
      pushBox(0, 3.2, -6.1, 6.4, 1.25, 1.9, [0.50, 0.33, 0.20], 0.1);
      [-2.6, 2.6].forEach(px => pushBox(px, 1.5, -6.1, 1.05, 3.4, 1.7, [0.52, 0.34, 0.21], 0.1));
      pushBox(0, 1.35, -6.6, 3.8, 2.7, 0.2, [1.0, 0.72, 0.30], 0.1, [0.85, 0.45, 0.14]);
      pushCyl(-5.6, 0, -2.2, 0.18, 2.2, 0.18, 8, [0.30, 0.34, 0.40], 0.85);
      pushCyl(-5.6, 2.15, -2.2, 0.26, 0.32, 0.26, 8, [0.40, 0.88, 1.0], 0.1, [0.30, 0.95, 1.4]);
      pushBox(5.4, 0.44, -2.0, 1.2, 0.88, 1.0, [0.42, 0.30, 0.22], 0.35);
      pushBox(-7.2, 0.72, 2.3, 1.2, 1.5, 1.0, [0.58, 0.38, 0.22], 0.1);
    } else if (bgId === 'cliff') {
      // MONUMENTAL 3D STEPPED TERRACE & CLASSICAL COLUMNS!
      for (let st = 0; st < 4; st++) {
        pushBox(0, 0.20 + st * 0.34, -4.4 - st * 0.62, 13.4 - st * 0.6, 0.36, 0.68, [0.50, 0.55, 0.64], 0.1);
      }
      [-4.8, -2.4, 2.4, 4.8].forEach(cx => pushCyl(cx, 1.5, -6.6, 0.36, 4.4, 0.36, 8, [0.64, 0.66, 0.74], 0.15));
      pushBox(0, 5.95, -6.6, 11.4, 0.58, 1.1, [0.58, 0.60, 0.68], 0.15);
      pushCyl(-4.5, 0, -1.2, 0.24, 1.55, 0.24, 8, [0.28, 0.26, 0.30], 0.8);
      pushCyl(-4.5, 1.52, -1.2, 0.26, 0.36, 0.26, 8, [1.0, 0.78, 0.30], 0.1, [1.2, 0.65, 0.18]);
      pushBox(6.8, 0.8, -2.4, 2.4, 1.8, 2.0, [0.36, 0.42, 0.50], 0.1);
    } else if (bgId === 'beach') {
      [[-6.4, -2.4], [6.8, -2.6]].forEach(([px, pz]) => {
        pushCyl(px, 0, pz, 0.22, 4.5, 0.22, 8, [0.46, 0.32, 0.20], 0.1);
        pushBox(px, 4.55, pz, 2.4, 0.28, 2.4, [0.18, 0.52, 0.24], 0.1);
      });
      pushCyl(4.6, 0, -1.4, 0.32, 0.45, 0.32, 8, [1.0, 0.70, 0.22], 0.1, [1.3, 0.62, 0.16]);
      pushBox(-4.6, 0.48, -2.2, 1.15, 0.96, 1.15, [0.54, 0.34, 0.18], 0.1);
    } else {
      // DOCK: Bobbing 3D Steamship + Lighthouse + Streetlamp + Pier Pilings!
      const bob = Math.sin(t * 1.2) * 0.09;
      pushCyl(-8.6, 0.2, -11.2, 0.68, 5.4, 0.68, 8, [0.76, 0.78, 0.84], 0.2);
      pushCyl(-8.6, 5.5, -11.2, 0.48, 0.52, 0.48, 8, [1.0, 0.95, 0.72], 0.1, [1.2, 1.0, 0.5]);
      pushBox(4.2, 0.6 + bob, -7.8, 7.6, 1.9, 2.2, [0.14, 0.18, 0.26], 0.45);
      pushBox(4.0, 2.0 + bob, -7.8, 3.8, 1.2, 1.6, [0.24, 0.28, 0.36], 0.25);
      [3.4, 4.7].forEach(fx => pushCyl(fx, 2.6 + bob, -7.8, 0.28, 1.7, 0.28, 8, [0.55, 0.18, 0.18], 0.2));
      [-7.5, -4.2, -1.2, 2.0, 5.2, 8.2].forEach(bx => pushCyl(bx, -0.3, -3.55, 0.24, 1.25, 0.24, 6, [0.36, 0.25, 0.18], 0.2));
      pushCyl(6.8, 0, 2.4, 0.34, 0.85, 0.34, 8, [0.42, 0.28, 0.18], 0.2);
      pushBox(-7.0, 0.46, 2.2, 1.05, 0.92, 1.05, [0.48, 0.32, 0.20], 0.2);
      pushCyl(-5.8, 0, -1.5, 0.11, 3.8, 0.11, 6, [0.20, 0.24, 0.30], 0.9);
      pushCyl(-5.8, 3.72, -1.5, 0.26, 0.36, 0.26, 8, [1.0, 0.92, 0.60], 0.1, [1.2, 0.92, 0.36]);
    }

    quads.sort((a, b) => b.z - a.z);
    return quads;
  }

  function drawQuads(ctx, quads, alpha) {
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      ctx.fillStyle = q.col;
      ctx.beginPath();
      ctx.moveTo(q.p2[0][0], q.p2[0][1]);
      for (let j = 1; j < q.p2.length; j++) ctx.lineTo(q.p2[j][0], q.p2[j][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = q.stroke || q.col;
      ctx.lineWidth = q.stroke ? 0.65 : 0.35;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPerspectiveFloor(ctx, bgId, cam, w, h, alpha) {
    const cols = 10, rows = 6;
    const xMin = -12, xMax = 12, zMin = -4.3, zMax = 6.2;
    const cA = bgId === 'tavern' ? '#241219' : bgId === 'desert' ? '#9e6232' : bgId === 'cliff' ? '#2c3545' : bgId === 'beach' ? '#8c7656' : '#262934';
    const cB = bgId === 'tavern' ? '#180b11' : bgId === 'desert' ? '#8a5328' : bgId === 'cliff' ? '#232b38' : bgId === 'beach' ? '#7d684a' : '#1d202a';
    const seam = bgId === 'tavern' ? 'rgba(230,180,72,0.34)' : bgId === 'ship' ? 'rgba(130,175,220,0.22)' : 'rgba(0,0,0,0.26)';
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let r = 0; r < rows; r++) {
      const z0 = zMin + (r / rows) * (zMax - zMin);
      const z1 = zMin + ((r + 1) / rows) * (zMax - zMin);
      for (let c = 0; c < cols; c++) {
        const x0 = xMin + (c / cols) * (xMax - xMin);
        const x1 = xMin + ((c + 1) / cols) * (xMax - xMin);
        const p0 = projPt(cam, x0, 0, z0, w, h);
        const p1 = projPt(cam, x1, 0, z0, w, h);
        const p2 = projPt(cam, x1, 0, z1, w, h);
        const p3 = projPt(cam, x0, 0, z1, w, h);
        if (!p0 || !p1 || !p2 || !p3) continue;
        ctx.fillStyle = (r + c) % 2 === 0 ? cA : cB;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = seam;
        ctx.lineWidth = 0.4;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSpotlightCone2D(ctx, pTop, pBot, halfW, rgba) {
    if (!pTop || !pBot) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(pTop[0], pTop[1], pBot[0], pBot[1]);
    g.addColorStop(0, rgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(pTop[0] - 3, pTop[1]);
    ctx.lineTo(pTop[0] + 3, pTop[1]);
    ctx.lineTo(pBot[0] + halfW, pBot[1]);
    ctx.lineTo(pBot[0] - halfW, pBot[1]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderScene(ctx, bgPreset, charEntries, timeMs, logW = 320, logH = 148) {
    const bgId = bgPreset || 'dock';
    const t = (timeMs || Date.now()) / 1000;
    const hero = (charEntries && charEntries.length > 0) ? charEntries[charEntries.length - 1] : null;
    const heroNormX = hero ? ((hero.x / logW) * 2 - 1) : 0;
    const targetX = Math.max(-1.6, Math.min(1.6, heroNormX * 1.6));
    camSmoothX += (targetX - camSmoothX) * 0.16;
    const camX = camSmoothX + Math.sin(t * 0.55) * 0.12;
    const camPos = [camX, 3.18 + Math.sin(t * 0.72) * 0.05, 10.65];
    const camTarget = [camX * 0.30, 1.80, -1.1];
    const cam = mkCam(camPos, camTarget, 40, logW / logH);
    const lightCfg = getLightCfg(bgId, t);

    // 1. Sky / Atmospheric Backdrop Gradient
    const sg = ctx.createLinearGradient(0, 0, 0, logH);
    sg.addColorStop(0, lightCfg.skyTop);
    sg.addColorStop(1, lightCfg.skyBot);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, logW, logH);

    // Distant glowing sun/moon projected in 3D!
    if (bgId === 'desert') {
      const sunP = projPt(cam, -3.8, 5.4, -17.5, logW, logH);
      if (sunP) {
        const g = ctx.createRadialGradient(sunP[0], sunP[1], 2, sunP[0], sunP[1], 28);
        g.addColorStop(0, 'rgba(255,244,200,0.95)'); g.addColorStop(0.4, 'rgba(255,172,72,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(sunP[0] - 28, sunP[1] - 28, 56, 56);
      }
    } else if (bgId === 'dock' || bgId === 'cliff') {
      const moonP = projPt(cam, bgId === 'cliff' ? -3.8 : 4.5, 5.2, -15.5, logW, logH);
      if (moonP) {
        const g = ctx.createRadialGradient(moonP[0], moonP[1], 1, moonP[0], moonP[1], 20);
        g.addColorStop(0, 'rgba(235,246,255,0.92)'); g.addColorStop(0.45, 'rgba(130,190,255,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(moonP[0] - 20, moonP[1] - 20, 40, 40);
      }
    }

    // 2. PASS 1: REAL-TIME PLANAR MIRROR REFLECTION (under glossy floor!)
    if (lightCfg.reflective) {
      const mirQuads = buildSceneQuads(bgId, t, cam, lightCfg, logW, logH, true);
      drawQuads(ctx, mirQuads, 0.36);
    }

    // 3. PASS 2: 3D PERSPECTIVE-TILED PBR FLOOR
    drawPerspectiveFloor(ctx, bgId, cam, logW, logH, lightCfg.reflective ? 0.72 : 1.0);

    // 4. PASS 3: FULL 3D ENCLOSING ARCHITECTURE (Z-SORTED!)
    const quads = buildSceneQuads(bgId, t, cam, lightCfg, logW, logH, false);
    drawQuads(ctx, quads, 1.0);

    // Neon CLUB CALAVERA 3D projected label in tavern
    if (bgId === 'tavern') {
      const np = projPt(cam, 0, 4.28, -3.84, logW, logH);
      if (np) {
        ctx.save();
        ctx.font = 'bold 6.2px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = '#ff3b7f'; ctx.shadowBlur = 7;
        ctx.fillStyle = '#fff0f5';
        ctx.fillText('CLUB CALAVERA', np[0], np[1]);
        ctx.restore();
      }
    }

    // 5. PASS 4: 3D CHARACTERS + DYNAMIC HERO FOLLOW-SPOT POOL
    const sortedChars = (charEntries || []).slice().sort((a, b) => a.y - b.y);
    if (hero) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pg = ctx.createRadialGradient(hero.x, hero.y, 1, hero.x, hero.y, 26);
      pg.addColorStop(0, bgId === 'desert' ? 'rgba(255,195,105,0.26)' : 'rgba(130,210,255,0.24)');
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.fillRect(hero.x - 26, hero.y - 10, 52, 20);
      ctx.restore();
    }
    sortedChars.forEach(ch => {
      const s = ch.scale || (0.62 + Math.max(0, Math.min(1, (ch.y - 96) / 48)) * 0.42);
      drawGrim3dCharacter(ctx, ch.x, ch.y, s, ch.yaw, ch.walkFrame, ch.talking, ch.cfg, timeMs, bgId);
    });

    // 6. PASS 5: VOLUMETRIC 3D SPOTLIGHT CONES & ATMOSPHERIC GLOW!
    if (bgId === 'tavern') {
      const sw = Math.sin(t * 0.65) * 1.4;
      drawSpotlightCone2D(ctx, projPt(cam, -3.6, 5.4, -0.4, logW, logH), projPt(cam, -2.2 + sw, 0, 1.0, logW, logH), 34, 'rgba(255,205,112,0.22)');
      drawSpotlightCone2D(ctx, projPt(cam, 3.6, 5.4, -0.4, logW, logH), projPt(cam, 2.2 - sw, 0, 1.0, logW, logH), 34, 'rgba(255,86,150,0.20)');
    } else if (bgId === 'ship') {
      [-4.2, 0, 4.2].forEach((lx, i) => {
        drawSpotlightCone2D(ctx, projPt(cam, lx, 4.65, i === 1 ? 0.4 : -1.6, logW, logH), projPt(cam, lx, 0, i === 1 ? 0.8 : -0.8, logW, logH), 36, i === 1 ? 'rgba(165,220,255,0.26)' : 'rgba(255,216,122,0.22)');
      });
    } else if (bgId === 'dock') {
      drawSpotlightCone2D(ctx, projPt(cam, -5.8, 3.85, -1.5, logW, logH), projPt(cam, -5.8, 0, -0.8, logW, logH), 36, 'rgba(255,212,115,0.25)');
      const sw = Math.sin(t * 0.48) * 3.5;
      drawSpotlightCone2D(ctx, projPt(cam, -8.6, 5.7, -11.2, logW, logH), projPt(cam, 1.5 + sw, 1.0, -5.0, logW, logH), 26, 'rgba(235,244,195,0.18)');
    } else if (bgId === 'desert') {
      drawSpotlightCone2D(ctx, projPt(cam, -3.5, 5.6, -8.0, logW, logH), projPt(cam, 1.5, 0, 0.5, logW, logH), 48, 'rgba(255,198,108,0.18)');
    } else if (bgId === 'cliff') {
      drawSpotlightCone2D(ctx, projPt(cam, -3.6, 5.2, -10.0, logW, logH), projPt(cam, 0.5, 0, 0.5, logW, logH), 44, 'rgba(145,205,255,0.17)');
    }
  }

  function renderCharactersOverlay(ctx, charEntries, timeMs, logW = 320, logH = 148, lightMood = 'desert') {
    const sortedChars = (charEntries || []).slice().sort((a, b) => a.y - b.y);
    const hero = sortedChars[sortedChars.length - 1];
    if (hero) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(hero.x, hero.y - 16, 2, hero.x, hero.y - 16, 46);
      g.addColorStop(0, lightMood === 'desert' ? 'rgba(255,186,92,0.22)' : 'rgba(120,205,255,0.20)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(hero.x - 46, hero.y - 62, 92, 72);
      ctx.restore();
    }
    sortedChars.forEach(ch => {
      const s = ch.scale || (0.62 + Math.max(0, Math.min(1, (ch.y - 96) / 48)) * 0.42);
      drawGrim3dCharacter(ctx, ch.x, ch.y, s, ch.yaw, ch.walkFrame, ch.talking, ch.cfg, timeMs, lightMood || 'desert');
    });
  }

  return { renderScene, renderCharactersOverlay };
}

const HM_SOFT3D = createHappyMonkeySoft3DEngine();
