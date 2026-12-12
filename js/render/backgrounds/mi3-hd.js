/**
 * HappyMonkey — Décors style Curse of Monkey Island HD.
 * Fichier : js/render/backgrounds/mi3-hd.js
 */

function drawMi3HdBackground(ctx, bgId, timeMs) {
  const t = (timeMs || 0) / 1000;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (bgId === 'dock') {
    // MI3 Hand-Painted Caribbean Twilight Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 92);
    sky.addColorStop(0, '#0a1029');
    sky.addColorStop(0.45, '#172d59');
    sky.addColorStop(0.85, '#1d566d');
    sky.addColorStop(1, '#28777c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 320, 96);

    // Twinkling painted stars
    for (let i = 0; i < 28; i++) {
      const sx = (i * 47 + 11) % 314;
      const sy = (i * 19 + 5) % 48;
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.fillStyle = `rgba(255,248,210,${alpha.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(sx, sy, (i % 4 === 0) ? 1.1 : 0.65, 0, Math.PI * 2); ctx.fill();
    }

    // Giant Cartoon Full Moon with painterly radial glow
    const mg = ctx.createRadialGradient(256, 26, 4, 256, 26, 46);
    mg.addColorStop(0, 'rgba(255,247,204,0.95)');
    mg.addColorStop(0.32, 'rgba(255,232,163,0.42)');
    mg.addColorStop(0.7, 'rgba(84,186,185,0.12)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(205, 0, 102, 76);
    ctx.fillStyle = '#fff5c8';
    ctx.beginPath(); ctx.arc(256, 26, 13.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(210,185,125,0.35)';
    ctx.beginPath(); ctx.arc(252, 23, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(260, 30, 2.2, 0, Math.PI * 2); ctx.fill();

    // Swirling painted clouds
    ctx.fillStyle = 'rgba(29,68,104,0.52)';
    const drift = (t * 2.5) % 360;
    for (let c = 0; c < 3; c++) {
      const cx = ((c * 120 + drift) % 360) - 30;
      const cy = 22 + c * 11;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy);
      ctx.quadraticCurveTo(cx - 10, cy - 9, cx + 6, cy - 4);
      ctx.quadraticCurveTo(cx + 22, cy - 10, cx + 34, cy + 1);
      ctx.quadraticCurveTo(cx + 8, cy + 5, cx - 26, cy);
      ctx.fill();
    }

    // Distant jagged Monkey Island volcano silhouette
    ctx.fillStyle = '#12263f';
    ctx.beginPath();
    ctx.moveTo(0, 74); ctx.quadraticCurveTo(38, 42, 74, 52);
    ctx.quadraticCurveTo(106, 24, 138, 60); ctx.lineTo(188, 74); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0c1b30';
    ctx.beginPath();
    ctx.moveTo(154, 74); ctx.quadraticCurveTo(192, 48, 224, 62);
    ctx.quadraticCurveTo(278, 36, 320, 62); ctx.lineTo(320, 74); ctx.closePath(); ctx.fill();

    // Distant Pirate Galleon silhouette with curved billowing sails
    ctx.save();
    ctx.translate(212, 69 + Math.sin(t * 1.6) * 0.9);
    ctx.fillStyle = '#101526';
    ctx.beginPath();
    ctx.moveTo(-18, 0); ctx.lineTo(20, 0); ctx.lineTo(14, 7); ctx.lineTo(-14, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#243a59';
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(9, -12, -2, -24); ctx.lineTo(-9, -22); ctx.quadraticCurveTo(-1, -12, -10, -2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -2); ctx.quadraticCurveTo(16, -10, 8, -19); ctx.lineTo(3, -18); ctx.quadraticCurveTo(9, -10, 2, -2); ctx.fill();
    ctx.restore();

    // Multi-layer undulating Ocean with moonlit reflections
    const sea = ctx.createLinearGradient(0, 72, 0, 112);
    sea.addColorStop(0, '#0f3454');
    sea.addColorStop(0.5, '#15506d');
    sea.addColorStop(1, '#0c273d');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 72, 320, 42);
    for (let w = 0; w < 9; w++) {
      const wy = 76 + w * 3.6;
      const shimmer = 0.25 + 0.25 * Math.sin(t * 2.2 + w);
      ctx.strokeStyle = `rgba(255,244,189,${shimmer.toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      const span = 12 + w * 2.6;
      const ox = Math.sin(t * 1.8 + w * 1.3) * 3;
      ctx.moveTo(256 - span + ox, wy);
      ctx.quadraticCurveTo(256 + ox, wy - 1.2, 256 + span + ox, wy);
      ctx.stroke();
    }

    // Curved Scumm Bar Tavern building on the left (expressive cartoon perspective)
    ctx.fillStyle = '#3a231c';
    ctx.strokeStyle = '#140c10';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2, 108); ctx.lineTo(-2, 40); ctx.lineTo(76, 44); ctx.lineTo(72, 108); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Steep crooked cartoon roof
    ctx.fillStyle = '#24182a';
    ctx.beginPath();
    ctx.moveTo(-4, 42); ctx.quadraticCurveTo(38, 12, 86, 46); ctx.lineTo(76, 48); ctx.lineTo(-4, 44); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Glowing arched tavern door & warm spill
    const dg = ctx.createRadialGradient(42, 86, 4, 42, 92, 42);
    dg.addColorStop(0, 'rgba(255,196,77,0.45)');
    dg.addColorStop(1, 'rgba(255,140,30,0)');
    ctx.fillStyle = dg; ctx.fillRect(4, 48, 86, 72);
    ctx.fillStyle = '#5c311b';
    ctx.beginPath(); ctx.moveTo(26, 105); ctx.lineTo(26, 70); ctx.quadraticCurveTo(42, 60, 56, 70); ctx.lineTo(56, 105); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Warm glowing window
    ctx.fillStyle = '#ffcf66';
    ctx.beginPath(); ctx.roundRect(10, 52, 12, 13, 3); ctx.fill(); ctx.stroke();
    // Hanging wooden tavern sign
    ctx.fillStyle = '#6d4125';
    ctx.beginPath(); ctx.roundRect(22, 47, 46, 11, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe599';
    ctx.font = 'bold 5.5px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('SCUMM BAR', 45, 54.5);

    // Perspective Wooden Pier Planks
    const pier = ctx.createLinearGradient(0, 102, 0, 148);
    pier.addColorStop(0, '#6a4024');
    pier.addColorStop(0.5, '#54311b');
    pier.addColorStop(1, '#361d10');
    ctx.fillStyle = pier;
    ctx.beginPath();
    ctx.moveTo(0, 104); ctx.lineTo(298, 104); ctx.lineTo(320, 148); ctx.lineTo(0, 148); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#241209'; ctx.lineWidth = 0.8;
    for (let py = 109; py < 148; py += 6.5) {
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(320, py); ctx.stroke();
    }
    // Perspective vertical plank seams
    for (let i = 0; i < 12; i++) {
      const tx = i * 28;
      ctx.beginPath(); ctx.moveTo(tx, 104); ctx.lineTo(tx - 16 + i * 3, 148); ctx.stroke();
    }
    // Timber posts & curved mooring rope
    ctx.fillStyle = '#472816'; ctx.strokeStyle = '#180d07'; ctx.lineWidth = 1;
    [136, 214, 286].forEach(px => {
      ctx.beginPath(); ctx.roundRect(px - 4, 92, 8, 22, 2); ctx.fill(); ctx.stroke();
    });
    ctx.strokeStyle = '#b98d56'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(136, 98); ctx.quadraticCurveTo(175, 108, 214, 98);
    ctx.quadraticCurveTo(250, 108, 286, 98); ctx.stroke();

    // Lantern Post with warm swaying glow + fireflies
    ctx.fillStyle = '#271a14'; ctx.strokeStyle = '#0e0907'; ctx.lineWidth = 1;
    ctx.fillRect(102, 54, 4, 54);
    ctx.beginPath(); ctx.moveTo(104, 56); ctx.quadraticCurveTo(114, 50, 120, 56); ctx.stroke();
    const flick = 0.88 + 0.12 * Math.sin(t * 7.5);
    const lg = ctx.createRadialGradient(120, 62, 2, 120, 62, 34 * flick);
    lg.addColorStop(0, 'rgba(255,240,160,0.92)');
    lg.addColorStop(0.35, 'rgba(255,176,59,0.34)');
    lg.addColorStop(1, 'rgba(255,140,20,0)');
    ctx.fillStyle = lg; ctx.fillRect(84, 28, 72, 72);
    ctx.fillStyle = '#fff1a8'; ctx.beginPath(); ctx.roundRect(117.5, 58, 5, 7, 1.5); ctx.fill(); ctx.stroke();

    // Floating golden fireflies
    for (let f = 0; f < 6; f++) {
      const fx = 110 + ((f * 41 + Math.sin(t * 1.1 + f) * 14) % 190);
      const fy = 66 + Math.cos(t * 1.7 + f * 2) * 18;
      ctx.fillStyle = `rgba(255,235,130,${(0.45 + 0.45 * Math.sin(t * 3 + f)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 1.1, 0, Math.PI * 2); ctx.fill();
    }
  } else if (bgId === 'tavern') {
    // MI3 Hand-Painted Scumm Bar Interior
    const wall = ctx.createLinearGradient(0, 0, 0, 104);
    wall.addColorStop(0, '#1c100c');
    wall.addColorStop(0.55, '#3b2116');
    wall.addColorStop(1, '#26140d');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, 320, 106);

    // Curved wooden timber rafters & wall ribs
    ctx.strokeStyle = '#170b07'; ctx.lineWidth = 1.2;
    for (let wx = 0; wx < 320; wx += 26) {
      ctx.fillStyle = 'rgba(20,9,5,0.28)';
      ctx.fillRect(wx, 0, 4, 104);
    }
    // Perspective wooden floor
    const fl = ctx.createLinearGradient(0, 102, 0, 148);
    fl.addColorStop(0, '#4f2c18');
    fl.addColorStop(0.5, '#3b1f11');
    fl.addColorStop(1, '#231109');
    ctx.fillStyle = fl; ctx.fillRect(0, 102, 320, 46);
    ctx.strokeStyle = '#1b0d06'; ctx.lineWidth = 0.8;
    for (let fy = 108; fy < 148; fy += 7) { ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(320, fy); ctx.stroke(); }
    for (let i = -3; i <= 11; i++) { ctx.beginPath(); ctx.moveTo(i * 32, 102); ctx.lineTo((i - 4) * 52 + 160, 148); ctx.stroke(); }

    // Stone Fireplace with roaring animated fire & warm room glow
    const fireFlick = 0.9 + 0.1 * Math.sin(t * 9.5);
    const fg = ctx.createRadialGradient(48, 86, 6, 56, 94, 92 * fireFlick);
    fg.addColorStop(0, 'rgba(255,180,64,0.45)');
    fg.addColorStop(0.55, 'rgba(235,96,24,0.16)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg; ctx.fillRect(0, 16, 165, 132);

    ctx.fillStyle = '#4e4c59'; ctx.strokeStyle = '#16131c'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(14, 42, 64, 62, [6, 6, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#656270'; ctx.beginPath(); ctx.roundRect(10, 38, 72, 7, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#140b09';
    ctx.beginPath(); ctx.moveTo(26, 104); ctx.lineTo(26, 74); ctx.quadraticCurveTo(46, 58, 66, 74); ctx.lineTo(66, 104); ctx.closePath(); ctx.fill();
    // Animated Bézier flame tongues
    const sway = Math.sin(t * 8) * 2.4;
    ctx.fillStyle = '#e8481c';
    ctx.beginPath(); ctx.moveTo(31, 102); ctx.quadraticCurveTo(36, 76, 46 + sway, 68); ctx.quadraticCurveTo(58, 78, 61, 102); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(36, 102); ctx.quadraticCurveTo(41, 82, 46 - sway * 0.6, 75); ctx.quadraticCurveTo(53, 84, 56, 102); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff199';
    ctx.beginPath(); ctx.moveTo(41, 102); ctx.quadraticCurveTo(45, 90, 46 + sway * 0.4, 84); ctx.quadraticCurveTo(50, 91, 51, 102); ctx.closePath(); ctx.fill();

    // Arched Window with moonlit night outside
    ctx.fillStyle = '#13264d'; ctx.strokeStyle = '#1b0f0a'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(132, 62); ctx.lineTo(132, 36); ctx.quadraticCurveTo(148, 22, 164, 36); ctx.lineTo(164, 62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff4bd'; ctx.beginPath(); ctx.arc(154, 41, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3d2214'; ctx.beginPath(); ctx.moveTo(148, 28); ctx.lineTo(148, 62); ctx.moveTo(132, 48); ctx.lineTo(164, 48); ctx.stroke();

    // Shelves & Painted Translucent Bottles
    ctx.fillStyle = '#5a321a'; ctx.strokeStyle = '#170c07'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(96, 46, 118, 4, 1); ctx.fill(); ctx.stroke();
    const bottleCols = ['#2dd4bf', '#ef4444', '#f59e0b', '#a855f7', '#22c55e', '#38bdf8'];
    [104, 118, 128, 174, 186, 198].forEach((bx, bi) => {
      ctx.fillStyle = bottleCols[bi % bottleCols.length];
      ctx.beginPath(); ctx.roundRect(bx, 33, 6, 13, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(bx + 1.2, 35, 1.3, 8);
    });

    // Curved Pirate Bar Counter
    const barG = ctx.createLinearGradient(0, 74, 0, 106);
    barG.addColorStop(0, '#784423'); barG.addColorStop(1, '#3d2010');
    ctx.fillStyle = barG; ctx.strokeStyle = '#180c06'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(86, 74, 146, 32, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9c5c32'; ctx.beginPath(); ctx.roundRect(83, 71, 152, 6, 2); ctx.fill(); ctx.stroke();

    // Hanging Wrought-Iron Chandelier with flickering candles
    ctx.strokeStyle = '#141016'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(186, 0); ctx.lineTo(186, 20); ctx.moveTo(162, 20); ctx.quadraticCurveTo(186, 26, 210, 20); ctx.stroke();
    [165, 186, 207].forEach((cx, ci) => {
      const cg = ctx.createRadialGradient(cx, 12, 1, cx, 12, 16);
      cg.addColorStop(0, 'rgba(255,236,153,0.75)'); cg.addColorStop(1, 'rgba(255,160,30,0)');
      ctx.fillStyle = cg; ctx.fillRect(cx - 16, 0, 32, 28);
      ctx.fillStyle = '#f5eedc'; ctx.fillRect(cx - 1.5, 13, 3, 7);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx + Math.sin(t * 9 + ci) * 0.5, 11.5, 1.6, 0, Math.PI * 2); ctx.fill();
    });

    // Curved Oak Barrel & Exit Door
    ctx.fillStyle = '#693c1f'; ctx.strokeStyle = '#190d06'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(238, 88, 12, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(227, 81); ctx.quadraticCurveTo(238, 84, 249, 81); ctx.moveTo(227, 95); ctx.quadraticCurveTo(238, 98, 249, 95); ctx.stroke();
    ctx.fillStyle = '#57311a'; ctx.strokeStyle = '#160b06'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(262, 48, 36, 56, [4, 4, 0, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(268, 78, 2.2, 0, Math.PI * 2); ctx.fill();

    // Floating embers near fireplace
    for (let e = 0; e < 7; e++) {
      const ex = 30 + ((e * 11 + Math.sin(t * 2 + e) * 8) % 38);
      const ey = 96 - ((t * 14 + e * 13) % 52);
      ctx.fillStyle = 'rgba(255,190,70,0.75)';
      ctx.beginPath(); ctx.arc(ex, ey, 0.9, 0, Math.PI * 2); ctx.fill();
    }
  } else if (bgId === 'cliff') {
    // MI3 Jungle Cliff & Golden Monkey Totem
    const sky = ctx.createLinearGradient(0, 0, 0, 82);
    sky.addColorStop(0, '#0f102b'); sky.addColorStop(0.55, '#251e4d'); sky.addColorStop(1, '#3b2b5e');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 86);
    // Moon glow
    const mg = ctx.createRadialGradient(74, 26, 4, 74, 26, 42);
    mg.addColorStop(0, 'rgba(255,244,196,0.95)'); mg.addColorStop(0.4, 'rgba(180,150,255,0.22)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(28, 0, 92, 70);
    ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(74, 26, 11, 0, Math.PI * 2); ctx.fill();

    // Sea far below
    ctx.fillStyle = '#122f4d'; ctx.fillRect(0, 68, 320, 22);
    // Layered painted jungle hills
    ctx.fillStyle = '#153a34';
    ctx.beginPath(); ctx.moveTo(0, 92); ctx.quadraticCurveTo(60, 56, 130, 82); ctx.quadraticCurveTo(220, 54, 320, 86); ctx.lineTo(320, 148); ctx.lineTo(0, 148); ctx.closePath(); ctx.fill();
    // Cliff plateau & stone path
    const grd = ctx.createLinearGradient(0, 90, 0, 148);
    grd.addColorStop(0, '#2c5244'); grd.addColorStop(0.5, '#223e36'); grd.addColorStop(1, '#142622');
    ctx.fillStyle = grd; ctx.fillRect(0, 90, 320, 58);
    ctx.fillStyle = '#5c4d42'; ctx.strokeStyle = '#1d1714'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 126); ctx.quadraticCurveTo(140, 108, 320, 118); ctx.lineTo(320, 148); ctx.lineTo(0, 148); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Sculpted Monkey Totem Statue
    ctx.fillStyle = '#6b6778'; ctx.strokeStyle = '#171421'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(142, 34, 48, 72, [14, 14, 3, 3]); ctx.fill(); ctx.stroke();
    // Giant Monkey Ears
    ctx.beginPath(); ctx.arc(140, 56, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(192, 56, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glowing golden totem eyes
    const eg = 0.75 + 0.25 * Math.sin(t * 3.2);
    ctx.fillStyle = `rgba(255,214,68,${eg.toFixed(2)})`;
    ctx.beginPath(); ctx.ellipse(157, 56, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(175, 56, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Carved mouth & pedestal
    ctx.fillStyle = '#241f30'; ctx.beginPath(); ctx.roundRect(154, 72, 24, 12, 4); ctx.fill(); ctx.stroke();

    // Twin flickering Tiki Torches
    [124, 208].forEach((tx, ti) => {
      ctx.fillStyle = '#4a2b17'; ctx.fillRect(tx - 2, 68, 4, 36);
      const tg = ctx.createRadialGradient(tx, 64, 2, tx, 64, 28);
      tg.addColorStop(0, 'rgba(255,220,96,0.85)'); tg.addColorStop(0.5, 'rgba(255,115,24,0.28)'); tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tg; ctx.fillRect(tx - 28, 36, 56, 56);
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(tx + Math.sin(t * 9 + ti) * 0.8, 64, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3a3'; ctx.beginPath(); ctx.arc(tx, 65, 2, 0, Math.PI * 2); ctx.fill();
    });

    // Framing swaying palm leaves in corners
    ctx.fillStyle = '#0e2920'; ctx.strokeStyle = '#061410'; ctx.lineWidth = 1;
    const leafSway = Math.sin(t * 1.4) * 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(42, 12 + leafSway, 72, 44); ctx.quadraticCurveTo(32, 34, 0, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(320, 0); ctx.quadraticCurveTo(274, 14 - leafSway, 248, 46); ctx.quadraticCurveTo(286, 36, 320, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (bgId === 'beach') {
    // MI3 Tropical Cove / Golden Dunes
    const sky = ctx.createLinearGradient(0, 0, 0, 76);
    sky.addColorStop(0, '#1e5aa8'); sky.addColorStop(0.55, '#48a4d6'); sky.addColorStop(1, '#fbe0a2');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 78);
    // Radiant Sun
    const sg = ctx.createRadialGradient(246, 28, 4, 246, 28, 44);
    sg.addColorStop(0, '#fff9d6'); sg.addColorStop(0.35, 'rgba(255,224,130,0.5)'); sg.addColorStop(1, 'rgba(255,224,130,0)');
    ctx.fillStyle = sg; ctx.fillRect(198, 0, 96, 74);
    ctx.fillStyle = '#fff5b8'; ctx.beginPath(); ctx.arc(246, 28, 12, 0, Math.PI * 2); ctx.fill();

    // Turquoise Ocean + animated white foam surf
    const oc = ctx.createLinearGradient(0, 68, 0, 96);
    oc.addColorStop(0, '#0d7377'); oc.addColorStop(1, '#14b8a6');
    ctx.fillStyle = oc; ctx.fillRect(0, 68, 320, 30);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
    const surf = Math.sin(t * 2) * 2;
    ctx.beginPath(); ctx.moveTo(0, 94 + surf); ctx.quadraticCurveTo(80, 90 - surf, 160, 95 + surf); ctx.quadraticCurveTo(240, 99 - surf, 320, 93 + surf); ctx.stroke();

    // Golden sweeping Sand Dunes
    const sand = ctx.createLinearGradient(0, 92, 0, 148);
    sand.addColorStop(0, '#f4cf7a'); sand.addColorStop(0.6, '#d9a44b'); sand.addColorStop(1, '#a87228');
    ctx.fillStyle = sand;
    ctx.beginPath(); ctx.moveTo(0, 94); ctx.quadraticCurveTo(100, 88, 200, 96); ctx.quadraticCurveTo(270, 90, 320, 95); ctx.lineTo(320, 148); ctx.lineTo(0, 148); ctx.closePath(); ctx.fill();

    // Curved Swaying Palm Tree (left)
    const sw = Math.sin(t * 1.5) * 2.5;
    ctx.strokeStyle = '#1f1208'; ctx.lineWidth = 1;
    ctx.fillStyle = '#7c4d2b';
    ctx.beginPath(); ctx.moveTo(58, 108); ctx.quadraticCurveTo(50, 74, 62 + sw * 0.4, 42); ctx.lineTo(68 + sw * 0.4, 42); ctx.quadraticCurveTo(59, 74, 66, 108); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#228b4e';
    [[-36, 8], [-24, -12], [6, -16], [34, -4], [28, 14]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(65 + sw * 0.4, 42);
      ctx.quadraticCurveTo(65 + dx * 0.6 + sw, 32 + dy * 0.4, 65 + dx + sw, 46 + dy);
      ctx.quadraticCurveTo(65 + dx * 0.4 + sw, 42 + dy * 0.3, 65 + sw * 0.4, 44);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });

    // Curved Shipwreck Hull on right
    ctx.fillStyle = '#5c3318'; ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(228, 100); ctx.quadraticCurveTo(260, 74, 294, 84); ctx.lineTo(286, 104); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3d200e'; ctx.fillRect(256, 60, 4, 26);
  } else {
    // MI3 Pirate Ship Deck
    const sky = ctx.createLinearGradient(0, 0, 0, 74);
    sky.addColorStop(0, '#0c102e'); sky.addColorStop(1, '#1e3a66');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 76);
    ctx.fillStyle = '#133152'; ctx.fillRect(0, 68, 320, 22);
    // Curved Billowing Mainsail
    ctx.fillStyle = '#ede3cc'; ctx.strokeStyle = '#1b1420'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(96, 14); ctx.quadraticCurveTo(160, 22, 224, 14); ctx.quadraticCurveTo(234, 48, 218, 72); ctx.quadraticCurveTo(160, 64, 102, 72); ctx.quadraticCurveTo(86, 48, 96, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Mast & Rigging
    ctx.fillStyle = '#59341d'; ctx.fillRect(154, 0, 12, 98); ctx.strokeRect(154, 0, 12, 98);
    // Perspective Deck & Railing
    ctx.fillStyle = '#4a2915'; ctx.fillRect(0, 76, 320, 12); ctx.strokeRect(0, 76, 320, 12);
    const dk = ctx.createLinearGradient(0, 88, 0, 148);
    dk.addColorStop(0, '#784826'); dk.addColorStop(1, '#472814');
    ctx.fillStyle = dk; ctx.fillRect(0, 88, 320, 60);
    ctx.strokeStyle = '#291509'; ctx.lineWidth = 0.8;
    for (let py = 94; py < 148; py += 7) { ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(320, py); ctx.stroke(); }
    // Ship Wheel
    ctx.strokeStyle = '#3b2010'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(260, 76, 11, 0, Math.PI * 2); ctx.stroke();
    for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4 + t * 0.2;
      ctx.beginPath(); ctx.moveTo(260, 76); ctx.lineTo(260 + Math.cos(ang) * 14, 76 + Math.sin(ang) * 14); ctx.stroke();
    }
  }
  ctx.restore();
}
