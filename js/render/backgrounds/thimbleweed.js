/**
 * HappyMonkey — Décors style Thimbleweed Park.
 * Fichier : js/render/backgrounds/thimbleweed.js
 */

// =========================================================================
// THIMBLEWEED PARK NEO-PIXEL ENGINE (1987 CRISP PIXEL ART + 2017 DYNAMIC LIGHTING)
// =========================================================================
function drawThimbleweedBackground(ctx, bgPreset, timeMs) {
  const t = (timeMs || Date.now()) / 1000;
  const bg = bgPreset || 'dock';
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const drawDitherBand = (y, h, cA, cB) => {
    px(0, y, 320, h, cA);
    ctx.fillStyle = cB;
    for (let yy = y; yy < y + h; yy += 2) {
      const off = (yy % 4 === 0) ? 0 : 2;
      for (let xx = off; xx < 320; xx += 4) ctx.fillRect(xx, yy, 2, 1);
    }
  };
  const drawPine = (cx, baseY, h, col) => {
    ctx.fillStyle = col;
    for (let i = 0; i < h; i += 2) {
      const w = Math.max(2, Math.round((i / h) * (h * 0.58)) + ((i % 6 === 0) ? 2 : 0));
      ctx.fillRect(Math.round(cx - w / 2), Math.round(baseY - h + i), w, 2);
    }
  };
  const drawGlow = (x, y, r, rgba0, rgba1) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rgba0);
    g.addColorStop(0.5, rgba1);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  };
  const drawLightCone = (x0, y0, x1, y1, halfW, rgbaTop) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, rgbaTop);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - 3, y0);
    ctx.lineTo(x0 + 3, y0);
    ctx.lineTo(x1 + halfW, y1);
    ctx.lineTo(x1 - halfW, y1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  ctx.save();
  const flick = (Math.sin(t * 24) * Math.sin(t * 7.3) > 0.72) ? 0.55 : 1.0;

  if (bg === 'tavern') {
    // EDMUND HOTEL LOUNGE / QUICKIE PAL NEON DINER (Thimbleweed Park signature!)
    px(0, 0, 320, 96, '#0c1622');
    // Retro Teal Striped Pixel Wallpaper
    for (let x = 0; x < 320; x += 8) px(x, 0, 4, 88, '#101f2f');
    // Dark Mahogany Wainscoting
    px(0, 62, 320, 32, '#1d1420');
    px(0, 61, 320, 2, '#3d2838');

    // Back Diner Window looking out at midnight Pacific NW pines
    px(16, 16, 66, 42, '#070d18');
    px(15, 15, 68, 2, '#3b4a5e'); px(15, 58, 68, 2, '#3b4a5e');
    px(15, 15, 2, 45, '#3b4a5e'); px(81, 15, 2, 45, '#3b4a5e');
    px(48, 16, 2, 42, '#2a3748');
    drawPine(28, 56, 24, '#0c1c26'); drawPine(64, 56, 28, '#0c1c26');
    px(68, 22, 2, 2, '#d8f4ff'); px(26, 24, 1, 1, '#9fd6ff');

    // Vintage Glowing Pixel Jukebox on right
    px(252, 34, 34, 58, '#1b1128');
    px(254, 32, 30, 6, '#e04f8a');
    px(254, 38, 30, 22, '#102438');
    for (let i = 0; i < 6; i++) {
      const bh = 4 + Math.round((Math.sin(t * 6 + i * 1.4) * 0.5 + 0.5) * 12);
      px(257 + i * 4, 58 - bh, 3, bh, i % 2 === 0 ? '#3ef0d0' : '#ff5ea8');
    }
    px(256, 66, 26, 18, '#2d1c3c');
    for (let y = 68; y < 82; y += 3) px(258, y, 22, 1, '#f7c954');

    // Back Bar Counter & Pixel Liquor Shelves
    px(94, 42, 142, 4, '#2d1d2c');
    px(94, 56, 142, 4, '#2d1d2c');
    const bCols = ['#ff5a7a', '#3ae8b0', '#f7c948', '#4cb8ff', '#d66bff', '#ff8c42'];
    for (let i = 0; i < 12; i++) {
      const bx = 100 + i * 11;
      px(bx, 34 + (i % 2), 4, 8 - (i % 2), bCols[i % bCols.length]);
      px(bx + 1, 32 + (i % 2), 2, 2, '#e2e8f0');
      px(bx + 2, 48, 4, 8, bCols[(i + 3) % bCols.length]);
    }
    // Flickering Pixel Neon Sign "DINER • OPEN"
    px(114, 10, 100, 18, '#070912');
    ctx.strokeStyle = flick > 0.7 ? '#ff4da6' : '#8a2356';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(114.5, 10.5, 99, 17);
    ctx.font = 'bold 7.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = flick > 0.7 ? '#ff94cc' : '#963b69';
    ctx.fillText('EDMUND DINER', 164, 21.5);

    // Counter & Red Vinyl Diner Stools
    px(88, 66, 154, 26, '#26182a');
    px(86, 64, 158, 4, '#4fd1c5');
    px(86, 68, 158, 2, '#1f5e66');
    [106, 134, 162, 190, 218].forEach(sx => {
      px(sx - 1, 80, 3, 14, '#94a3b8');
      px(sx - 4, 92, 9, 2, '#64748b');
      px(sx - 5, 76, 11, 5, '#d9264c');
      px(sx - 4, 76, 9, 2, '#ff6b8b');
    });

    // Classic Black & Cream Pixel Checkered Diner Floor!
    for (let row = 0; row < 11; row++) {
      const y = 92 + row * 5;
      const tileW = 10 + row * 1.4;
      const shift = Math.round((row * 5) % tileW);
      for (let col = -2; col < 34; col++) {
        const x = Math.round(col * tileW - shift);
        const isLight = (row + col) % 2 === 0;
        px(x, y, Math.ceil(tileW), 5, isLight ? '#233142' : '#0f1621');
      }
    }
    // Subtle neon reflection streaks on checkered floor
    px(122, 98, 82, 4, 'rgba(255, 77, 166, 0.14)');
    px(252, 96, 34, 16, 'rgba(62, 240, 208, 0.12)');

    // Hanging Retro Pendant Lamps (pixel cords + domes)
    [104, 216].forEach(lx => {
      px(lx, 0, 1, 16, '#475569');
      px(lx - 6, 16, 13, 4, '#1e3a4c');
      px(lx - 4, 20, 9, 2, '#ffe896');
      drawLightCone(lx, 21, lx, 126, 44, 'rgba(255, 216, 112, 0.22)');
      drawGlow(lx, 21, 22, 'rgba(255, 232, 140, 0.45)', 'rgba(255, 176, 66, 0.14)');
    });
    drawGlow(164, 19, 44, `rgba(255, 77, 166, ${0.34 * flick})`, `rgba(255, 42, 132, ${0.12 * flick})`);
    drawGlow(269, 50, 34, 'rgba(62, 240, 208, 0.28)', 'rgba(255, 94, 168, 0.10)');

  } else if (bg === 'cliff') {
    // THIMBLEWEED RIDGE / COUNTY OVERLOOK (Twin Peaks Pines + Radio Tower!)
    px(0, 0, 320, 32, '#060a18');
    drawDitherBand(32, 18, '#0a1428', '#11223d');
    drawDitherBand(50, 18, '#142a46', '#1e3c5a');
    px(0, 68, 320, 26, '#1a364e');
    // Pixel Stars & Crescent Moon
    [[22,12],[54,18],[92,9],[138,22],[184,11],[236,16],[288,10],[302,26],[164,28]].forEach(([sx, sy], i) => {
      if (Math.sin(t * 2.5 + i * 1.9) > -0.4) px(sx, sy, 1, 1, '#e0f2fe');
    });
    px(248, 14, 10, 10, '#f8fafc'); px(251, 13, 8, 8, '#060a18');
    // Distant Jagged Mountain Ridge + Blinking Radio Tower!
    for (let x = 0; x < 320; x += 2) {
      const mh = 18 + Math.round(Math.sin(x * 0.032) * 10 + Math.cos(x * 0.075) * 6);
      px(x, 86 - mh, 2, mh, '#0b1826');
    }
    // Radio Tower Silhouette + Blinking Red Beacon
    px(210, 26, 2, 48, '#1e293b');
    px(206, 44, 10, 1, '#1e293b'); px(204, 58, 14, 1, '#1e293b');
    const redBlink = Math.sin(t * 3.8) > 0;
    px(210, 24, 2, 2, redBlink ? '#ff2a4a' : '#551220');
    if (redBlink) drawGlow(211, 25, 16, 'rgba(255, 42, 74, 0.55)', 'rgba(255, 42, 74, 0.14)');
    // Towering Pacific NW Pine Forest Silhouettes
    [14, 34, 52, 74, 262, 282, 304].forEach((tx, i) => drawPine(tx, 96, 36 + (i % 3) * 14, '#07121b'));
    // Weathered Pixel Stone Overlook Floor & Guardrail
    px(0, 92, 320, 56, '#1b2634');
    for (let y = 94; y < 148; y += 6) {
      px(0, y, 320, 1, '#121a24');
      for (let x = (y % 12) * 2; x < 320; x += 24) px(x, y, 1, 6, '#121a24');
    }
    for (let x = 20; x < 300; x += 26) px(x, 82, 3, 12, '#334155');
    px(14, 84, 292, 2, '#475569');
    // Warm Pixel Campfire / Brazier on left
    px(48, 92, 12, 5, '#3b2416');
    const fh = 5 + Math.round(Math.sin(t * 14) * 2);
    px(51, 92 - fh, 6, fh, '#ff7b24'); px(52, 92 - fh + 2, 4, fh - 2, '#ffe066');
    drawGlow(54, 88, 52, 'rgba(255, 142, 42, 0.45)', 'rgba(255, 86, 24, 0.14)');
    drawLightCone(252, 18, 160, 138, 68, 'rgba(130, 210, 255, 0.10)');

  } else if (bg === 'desert') {
    // COUNTY HIGHWAY / DESERT OUTSKIRTS AT DUSK (Neon Roadside + Power Lines!)
    px(0, 0, 320, 24, '#140b24');
    drawDitherBand(24, 18, '#281338', '#451c47');
    drawDitherBand(42, 20, '#6b2848', '#a3423e');
    drawDitherBand(62, 16, '#c76138', '#df8c46');
    // Pixel Mesas on Horizon
    px(0, 68, 72, 22, '#3b1d2c'); px(14, 60, 44, 10, '#3b1d2c');
    px(214, 66, 106, 24, '#361a29'); px(236, 56, 62, 12, '#361a29');
    // Roadside Wooden Telegraph Poles & Sagging Pixel Wires
    [46, 148, 256].forEach(pxX => {
      px(pxX, 38, 3, 52, '#241420');
      px(pxX - 7, 42, 17, 2, '#241420');
    });
    ctx.strokeStyle = 'rgba(30, 16, 28, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 46); ctx.quadraticCurveTo(23, 52, 46, 43);
    ctx.quadraticCurveTo(97, 53, 148, 43);
    ctx.quadraticCurveTo(202, 53, 256, 43);
    ctx.quadraticCurveTo(288, 51, 320, 45);
    ctx.stroke();
    // Cracked Desert Sand & Dusk Highway Floor
    px(0, 88, 320, 60, '#593228');
    for (let y = 90; y < 148; y += 4) px(0, y, 320, 1, y % 8 === 0 ? '#6e3f30' : '#4a2921');
    // Glowing Blue Roadside Motel / Beacon Arrow Sign
    px(38, 60, 3, 36, '#334155');
    px(20, 50, 42, 14, '#091422');
    ctx.strokeStyle = '#38e8ff'; ctx.lineWidth = 1; ctx.strokeRect(20.5, 50.5, 41, 13);
    ctx.font = 'bold 6px ui-monospace, monospace'; ctx.fillStyle = '#7af4ff'; ctx.textAlign = 'center';
    ctx.fillText('NEXT 2 MI', 41, 59);
    drawGlow(41, 57, 38, `rgba(56, 232, 255, ${0.42 * flick})`, 'rgba(56, 189, 248, 0.12)');
    drawGlow(180, 68, 58, 'rgba(255, 162, 74, 0.28)', 'rgba(255, 96, 52, 0.08)');

  } else if (bg === 'ship') {
    // PILLOWTRONICS FACTORY / ARENA — Industrial Pixel Steel + 3 Overhead Spotlight Cones!
    px(0, 0, 320, 92, '#080e16');
    // Riveted Industrial Pixel Wall Panels
    for (let x = 0; x < 320; x += 32) {
      px(x, 0, 1, 92, '#132233');
      px(x + 2, 16, 2, 2, '#1e364d'); px(x + 28, 16, 2, 2, '#1e364d');
      px(x + 2, 74, 2, 2, '#1e364d'); px(x + 28, 74, 2, 2, '#1e364d');
    }
    // Overhead Steel Truss Girder
    px(0, 12, 320, 5, '#19293b');
    for (let x = 0; x < 320; x += 14) px(x, 12, 3, 5, '#253d57');
    // Warning Hazard Stripe along Baseboard
    px(0, 86, 320, 6, '#1a202c');
    for (let x = 0; x < 320; x += 12) px(x, 87, 6, 4, '#d99b1e');
    // Wet Polished Concrete / Arena Planks Floor
    px(0, 92, 320, 56, '#111a26');
    for (let y = 94; y < 148; y += 6) px(0, y, 320, 1, '#1a2838');
    // 3 Hanging Industrial Floodlights + Dramatic Smooth Volumetric Cones!
    [64, 160, 256].forEach((lx, i) => {
      px(lx, 17, 2, 8, '#475569');
      px(lx - 7, 25, 16, 4, '#334155');
      px(lx - 5, 29, 12, 2, i === 1 ? '#e0f7ff' : '#ffe89c');
      drawLightCone(lx, 30, lx, 144, 48, i === 1 ? 'rgba(130, 226, 255, 0.24)' : 'rgba(255, 214, 118, 0.20)');
      drawGlow(lx, 30, 24, i === 1 ? 'rgba(160, 240, 255, 0.50)' : 'rgba(255, 224, 130, 0.45)', 'rgba(56, 189, 248, 0.12)');
    });

  } else if (bg === 'beach' || bg === 'jungle') {
    // THIMBLEWEED COUNTY WOODS / MOONLIT COVE (Pixel Fireflies + Twilight Mist!)
    px(0, 0, 320, 32, '#070f1c');
    drawDitherBand(32, 24, '#0c1c2e', '#143044');
    px(0, 56, 320, 36, '#0d222e');
    px(250, 14, 12, 12, '#e2f4ff'); px(254, 13, 9, 9, '#070f1c');
    [18, 42, 72, 112, 210, 248, 286, 308].forEach((tx, i) => drawPine(tx, 94, 42 + (i % 3) * 14, '#07141c'));
    if (bg === 'beach') {
      px(0, 78, 320, 20, '#0c2c3f');
      for (let i = 0; i < 8; i++) px(230 + Math.round(Math.sin(t * 2 + i) * 6), 80 + i * 2, 18 - i, 1, '#58c4dd');
      px(0, 96, 320, 52, '#3b332c');
    } else {
      px(0, 92, 320, 56, '#13241c');
    }
    for (let y = 96; y < 148; y += 5) px(0, y, 320, 1, 'rgba(0,0,0,0.16)');
    // Glowing Floating Fireflies (crisp pixel + soft halo!)
    for (let f = 0; f < 10; f++) {
      const fx = 24 + ((f * 33 + Math.sin(t * 0.9 + f) * 14) % 280);
      const fy = 58 + Math.sin(t * 1.7 + f * 2.1) * 26;
      px(fx, fy, 1, 1, '#d9ff66');
      drawGlow(fx, fy, 9, 'rgba(200, 255, 80, 0.45)', 'rgba(120, 255, 100, 0.12)');
    }
    drawLightCone(254, 18, 165, 142, 62, 'rgba(125, 220, 255, 0.14)');

  } else {
    // DEFAULT 'dock': THIMBLEWEED MAIN STREET & MIDNIGHT PIER (Signature Neon Motel + Streetlamps!)
    px(0, 0, 320, 28, '#070b18');
    drawDitherBand(28, 18, '#0c162b', '#142642');
    drawDitherBand(46, 16, '#19314f', '#21405e');
    // Twinkling Pixel Stars & Moon
    [[18,10],[48,16],[88,8],[132,19],[176,12],[214,7],[292,14],[306,24]].forEach(([sx, sy], i) => {
      if (Math.sin(t * 2.2 + i * 1.7) > -0.35) px(sx, sy, 1, 1, '#dff6ff');
    });
    px(252, 12, 11, 11, '#f4faff'); px(256, 11, 9, 9, '#070b18');

    // Pine Skyline & Thimbleweed Main Street Buildings in Background!
    [10, 26, 42, 286, 304].forEach((tx, i) => drawPine(tx, 76, 30 + (i % 2) * 12, '#08141f'));
    // Building 1: Retro Brick Diner / Motel
    px(108, 36, 68, 42, '#171d2c');
    px(106, 34, 72, 3, '#2b3952');
    for (let wx = 114; wx <= 164; wx += 14) {
      px(wx, 44, 8, 10, wx === 128 ? '#ffe07d' : '#102436');
      px(wx, 60, 8, 10, wx === 156 ? '#ff94c2' : '#0f2030');
    }
    // Flickering Pixel Neon "MOTEL" Sign!
    px(116, 20, 44, 12, '#080c16');
    ctx.strokeStyle = flick > 0.7 ? '#ff4da6' : '#7a204d'; ctx.lineWidth = 1;
    ctx.strokeRect(116.5, 20.5, 43, 11);
    ctx.font = 'bold 6.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = flick > 0.7 ? '#ff85c4' : '#80305a';
    ctx.fillText('MOTEL', 138, 28.5);

    // Building 2: Tube Factory / Warehouse
    px(184, 44, 58, 34, '#141a26');
    px(226, 26, 6, 20, '#1e2838'); // chimney
    for (let wx = 190; wx <= 228; wx += 12) px(wx, 52, 7, 8, '#1b384a');

    // Midnight Harbor Water with Shimmering Pixel Neon Reflections!
    px(0, 74, 320, 24, '#081828');
    for (let r = 0; r < 9; r++) {
      const wy = 76 + r * 2;
      const shift = Math.round(Math.sin(t * 2.4 + r) * 3);
      px(122 + shift, wy, 28 - r * 2, 1, 'rgba(255, 77, 166, 0.45)');
      px(244 - shift, wy, 18 - r, 1, 'rgba(130, 224, 255, 0.38)');
    }

    // Wet Midnight Wooden Pier Planks
    px(0, 94, 320, 54, '#1a202c');
    for (let y = 94; y < 148; y += 5) {
      px(0, y, 320, 1, '#0e131c');
      for (let x = ((y * 7) % 36); x < 320; x += 38) px(x, y, 1, 5, '#0e131c');
    }
    // Mooring Bollards along pier edge
    [18, 92, 202, 294].forEach(bx => {
      px(bx, 88, 6, 10, '#2c3545'); px(bx - 1, 87, 8, 2, '#475569');
    });
    // Iconic Thimbleweed Victorian Streetlamp on Left!
    px(58, 42, 3, 56, '#263242');
    px(55, 94, 9, 4, '#334155');
    px(54, 36, 11, 7, '#1b2636');
    px(56, 38, 7, 4, '#fff1a8');
    // Real-Time HD Dynamic Lighting: Streetlamp Cone + Motel Neon Glow!
    drawLightCone(59, 41, 59, 144, 58, 'rgba(255, 224, 128, 0.28)');
    drawGlow(59, 40, 28, 'rgba(255, 240, 160, 0.62)', 'rgba(255, 182, 72, 0.18)');
    drawGlow(138, 26, 40, `rgba(255, 77, 166, ${0.42 * flick})`, `rgba(255, 42, 132, ${0.14 * flick})`);
    drawGlow(256, 18, 32, 'rgba(148, 226, 255, 0.25)', 'rgba(56, 189, 248, 0.08)');
  }

  // Subtle Drifting Midnight Pixel Mist / Rain Motes (authentic Thimbleweed Park atmosphere!)
  ctx.fillStyle = bg === 'desert' ? 'rgba(255, 210, 150, 0.22)' : 'rgba(165, 230, 255, 0.20)';
  for (let i = 0; i < 18; i++) {
    const mx = Math.round(((i * 59 + t * (10 + (i % 4) * 5)) % 330) - 5);
    const my = Math.round(((i * 37 + t * (18 + (i % 3) * 8)) % 146));
    ctx.fillRect(mx, my, 1, bg === 'dock' || bg === 'cliff' ? 3 : 1);
  }

  // Crisp Neo-Noir Edge Vignette
  const vig = ctx.createRadialGradient(160, 74, 72, 160, 74, 195);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.75, 'rgba(0,0,0,0.16)');
  vig.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 320, 148);
  ctx.restore();
}
