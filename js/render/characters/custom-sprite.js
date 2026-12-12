/**
 * HappyMonkey — Sprite de personnage personnalisé (générateur).
 * Fichier : js/render/characters/custom-sprite.js
 */

function drawCustomCharacterSprite(ctx, x, y, scale, facing, walkFrame, talking, cfg, timeMs) {
  const c = cfg || {};
  const now = timeMs || Date.now();
  const bodyType = c.bodyType || 'normal';
  const isGhost = bodyType === 'ghost';
  const sx = bodyType === 'stocky' ? 1.18 : (bodyType === 'small' ? 0.88 : 1.0);
  const sy = bodyType === 'tall' ? 1.14 : (bodyType === 'small' ? 0.84 : 1.0);
  const step = (walkFrame || 0) % 4;
  const legL = step === 1 ? -2 : step === 3 ? 2 : 0;
  const legR = -legL;
  const walkBob = (step === 1 || step === 3) ? -1 : 0;
  const ghostBob = isGhost ? Math.round(Math.sin(now / 280) * 2) - 2 : 0;
  const bob = walkBob + ghostBob;

  const skin = isGhost ? '#74f5a8' : (c.skinColor || '#f2c6a0');
  const hair = c.hairColor || '#f2c94c';
  const hatCol = c.hatColor || '#1e1929';
  const prim = c.primaryColor || '#2b5ea8';
  const sec = c.secondaryColor || '#f2efe9';
  const pants = c.pantsColor || '#2a223b';
  const outfit = c.outfitStyle || 'pirate';
  const hairStyle = c.hairStyle || 'ponytail';
  const hatStyle = c.hatStyle || 'none';
  const faceExtra = c.faceExtra || 'none';
  const prop = c.prop || 'none';

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing * scale * sx, scale * sy);

  // Ground shadow
  ctx.fillStyle = isGhost ? 'rgba(60,255,155,0.28)' : 'rgba(0,0,0,0.4)';
  ctx.fillRect(-7, -2, 14, 4);

  if (isGhost) ctx.globalAlpha = 0.84;

  // 1. LEGS & BOOTS (unless robe or ghost tail)
  if (isGhost) {
    ctx.fillStyle = prim;
    ctx.fillRect(-5, -13 + bob, 10, 8);
    ctx.fillRect(-4, -5 + bob, 3, 3);
    ctx.fillRect(1, -6 + bob, 3, 4);
  } else if (outfit === 'robe') {
    ctx.fillStyle = prim;
    ctx.fillRect(-6, -22 + bob, 12, 20);
    ctx.fillStyle = sec;
    ctx.fillRect(-1, -22 + bob, 2, 20);
    ctx.fillStyle = '#3b2012';
    ctx.fillRect(-4 + legL, -3, 3, 3);
    ctx.fillRect(1 + legR, -3, 3, 3);
  } else {
    ctx.fillStyle = pants;
    ctx.fillRect(-4 + legL, -11, 3, 7);
    ctx.fillRect(1 + legR, -11, 3, 7);
    ctx.fillStyle = '#3b2012';
    ctx.fillRect(-5 + legL, -4, 4, 4);
    ctx.fillRect(1 + legR, -4, 4, 4);
  }

  // 2. TORSO / OUTFIT
  if (outfit === 'coat') {
    ctx.fillStyle = prim;
    ctx.fillRect(-6, -23 + bob, 12, 14);
    ctx.fillStyle = sec;
    ctx.fillRect(-2, -22 + bob, 4, 11);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-6, -13 + bob, 12, 2);
    ctx.fillRect(-1, -21 + bob, 2, 2);
    ctx.fillRect(-1, -17 + bob, 2, 2);
  } else if (outfit === 'robe') {
    ctx.fillStyle = prim;
    ctx.fillRect(-6, -23 + bob, 12, 14);
    ctx.fillStyle = sec;
    ctx.fillRect(-5, -14 + bob, 10, 2);
  } else if (outfit === 'vest') {
    ctx.fillStyle = sec;
    ctx.fillRect(-5, -22 + bob, 10, 11);
    ctx.fillStyle = prim;
    ctx.fillRect(-5, -22 + bob, 3, 10);
    ctx.fillRect(2, -22 + bob, 3, 10);
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(-5, -13 + bob, 10, 2);
  } else if (outfit === 'armor') {
    ctx.fillStyle = prim;
    ctx.fillRect(-6, -23 + bob, 12, 12);
    ctx.fillStyle = sec;
    ctx.fillRect(-5, -22 + bob, 10, 2);
    ctx.fillRect(-1, -21 + bob, 2, 9);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-7, -23 + bob, 3, 4);
    ctx.fillRect(4, -23 + bob, 3, 4);
  } else if (outfit === 'suit_checkered') {
    ctx.fillStyle = prim;
    ctx.fillRect(-6, -23 + bob, 12, 13);
    ctx.fillStyle = sec;
    for (let py = -22; py <= -12; py += 3) {
      ctx.fillRect(-5, py + bob, 10, 1);
    }
    ctx.fillRect(-2, -22 + bob, 1, 11);
    ctx.fillRect(2, -22 + bob, 1, 11);
  } else if (outfit === 'stillsuit') {
    ctx.fillStyle = prim;
    ctx.fillRect(-5, -23 + bob, 10, 13);
    ctx.fillStyle = sec;
    ctx.fillRect(-4, -21 + bob, 8, 2);
    ctx.fillRect(-2, -19 + bob, 4, 7);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-5, -13 + bob, 10, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, -19 + bob, 1, 5);
  } else {
    // Classic Pirate puffy shirt + open coat
    ctx.fillStyle = sec;
    ctx.fillRect(-4, -22 + bob, 8, 11);
    ctx.fillStyle = prim;
    ctx.fillRect(-5, -22 + bob, 3, 12);
    ctx.fillRect(2, -22 + bob, 3, 12);
    ctx.fillStyle = '#6b3a1c';
    ctx.fillRect(-5, -13 + bob, 10, 2);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-1, -13 + bob, 2, 2);
  }

  // 3. ARMS
  const armColor = (outfit === 'pirate' || outfit === 'vest') ? sec : prim;
  const armSwingL = legR > 0 ? 1 : 0;
  const armSwingR = legL > 0 ? 1 : 0;
  ctx.fillStyle = armColor;
  ctx.fillRect(-7, -21 + bob + armSwingL, 2, 7);
  ctx.fillRect(5, -21 + bob + armSwingR, 2, 7);
  ctx.fillStyle = skin;
  ctx.fillRect(-7, -14 + bob + armSwingL, 2, 2);
  if (prop === 'hook') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(5, -15 + bob + armSwingR, 3, 2);
    ctx.fillRect(7, -17 + bob + armSwingR, 2, 3);
  } else {
    ctx.fillRect(5, -14 + bob + armSwingR, 2, 2);
  }

  // 4. HEAD
  ctx.fillStyle = skin;
  ctx.fillRect(-4, -30 + bob, 8, 8);

  // 5. HAIR
  ctx.fillStyle = hair;
  if (hairStyle === 'ponytail') {
    ctx.fillRect(-5, -32 + bob, 10, 4);
    ctx.fillRect(-6, -29 + bob, 2, 6);
  } else if (hairStyle === 'spiky') {
    ctx.fillRect(-5, -32 + bob, 10, 3);
    ctx.fillRect(-4, -34 + bob, 2, 2);
    ctx.fillRect(-1, -35 + bob, 2, 3);
    ctx.fillRect(2, -34 + bob, 2, 2);
  } else if (hairStyle === 'long') {
    ctx.fillRect(-5, -32 + bob, 10, 4);
    ctx.fillRect(-6, -29 + bob, 2, 10);
    ctx.fillRect(-5, -24 + bob, 2, 5);
  } else if (hairStyle === 'bob') {
    ctx.fillRect(-5, -32 + bob, 10, 4);
    ctx.fillRect(-5, -29 + bob, 2, 6);
    ctx.fillRect(3, -29 + bob, 2, 4);
  } else if (hairStyle === 'mohawk') {
    ctx.fillRect(-2, -35 + bob, 4, 5);
    ctx.fillRect(-3, -32 + bob, 2, 2);
  } else if (hairStyle === 'curly') {
    ctx.fillRect(-6, -33 + bob, 12, 5);
    ctx.fillRect(-6, -29 + bob, 3, 4);
  }

  // 6. EYES & FACE EXTRAS
  ctx.fillStyle = isGhost ? '#ef4444' : '#14111c';
  ctx.fillRect(1, -27 + bob, 2, 2);

  if (faceExtra === 'eyepatch') {
    ctx.fillStyle = '#111111';
    ctx.fillRect(-4, -28 + bob, 8, 1);
    ctx.fillRect(0, -28 + bob, 3, 3);
  } else if (faceExtra === 'glasses') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1, -28 + bob, 5, 1);
    ctx.fillRect(-1, -26 + bob, 5, 1);
    ctx.fillStyle = 'rgba(125,211,252,0.75)';
    ctx.fillRect(0, -27 + bob, 3, 1);
  } else if (faceExtra === 'scar') {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-1, -28 + bob, 1, 4);
    ctx.fillRect(0, -26 + bob, 1, 2);
  } else if (faceExtra === 'mustache') {
    ctx.fillStyle = hair;
    ctx.fillRect(-1, -24 + bob, 6, 2);
  } else if (faceExtra === 'goatee') {
    ctx.fillStyle = hair;
    ctx.fillRect(0, -24 + bob, 4, 3);
  } else if (faceExtra === 'beard_full') {
    ctx.fillStyle = hair;
    ctx.fillRect(-4, -25 + bob, 9, 4);
    ctx.fillRect(-3, -22 + bob, 7, 2);
  } else if (faceExtra === 'beard_long') {
    ctx.fillStyle = hair;
    ctx.fillRect(-4, -25 + bob, 9, 4);
    ctx.fillRect(-3, -21 + bob, 7, 6);
    ctx.fillRect(-1, -15 + bob, 4, 2);
  }

  // Talking mouth animation
  if (talking && Math.floor(now / 130) % 2 === 0) {
    ctx.fillStyle = '#6b1d25';
    ctx.fillRect(1, -24 + bob, 3, 2);
  }

  // 7. HAT / HEADGEAR
  if (hatStyle === 'tricorn') {
    ctx.fillStyle = hatCol;
    ctx.fillRect(-7, -33 + bob, 14, 3);
    ctx.fillRect(-5, -36 + bob, 10, 4);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-6, -33 + bob, 12, 1);
  } else if (hatStyle === 'captain_plume') {
    ctx.fillStyle = hatCol;
    ctx.fillRect(-8, -33 + bob, 16, 3);
    ctx.fillRect(-5, -37 + bob, 10, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-7, -40 + bob, 3, 6);
    ctx.fillRect(-5, -41 + bob, 2, 3);
  } else if (hatStyle === 'bandana') {
    ctx.fillStyle = hatCol;
    ctx.fillRect(-5, -32 + bob, 10, 3);
    ctx.fillRect(-7, -30 + bob, 2, 3);
  } else if (hatStyle === 'voodoo') {
    ctx.fillStyle = hatCol;
    ctx.fillRect(-7, -33 + bob, 14, 2);
    ctx.fillRect(-4, -39 + bob, 8, 6);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-4, -34 + bob, 8, 1);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-1, -37 + bob, 2, 2);
  } else if (hatStyle === 'hood') {
    ctx.fillStyle = hatCol;
    ctx.fillRect(-6, -33 + bob, 12, 4);
    ctx.fillRect(-6, -30 + bob, 3, 9);
  } else if (hatStyle === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, -34 + bob, 8, 3);
    ctx.fillRect(-4, -36 + bob, 2, 2);
    ctx.fillRect(-1, -37 + bob, 2, 3);
    ctx.fillRect(2, -36 + bob, 2, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, -33 + bob, 1, 1);
  } else if (hatStyle === 'helmet') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-5, -33 + bob, 10, 5);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-5, -30 + bob, 10, 1);
    ctx.fillStyle = hatCol;
    ctx.fillRect(-1, -36 + bob, 3, 3);
  } else if (hatStyle === 'straw') {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-8, -32 + bob, 16, 2);
    ctx.fillRect(-4, -35 + bob, 8, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-4, -33 + bob, 8, 1);
  }

  // 8. PROPS & COMPANIONS
  if (prop === 'cutlass') {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(6, -15 + bob + armSwingR, 2, 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(7, -23 + bob + armSwingR, 2, 8);
    ctx.fillRect(8, -25 + bob + armSwingR, 1, 3);
  } else if (prop === 'mug') {
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(6, -16 + bob + armSwingR, 4, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6, -18 + bob + armSwingR, 4, 2);
  } else if (prop === 'staff') {
    ctx.fillStyle = '#754626';
    ctx.fillRect(7, -33 + bob, 2, 33);
    ctx.fillStyle = '#ffe57f';
    ctx.fillRect(6, -35 + bob, 4, 4);
  } else if (prop === 'lantern') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(6, -14 + bob + armSwingR, 4, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(7, -13 + bob + armSwingR, 2, 4);
  } else if (prop === 'map') {
    ctx.fillStyle = '#f5deb3';
    ctx.fillRect(5, -17 + bob + armSwingR, 6, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(7, -15 + bob + armSwingR, 2, 1);
  } else if (prop === 'parrot') {
    const wing = Math.floor(now / 360) % 2;
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-9, -28 + bob, 4, 6);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(-10, -26 + bob + wing, 2, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-5, -27 + bob, 2, 2);
  }

  ctx.restore();
}
