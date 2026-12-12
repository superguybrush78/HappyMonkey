/**
 * HappyMonkey — Décors style Grim Fandango 2.5D.
 * Fichier : js/render/backgrounds/grim-25d.js
 */

function drawGrim25dBackground(ctx, bgId, timeMs) {
  const t = (timeMs || 0) / 1000;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (bgId === 'tavern') {
    // === CLUB CALAVERA — CINEMATIC RUBACAVA JAZZ LOUNGE ===
    const wallG = ctx.createRadialGradient(160, 52, 12, 160, 62, 195);
    wallG.addColorStop(0, '#3d1920');
    wallG.addColorStop(0.55, '#1d0b10');
    wallG.addColorStop(1, '#090305');
    ctx.fillStyle = wallG;
    ctx.fillRect(0, 0, 320, 106);

    // Recessed mahogany wall panels & warm brass sconce pools
    for (let px = 38; px <= 262; px += 36) {
      ctx.fillStyle = 'rgba(10,3,5,0.42)';
      ctx.fillRect(px, 12, 26, 86);
      ctx.strokeStyle = 'rgba(217,155,38,0.22)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(px + 1, 13, 24, 84);
    }

    // Backlit Art Déco sunburst dome & warm golden mirror alcove behind the bar
    const alcoveG = ctx.createRadialGradient(160, 82, 8, 160, 74, 86);
    alcoveG.addColorStop(0, 'rgba(255,198,92,0.52)');
    alcoveG.addColorStop(0.45, 'rgba(180,83,9,0.24)');
    alcoveG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = alcoveG;
    ctx.fillRect(72, 10, 176, 94);

    ctx.strokeStyle = 'rgba(245,197,66,0.26)';
    ctx.lineWidth = 0.75;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(160, 96); ctx.lineTo(160 + i * 24, 14); ctx.stroke();
    }
    [36, 54, 72].forEach((r, idx) => {
      ctx.strokeStyle = idx === 2 ? 'rgba(245,197,66,0.55)' : 'rgba(217,155,38,0.28)';
      ctx.lineWidth = idx === 2 ? 1.4 : 0.8;
      ctx.beginPath(); ctx.arc(160, 96, r, Math.PI, 0); ctx.stroke();
    });

    // Backlit Liquor Shelves with Realistic Glass Bottles & Specular Highlights
    [52, 65].forEach(sy => {
      ctx.fillStyle = '#240f12';
      ctx.fillRect(92, sy, 136, 2.5);
      ctx.fillStyle = 'rgba(255,215,120,0.28)';
      ctx.fillRect(92, sy, 136, 0.7);
    });
    const bCols = ['rgba(180,83,9,0.88)', 'rgba(21,128,61,0.82)', 'rgba(136,19,55,0.88)', 'rgba(202,138,4,0.86)', 'rgba(14,116,144,0.80)', 'rgba(124,45,18,0.90)', 'rgba(161,98,7,0.85)', 'rgba(153,27,27,0.88)'];
    for (let i = 0; i < 14; i++) {
      const bx = 98 + i * 9.2;
      const by = i % 2 === 0 ? 41 : 54;
      const bh = 10 + (i % 3);
      const col = bCols[i % bCols.length];
      // Subtle warm glass halo behind bottle
      ctx.fillStyle = 'rgba(255,210,120,0.12)';
      ctx.fillRect(bx - 0.8, by + 2, 6, bh - 1);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(bx, by + 3, 4.4, bh - 3, 1.2); ctx.fill();
      ctx.fillRect(bx + 1.4, by, 1.6, 3.5);
      // Cork / gold foil neck & glass specular streak
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bx + 1.4, by, 1.6, 1.1);
      ctx.fillStyle = 'rgba(255,250,235,0.52)';
      ctx.fillRect(bx + 0.8, by + 4, 0.7, bh - 5);
      // Subtle paper label
      ctx.fillStyle = 'rgba(245,235,210,0.45)';
      ctx.fillRect(bx + 0.6, by + 5.5, 3.2, 2.2);
    }

    // Sleek Lacquered Mahogany Art Déco Bar Counter with Brass Trim & Reflection
    const barG = ctx.createLinearGradient(0, 74, 0, 104);
    barG.addColorStop(0, '#4a1d22');
    barG.addColorStop(0.25, '#2b0f13');
    barG.addColorStop(1, '#120608');
    ctx.fillStyle = barG;
    ctx.beginPath(); ctx.roundRect(82, 74, 156, 30, [3, 3, 0, 0]); ctx.fill();
    // Fluted vertical bar wood ribs
    ctx.strokeStyle = 'rgba(245,197,66,0.16)'; ctx.lineWidth = 0.7;
    for (let rx = 88; rx < 236; rx += 8) {
      ctx.beginPath(); ctx.moveTo(rx, 77); ctx.lineTo(rx, 103); ctx.stroke();
    }
    // Glossy polished bar top & brass footrail
    const topG = ctx.createLinearGradient(80, 72, 240, 76);
    topG.addColorStop(0, '#78350f'); topG.addColorStop(0.5, '#fbbf24'); topG.addColorStop(1, '#78350f');
    ctx.fillStyle = topG;
    ctx.fillRect(79, 72, 162, 3);
    ctx.strokeStyle = '#d99b26'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(84, 101); ctx.lineTo(236, 101); ctx.stroke();

    // Art Déco Red Leather & Brass Barstools tucked along the counter
    [102, 128, 214].forEach(sx => {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(sx, 105, 5.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b48224'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(sx, 87); ctx.lineTo(sx, 104.5); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx, 104, 4.4, 1.3, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx, 97, 3.6, 1.0, 0, 0, Math.PI * 2); ctx.stroke();
      const stG = ctx.createLinearGradient(sx - 5, 84, sx + 5, 89);
      stG.addColorStop(0, '#991b2e'); stG.addColorStop(0.5, '#dc2626'); stG.addColorStop(1, '#450a14');
      ctx.fillStyle = stG;
      ctx.beginPath(); ctx.roundRect(sx - 5.2, 84.5, 10.4, 3.6, 1.8); ctx.fill();
    });

    // Draped Crimson Velvet Stage Curtains (Left & Right with 3D Cylindrical Fold Shading)
    [0, 1].forEach(side => {
      const baseX = side === 0 ? 0 : 276;
      for (let f = 0; f < 5; f++) {
        const fx = baseX + f * 9;
        const foldG = ctx.createLinearGradient(fx, 0, fx + 9, 0);
        foldG.addColorStop(0, '#1f050a');
        foldG.addColorStop(0.38, '#6e1423');
        foldG.addColorStop(0.62, '#991b2e');
        foldG.addColorStop(1, '#170408');
        ctx.fillStyle = foldG;
        ctx.beginPath();
        ctx.moveTo(fx, 0); ctx.lineTo(fx + 9.2, 0);
        ctx.quadraticCurveTo(fx + 9.2 + (side === 0 ? -1.5 : 1.5), 55, fx + 9.2, 106);
        ctx.lineTo(fx, 106); ctx.closePath(); ctx.fill();
      }
      // Golden tie-back cord & Art Déco brass wall sconce
      const sx = side === 0 ? 48 : 272;
      const sg = ctx.createRadialGradient(sx, 44, 1, sx, 44, 24);
      sg.addColorStop(0, 'rgba(255,236,160,0.85)'); sg.addColorStop(0.4, 'rgba(245,158,11,0.22)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.fillRect(sx - 24, 20, 48, 48);
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.ellipse(sx, 44, 2.2, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    });

    // Glowing Multi-Layer Neon "CLUB CALAVERA" Sign with Bloom
    const neonPulse = 0.9 + 0.1 * Math.sin(t * 5.2);
    const nBloom = ctx.createRadialGradient(160, 21, 6, 160, 21, 56);
    nBloom.addColorStop(0, `rgba(244,63,94,${(0.32 * neonPulse).toFixed(2)})`);
    nBloom.addColorStop(1, 'rgba(244,63,94,0)');
    ctx.fillStyle = nBloom; ctx.fillRect(98, 0, 124, 48);
    ctx.strokeStyle = `rgba(251,113,133,${(0.95 * neonPulse).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(112, 12, 96, 17, 3); ctx.stroke();
    ctx.fillStyle = '#ffe4e6';
    ctx.font = 'bold 7.6px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('CLUB CALAVERA', 160, 23);

    // Glossy Reflective Black & Amber Marble Perspective Floor
    const flG = ctx.createLinearGradient(0, 102, 0, 148);
    flG.addColorStop(0, '#241016');
    flG.addColorStop(0.45, '#17090e');
    flG.addColorStop(1, '#090305');
    ctx.fillStyle = flG; ctx.fillRect(0, 102, 320, 46);
    // Subtle reflected warm glow of the bar & neon on the polished floor
    const refG = ctx.createRadialGradient(160, 106, 8, 160, 118, 95);
    refG.addColorStop(0, 'rgba(251,191,36,0.22)');
    refG.addColorStop(0.5, 'rgba(244,63,94,0.10)');
    refG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refG; ctx.fillRect(40, 102, 240, 46);
    // Perspective marble tile joints with specular sheen
    ctx.strokeStyle = 'rgba(245,197,66,0.18)'; ctx.lineWidth = 0.6;
    for (let i = -5; i <= 13; i++) {
      ctx.beginPath(); ctx.moveTo(160 + (i - 4) * 24, 102); ctx.lineTo(160 + (i - 4) * 64, 148); ctx.stroke();
    }
    [106, 112, 120, 130, 142].forEach(y => {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(320, y); ctx.stroke();
    });

    // Intimate Art Déco Candlelit Café Tables flanking left & right edges
    [54, 266].forEach(tx => {
      const flick = 0.88 + 0.12 * Math.sin(t * 7.5 + tx);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(tx, 117, 13, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3b161b'; ctx.fillRect(tx - 1.3, 97, 2.6, 20);
      ctx.fillStyle = '#b48224'; ctx.beginPath(); ctx.ellipse(tx, 116.5, 6.2, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      const tbG = ctx.createRadialGradient(tx, 96, 1, tx, 97, 13);
      tbG.addColorStop(0, '#5a2129'); tbG.addColorStop(1, '#1d080c');
      ctx.fillStyle = tbG;
      ctx.beginPath(); ctx.ellipse(tx, 97, 13.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(245,197,66,0.55)'; ctx.lineWidth = 0.7; ctx.stroke();
      // Glowing Amber Art Déco Table Lamp
      const lg = ctx.createRadialGradient(tx, 92, 0.8, tx, 93, 18);
      lg.addColorStop(0, `rgba(255,232,150,${(0.65 * flick).toFixed(2)})`);
      lg.addColorStop(0.45, `rgba(245,158,11,${(0.20 * flick).toFixed(2)})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.fillRect(tx - 18, 75, 36, 36);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.roundRect(tx - 2.2, 89.5, 4.4, 5.5, 1.5); ctx.fill();
      ctx.fillStyle = '#d99b26'; ctx.fillRect(tx - 1.5, 95, 3, 1.8);
    });
  } else if (bgId === 'dock') {
    // === PORT DE RUBACAVA — ATMOSPHERIC NOIR HARBOR ===
    const sky = ctx.createLinearGradient(0, 0, 0, 88);
    sky.addColorStop(0, '#040812');
    sky.addColorStop(0.45, '#0b182c');
    sky.addColorStop(0.85, '#162d47');
    sky.addColorStop(1, '#233f59');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 92);

    // Sweeping Lighthouse Searchlight Cone across the foggy night sky
    const sweep = Math.sin(t * 0.45) * 0.45;
    ctx.save();
    ctx.translate(28, 32);
    ctx.rotate(-0.18 + sweep);
    const lhG = ctx.createLinearGradient(0, 0, 240, 0);
    lhG.addColorStop(0, 'rgba(255,244,196,0.34)');
    lhG.addColorStop(0.5, 'rgba(186,230,253,0.10)');
    lhG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lhG;
    ctx.beginPath(); ctx.moveTo(0, -1.5); ctx.lineTo(240, -24); ctx.lineTo(240, 24); ctx.lineTo(0, 1.5); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Atmospheric Moon with realistic layered scattering & subtle craters
    const mg = ctx.createRadialGradient(246, 26, 5, 246, 26, 58);
    mg.addColorStop(0, 'rgba(255,251,232,0.98)');
    mg.addColorStop(0.26, 'rgba(226,232,240,0.34)');
    mg.addColorStop(0.65, 'rgba(56,189,248,0.09)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(184, 0, 126, 86);
    ctx.fillStyle = '#fef9e7'; ctx.beginPath(); ctx.arc(246, 26, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(148,163,184,0.28)';
    ctx.beginPath(); ctx.arc(242, 23, 3.6, 0, Math.PI * 2); ctx.arc(250, 30, 2.4, 0, Math.PI * 2); ctx.fill();

    // Distant Misty Art Déco Harbor Skyline (2 depth planes for aerial perspective)
    ctx.fillStyle = '#0c1b2e';
    ctx.fillRect(60, 48, 22, 34); ctx.fillRect(88, 38, 18, 44); ctx.fillRect(136, 54, 30, 28);
    ctx.fillStyle = '#07111f';
    ctx.fillRect(8, 22, 38, 66); ctx.fillRect(16, 12, 22, 12); ctx.fillRect(24, 4, 6, 9);
    ctx.fillRect(50, 42, 26, 46);
    // Lit warm Art Déco harbor windows
    ctx.fillStyle = 'rgba(251,191,36,0.75)';
    for (let wy = 28; wy < 80; wy += 8) {
      ctx.fillRect(14, wy, 3.5, 4.5); ctx.fillRect(24, wy, 3.5, 4.5); ctx.fillRect(34, wy, 3.5, 4.5);
    }

    // Moored Shadowy Steamship / Galleon with glowing warm portholes
    ctx.save();
    ctx.translate(206, 76 + Math.sin(t * 1.1) * 0.7);
    ctx.fillStyle = '#070d18';
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(38, -2); ctx.lineTo(30, 10); ctx.lineTo(-30, 10); ctx.closePath(); ctx.fill();
    ctx.fillRect(-14, -14, 28, 14); ctx.fillRect(-6, -24, 6, 11); ctx.fillRect(5, -22, 5, 9);
    ctx.fillStyle = '#fde047';
    [-22, -12, -2, 8, 18].forEach(px => { ctx.beginPath(); ctx.arc(px, 4, 1.3, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();

    // Dark Rippled Ocean Water with Broken Silver Moonlight Reflections
    const seaG = ctx.createLinearGradient(0, 76, 0, 108);
    seaG.addColorStop(0, '#091829'); seaG.addColorStop(0.5, '#0f2940'); seaG.addColorStop(1, '#06111e');
    ctx.fillStyle = seaG; ctx.fillRect(0, 76, 320, 32);
    for (let r = 0; r < 11; r++) {
      const ry = 79 + r * 2.5;
      const w = 10 + r * 2.8 + Math.sin(t * 2 + r) * 3;
      ctx.fillStyle = `rgba(226,232,240,${(0.14 + 0.14 * Math.sin(t * 2.4 + r * 1.5)).toFixed(2)})`;
      ctx.fillRect(246 - w / 2 + Math.sin(t + r) * 2, ry, w, 1.1);
    }

    // Drifting Volumetric Harbor Mist
    for (let f = 0; f < 4; f++) {
      const fx = ((f * 95 + t * 4.5) % 380) - 30;
      const fg = ctx.createRadialGradient(fx, 92, 6, fx, 92, 58);
      fg.addColorStop(0, 'rgba(148,163,184,0.18)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg; ctx.fillRect(fx - 58, 52, 116, 68);
    }

    // Wet Timber Perspective Pier with Moonlit Specular Puddle Sheen
    const pierG = ctx.createLinearGradient(0, 102, 0, 148);
    pierG.addColorStop(0, '#2a221f'); pierG.addColorStop(0.5, '#1c181a'); pierG.addColorStop(1, '#0d0c10');
    ctx.fillStyle = pierG; ctx.fillRect(0, 102, 320, 46);
    // Wet specular moonlight reflection on the pier boards
    const wetG = ctx.createRadialGradient(132, 118, 6, 132, 122, 82);
    wetG.addColorStop(0, 'rgba(255,212,112,0.24)');
    wetG.addColorStop(0.6, 'rgba(56,189,248,0.08)');
    wetG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wetG; ctx.fillRect(36, 102, 200, 46);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 0.85;
    for (let i = -5; i <= 13; i++) {
      ctx.beginPath(); ctx.moveTo(160 + (i - 4) * 22, 102); ctx.lineTo(160 + (i - 4) * 58, 148); ctx.stroke();
    }
    [107, 114, 122, 132, 143].forEach(y => {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(320, y); ctx.stroke();
    });

    // Wrought-Iron Streetlamp with Dense Volumetric Fog Halo
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(114, 105); ctx.lineTo(114, 42); ctx.quadraticCurveTo(114, 34, 128, 38); ctx.stroke();
    const lampG = ctx.createRadialGradient(128, 42, 2, 128, 42, 42);
    lampG.addColorStop(0, 'rgba(255,244,184,0.95)');
    lampG.addColorStop(0.3, 'rgba(251,191,36,0.32)');
    lampG.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = lampG; ctx.fillRect(84, 0, 88, 92);
    ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.arc(128, 42, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // === CLIFF / BEACH / SHIP — ATMOSPHERIC CINEMATIC 2.5D ===
    const palMap = {
      cliff:  { s0: '#070918', s1: '#1b1636', f0: '#211c33', f1: '#0c0a14', glow: 'rgba(45,212,191,0.22)', acc: '#f59e0b' },
      desert: { s0: '#241008', s1: '#7c3818', f0: '#9a5a2a', f1: '#3b1f10', glow: 'rgba(255,186,78,0.38)', acc: '#f59e0b' },
      beach:  { s0: '#160d1c', s1: '#4a2626', f0: '#5e3d28', f1: '#21130e', glow: 'rgba(251,191,36,0.26)', acc: '#fb923c' },
      ship:   { s0: '#040814', s1: '#10243d', f0: '#302018', f1: '#120b08', glow: 'rgba(251,191,36,0.20)', acc: '#d97706' }
    };
    const p = palMap[bgId] || palMap.cliff;
    const sky = ctx.createLinearGradient(0, 0, 0, 104);
    sky.addColorStop(0, p.s0); sky.addColorStop(1, p.s1);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 106);

    // Atmospheric moon / sunset scattering
    const orbG = ctx.createRadialGradient(160, 48, 8, 160, 56, 110);
    orbG.addColorStop(0, p.glow); orbG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbG; ctx.fillRect(40, 0, 240, 108);

    // Layered mountain/monument silhouettes with depth fog
    ctx.fillStyle = 'rgba(10,8,20,0.55)';
    ctx.beginPath(); ctx.moveTo(0, 104); ctx.quadraticCurveTo(80, 52, 160, 74); ctx.quadraticCurveTo(240, 46, 320, 104); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0e0b1a'; ctx.strokeStyle = p.acc; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(126, 104); ctx.lineTo(140, 28); ctx.lineTo(160, 14); ctx.lineTo(180, 28); ctx.lineTo(194, 104); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Textured perspective ground with reflective sheen
    const fl = ctx.createLinearGradient(0, 102, 0, 148);
    fl.addColorStop(0, p.f0); fl.addColorStop(1, p.f1);
    ctx.fillStyle = fl; ctx.fillRect(0, 102, 320, 46);
    ctx.strokeStyle = 'rgba(255,215,120,0.14)'; ctx.lineWidth = 0.6;
    for (let i = -4; i <= 12; i++) {
      ctx.beginPath(); ctx.moveTo(160 + (i - 4) * 26, 102); ctx.lineTo(160 + (i - 4) * 62, 148); ctx.stroke();
    }
  }

  // Dramatic Volumetric Light Shafts + Drifting Dust Motes (All Noir Scenes)
  ctx.save();
  const beam1 = ctx.createLinearGradient(52, 0, 168, 148);
  beam1.addColorStop(0, 'rgba(255,232,168,0.17)');
  beam1.addColorStop(0.55, 'rgba(255,205,115,0.06)');
  beam1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam1;
  ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(108, 0); ctx.lineTo(208, 148); ctx.lineTo(94, 148); ctx.closePath(); ctx.fill();

  const beam2 = ctx.createLinearGradient(256, 0, 188, 148);
  beam2.addColorStop(0, 'rgba(56,189,248,0.12)');
  beam2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam2;
  ctx.beginPath(); ctx.moveTo(232, 0); ctx.lineTo(282, 0); ctx.lineTo(222, 148); ctx.lineTo(156, 148); ctx.closePath(); ctx.fill();

  for (let m = 0; m < 16; m++) {
    const mx = 52 + ((m * 27 + t * 3.5) % 210);
    const my = 16 + ((m * 19 + Math.sin(t * 0.8 + m) * 12) % 116);
    ctx.fillStyle = `rgba(255,238,180,${(0.18 + 0.28 * Math.sin(t * 2 + m)).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(mx, my, 0.75, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Cinematic Edge Vignette
  const vig = ctx.createRadialGradient(160, 72, 62, 160, 74, 192);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.7, 'rgba(0,0,0,0.18)');
  vig.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, 320, 148);
  ctx.restore();
}
