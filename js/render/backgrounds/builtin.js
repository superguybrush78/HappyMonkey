/**
 * HappyMonkey — Décors VGA intégrés (preset « dock » et variantes).
 * Fichier : js/render/backgrounds/builtin.js
 */

function drawBuiltInBackground(ctx, bgId, timeMs) {
  const t = timeMs / 1000;
  if (bgId === 'dock') {
    // Sky bands (classic Monkey Island twilight indigo)
    const bands = ['#09071a', '#100c2b', '#19143d', '#241c54', '#312669'];
    bands.forEach((c, i) => drawPixelRect(ctx, 0, i * 14, 320, 15, c));
    // Stars
    const stars = [[25,10],[54,18],[88,8],[132,14],[170,9],[208,19],[246,11],[285,15],[304,26],[115,28],[265,30]];
    stars.forEach(([sx, sy], i) => {
      const bright = Math.sin(t * 2.5 + i * 1.7) > -0.3;
      drawPixelRect(ctx, sx, sy, 1, 1, bright ? '#fff8d6' : '#7b6fa8');
    });
    // Full Caribbean Moon
    drawPixelRect(ctx, 250, 14, 18, 18, '#3f3570');
    drawPixelRect(ctx, 252, 16, 14, 14, '#f7e7a8');
    drawPixelRect(ctx, 254, 18, 10, 10, '#fff7d6');
    drawPixelRect(ctx, 256, 20, 3, 2, '#d9c582');
    drawPixelRect(ctx, 261, 24, 2, 2, '#d9c582');
    // Distant island hills
    ctx.fillStyle = '#151230';
    ctx.beginPath();
    ctx.moveTo(0, 74); ctx.lineTo(40, 56); ctx.lineTo(95, 65); ctx.lineTo(155, 48);
    ctx.lineTo(225, 64); ctx.lineTo(290, 52); ctx.lineTo(320, 62); ctx.lineTo(320, 78); ctx.lineTo(0, 78);
    ctx.fill();
    // Ocean water
    drawPixelRect(ctx, 0, 70, 320, 36, '#0e1d3b');
    drawPixelRect(ctx, 0, 78, 320, 28, '#13284d');
    // Animated moon reflections on water
    for (let i = 0; i < 6; i++) {
      const wave = Math.round(Math.sin(t * 2 + i) * 3);
      drawPixelRect(ctx, 248 + wave + i, 74 + i * 4, 18 - i * 2, 1, '#9fb8e0');
    }
    // Docked Pirate Galleon silhouette in distance
    drawPixelRect(ctx, 182, 56, 52, 16, '#140e1f');
    drawPixelRect(ctx, 178, 52, 10, 12, '#1b1429');
    drawPixelRect(ctx, 224, 50, 12, 14, '#1b1429');
    drawPixelRect(ctx, 198, 22, 2, 36, '#1c152b');
    drawPixelRect(ctx, 215, 28, 2, 30, '#1c152b');
    drawPixelRect(ctx, 190, 28, 18, 14, '#2f2847');
    drawPixelRect(ctx, 209, 34, 14, 11, '#29223d');
    // Wooden Pier Planks
    drawPixelRect(ctx, 0, 96, 320, 52, '#3d2517');
    for (let y = 98; y < 148; y += 7) {
      drawPixelRect(ctx, 0, y, 320, 1, '#26150c');
      for (let x = (y % 14 === 0 ? 18 : 6); x < 320; x += 42) {
        drawPixelRect(ctx, x, y + 1, 1, 6, '#2b190f');
      }
    }
    // Pier pilings & ropes
    [152, 206, 260].forEach(px => {
      drawPixelRect(ctx, px, 86, 8, 16, '#57351e');
      drawPixelRect(ctx, px + 1, 86, 2, 16, '#75492b');
    });
    // Scumm Bar Building (Left)
    drawPixelRect(ctx, 0, 24, 124, 84, '#2e1c17');
    drawPixelRect(ctx, 0, 20, 128, 8, '#1b1117'); // roof trim
    // Timber beams
    for (let bx = 6; bx < 120; bx += 26) drawPixelRect(ctx, bx, 28, 4, 80, '#4a2c1c');
    // Warm tavern door
    drawPixelRect(ctx, 20, 62, 26, 44, '#59331c');
    drawPixelRect(ctx, 22, 64, 22, 42, '#734424');
    drawPixelRect(ctx, 40, 84, 2, 3, '#f7d58b');
    // Glowing tavern window
    const glow = Math.sin(t * 5) > 0 ? '#ffcf5c' : '#f5b841';
    drawPixelRect(ctx, 62, 54, 28, 22, '#24140d');
    drawPixelRect(ctx, 64, 56, 24, 18, glow);
    drawPixelRect(ctx, 75, 56, 2, 18, '#3b2114');
    drawPixelRect(ctx, 64, 64, 24, 2, '#3b2114');
    // Hanging "SCUMM BAR" sign
    drawPixelRect(ctx, 18, 42, 44, 13, '#170f14');
    drawPixelRect(ctx, 19, 43, 42, 11, '#5e351d');
    ctx.fillStyle = '#f7d58b';
    ctx.font = 'bold 6px monospace';
    ctx.fillText('SCUMM BAR', 22, 51);
    // Wanted Poster on wall
    drawPixelRect(ctx, 98, 66, 14, 18, '#e8d8b0');
    drawPixelRect(ctx, 100, 68, 10, 2, '#8a2323');
    drawPixelRect(ctx, 102, 72, 6, 6, '#382c26');
    drawPixelRect(ctx, 100, 80, 10, 1, '#594a3c');
    // Wooden Crate near dock
    drawPixelRect(ctx, 134, 88, 22, 18, '#754626');
    drawPixelRect(ctx, 136, 90, 18, 14, '#8f5830');
    drawPixelRect(ctx, 136, 96, 18, 2, '#57331a');
    drawPixelRect(ctx, 144, 90, 2, 14, '#57331a');
    // Dock Lantern Post (animated flicker)
    drawPixelRect(ctx, 168, 56, 4, 48, '#2b1b14');
    drawPixelRect(ctx, 164, 56, 12, 3, '#2b1b14');
    drawPixelRect(ctx, 173, 59, 6, 8, '#382a1e');
    drawPixelRect(ctx, 174, 60, 4, 6, Math.sin(t * 7) > -0.2 ? '#ffe57f' : '#f5a623');
    // Signpost to Cliff on far right
    drawPixelRect(ctx, 294, 72, 4, 30, '#4f2e19');
    drawPixelRect(ctx, 286, 74, 24, 7, '#7d4d2a');
    drawPixelRect(ctx, 308, 76, 3, 3, '#7d4d2a');
  } else if (bgId === 'tavern') {
    // Warm Scumm Bar Interior
    drawPixelRect(ctx, 0, 0, 320, 96, '#2b1912');
    // Wooden wall planks
    for (let x = 0; x < 320; x += 20) drawPixelRect(ctx, x, 0, 1, 96, '#1f110c');
    // Ceiling beam
    drawPixelRect(ctx, 0, 0, 320, 10, '#1a0e0a');
    // Floor with perspective lines
    drawPixelRect(ctx, 0, 96, 320, 52, '#452818');
    for (let y = 98; y < 148; y += 8) drawPixelRect(ctx, 0, y, 320, 1, '#2b170d');
    for (let x = 20; x < 320; x += 48) drawPixelRect(ctx, x, 96, 1, 52, '#331c10');
    // Stone Fireplace on left
    drawPixelRect(ctx, 10, 34, 46, 64, '#4b4752');
    drawPixelRect(ctx, 14, 38, 38, 8, '#666170');
    drawPixelRect(ctx, 18, 62, 30, 36, '#140c0a');
    // Animated fire
    const fh = 12 + Math.round(Math.sin(t * 10) * 3);
    drawPixelRect(ctx, 24, 96 - fh, 18, fh, '#d94814');
    drawPixelRect(ctx, 28, 96 - fh + 4, 10, fh - 4, '#f7b529');
    drawPixelRect(ctx, 31, 96 - Math.max(4, fh - 7), 4, 5, '#fff5ad');
    // Porthole window showing night sky
    drawPixelRect(ctx, 128, 26, 26, 26, '#59361e');
    drawPixelRect(ctx, 131, 29, 20, 20, '#121536');
    drawPixelRect(ctx, 142, 33, 4, 4, '#fff2b2');
    drawPixelRect(ctx, 134, 38, 1, 1, '#ffffff');
    // Long Tavern Bar Counter
    drawPixelRect(ctx, 74, 68, 152, 28, '#5c341d');
    drawPixelRect(ctx, 72, 65, 156, 5, '#8a522d');
    // Bottles behind bar
    drawPixelRect(ctx, 88, 36, 94, 4, '#59341d');
    [94, 104, 114, 162, 172].forEach((bx, i) => {
      drawPixelRect(ctx, bx, 26, 5, 10, i % 2 === 0 ? '#2e8756' : '#a82838');
      drawPixelRect(ctx, bx + 1, 23, 3, 3, '#d99e5b');
    });
    // Foamy Grog Mug on Counter
    drawPixelRect(ctx, 104, 56, 9, 10, '#7c8496');
    drawPixelRect(ctx, 112, 58, 3, 5, '#7c8496');
    drawPixelRect(ctx, 104, 54, 9, 3, '#a9f06c');
    // Chandelier with candles
    drawPixelRect(ctx, 178, 0, 2, 18, '#17131c');
    drawPixelRect(ctx, 156, 18, 46, 4, '#362c24');
    [160, 179, 196].forEach((cx, i) => {
      drawPixelRect(ctx, cx, 12, 3, 6, '#f2e8cf');
      const fl = Math.sin(t * 9 + i) > 0 ? '#fff59d' : '#ff9800';
      drawPixelRect(ctx, cx + 1, 9, 2, 3, fl);
    });
    // Stacked Grog Barrels on Right
    drawPixelRect(ctx, 240, 62, 24, 34, '#6b3e22');
    drawPixelRect(ctx, 240, 70, 24, 2, '#2e2b33');
    drawPixelRect(ctx, 240, 86, 24, 2, '#2e2b33');
    // Locked Pirate Chest
    drawPixelRect(ctx, 250, 104, 34, 20, '#5c3318');
    drawPixelRect(ctx, 252, 106, 30, 16, '#7a4522');
    drawPixelRect(ctx, 250, 112, 34, 2, '#d4a33b');
    drawPixelRect(ctx, 264, 110, 6, 6, '#f7d58b');
    // Exit door back to Dock (far right)
    drawPixelRect(ctx, 286, 42, 26, 56, '#3d2214');
    drawPixelRect(ctx, 289, 45, 20, 53, '#54301b');
    drawPixelRect(ctx, 292, 72, 3, 3, '#f7d58b');
  } else if (bgId === 'cliff') {
    // Lookout Cliff at Night
    const bands = ['#070818', '#0d102e', '#171c47', '#212961', '#2c387a'];
    bands.forEach((c, i) => drawPixelRect(ctx, 0, i * 16, 320, 17, c));
    // Stars
    [[18,12],[60,16],[104,9],[148,22],[192,10],[238,18],[280,8],[308,24]].forEach(([sx, sy], i) => {
      drawPixelRect(ctx, sx, sy, 1, 1, Math.sin(t * 3 + i) > 0 ? '#ffffff' : '#8ea0d6');
    });
    // Huge Moon over bay
    drawPixelRect(ctx, 138, 12, 24, 24, '#f7e7a8');
    drawPixelRect(ctx, 141, 15, 18, 18, '#fff8db');
    drawPixelRect(ctx, 144, 18, 4, 3, '#d9c582');
    // Far Ocean & twinkling harbor lights below
    drawPixelRect(ctx, 0, 74, 320, 32, '#0c1a36');
    [[46,84],[52,86],[60,85],[256,82],[264,84]].forEach(([lx, ly], i) => {
      drawPixelRect(ctx, lx, ly, 2, 2, Math.sin(t * 4 + i) > -0.3 ? '#ffd166' : '#c98924');
    });
    // Rocky Cliff Plateau
    ctx.fillStyle = '#252138';
    ctx.beginPath();
    ctx.moveTo(0, 100); ctx.lineTo(65, 86); ctx.lineTo(190, 90); ctx.lineTo(275, 84);
    ctx.lineTo(320, 96); ctx.lineTo(320, 148); ctx.lineTo(0, 148); ctx.fill();
    ctx.fillStyle = '#36304f';
    ctx.beginPath();
    ctx.moveTo(0, 108); ctx.lineTo(90, 94); ctx.lineTo(220, 96); ctx.lineTo(320, 104);
    ctx.lineTo(320, 148); ctx.lineTo(0, 148); ctx.fill();
    // Sandy patch on right with Red-Brown X Marks The Spot!
    drawPixelRect(ctx, 212, 114, 54, 22, '#6e573e');
    drawPixelRect(ctx, 218, 117, 42, 16, '#876b4b');
    ctx.strokeStyle = '#a82838';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(232, 120); ctx.lineTo(246, 130);
    ctx.moveTo(246, 120); ctx.lineTo(232, 130);
    ctx.stroke();
    // Windswept gnarled tree on left
    drawPixelRect(ctx, 22, 42, 8, 60, '#211824');
    drawPixelRect(ctx, 26, 36, 26, 8, '#172924');
    drawPixelRect(ctx, 10, 32, 34, 12, '#1e382e');
    drawPixelRect(ctx, 16, 24, 22, 10, '#26473a');
    // Lookout Campfire
    drawPixelRect(ctx, 124, 112, 14, 5, '#473021');
    const cf = 8 + Math.round(Math.sin(t * 11) * 2);
    drawPixelRect(ctx, 127, 112 - cf, 8, cf, '#e85d22');
    drawPixelRect(ctx, 129, 112 - cf + 3, 4, cf - 3, '#ffd54f');
    // Path down sign on left
    drawPixelRect(ctx, 10, 98, 4, 26, '#57351e');
    drawPixelRect(ctx, 2, 100, 18, 6, '#875430');
  } else if (bgId === 'beach') {
    // Sunny Tropical Beach
    drawPixelRect(ctx, 0, 0, 320, 64, '#3374b5');
    drawPixelRect(ctx, 0, 32, 320, 32, '#58b3e0');
    drawPixelRect(ctx, 246, 12, 20, 20, '#fff29c');
    drawPixelRect(ctx, 0, 62, 320, 32, '#1d8a8a');
    drawPixelRect(ctx, 0, 88, 320, 60, '#e6c57a');
    drawPixelRect(ctx, 0, 92, 320, 56, '#d9b162');
    // Palm Tree
    drawPixelRect(ctx, 42, 44, 7, 56, '#754626');
    drawPixelRect(ctx, 20, 36, 52, 10, '#2e8756');
    drawPixelRect(ctx, 30, 28, 34, 10, '#5ec468');
    // Shipwreck hull on right
    drawPixelRect(ctx, 228, 76, 58, 22, '#54331d');
    drawPixelRect(ctx, 250, 48, 3, 30, '#472a18');
  } else if (bgId === 'jungle') {
    // Voodoo Jungle
    drawPixelRect(ctx, 0, 0, 320, 148, '#0b2920');
    drawPixelRect(ctx, 0, 88, 320, 60, '#164230');
    for (let x = 8; x < 310; x += 38) {
      drawPixelRect(ctx, x, 0, 12, 92, '#1c120d');
      drawPixelRect(ctx, x - 12, 0, 36, 28, '#18523c');
    }
    // Voodoo Shack on stilts
    drawPixelRect(ctx, 188, 34, 72, 48, '#472a18');
    drawPixelRect(ctx, 180, 24, 88, 14, '#2e1a12');
    drawPixelRect(ctx, 214, 52, 18, 30, '#120b14');
    drawPixelRect(ctx, 198, 46, 10, 10, '#b5ebff');
    // Fireflies
    [[60,64],[120,76],[155,58],[280,72]].forEach(([fx, fy], i) => {
      const dy = Math.round(Math.sin(t * 3 + i * 2) * 3);
      drawPixelRect(ctx, fx, fy + dy, 2, 2, '#a9f06c');
    });
  } else if (bgId === 'ship') {
    // Pirate Ship Deck
    drawPixelRect(ctx, 0, 0, 320, 68, '#131638');
    drawPixelRect(ctx, 0, 64, 320, 22, '#19355c');
    // Wooden Railing & Deck
    drawPixelRect(ctx, 0, 74, 320, 14, '#59331c');
    drawPixelRect(ctx, 0, 88, 320, 60, '#754626');
    for (let y = 92; y < 148; y += 8) drawPixelRect(ctx, 0, y, 320, 1, '#4f2c16');
    // Main mast
    drawPixelRect(ctx, 152, 0, 14, 104, '#472a18');
    drawPixelRect(ctx, 102, 16, 114, 4, '#5c361e');
    // Ship Wheel
    drawPixelRect(ctx, 248, 66, 22, 22, '#3d2214');
    drawPixelRect(ctx, 252, 70, 14, 14, '#754626');
  } else {
    drawPixelRect(ctx, 0, 0, 320, 148, '#141126');
  }
}
