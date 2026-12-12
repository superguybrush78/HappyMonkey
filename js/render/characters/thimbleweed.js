/**
 * HappyMonkey — Rendu des personnages « big-head » Thimbleweed Park.
 * Fichier : js/render/characters/thimbleweed.js
 */

// THIMBLEWEED PARK NEO-PIXEL "BIG-HEAD" CHARACTER RENDERER (Ron Gilbert / Gary Winnick style + Dynamic Rim Light!)
function drawThimbleweedCharacter(ctx, x, y, scale, facing, walkFrame, talking, cfg, timeMs, sceneBg) {
  const c = cfg || {};
  const now = timeMs || Date.now();
  const bodyType = c.bodyType || 'normal';
  const isGhost = bodyType === 'ghost';
  const isCalavera = bodyType === 'calavera';
  const sx = bodyType === 'stocky' ? 1.12 : (bodyType === 'small' ? 0.88 : 1.0);
  const sy = bodyType === 'tall' ? 1.08 : (bodyType === 'small' ? 0.86 : 1.0);
  const step = (walkFrame || 0) % 4;
  const legL = step === 1 ? -2 : step === 3 ? 2 : 0;
  const legR = -legL;
  const bob = (step === 1 || step === 3) ? -1 : 0;
  const ghostBob = isGhost ? Math.round(Math.sin(now / 260) * 2) - 2 : 0;
  const by = bob + ghostBob;

  const skin = isGhost ? '#7cf7b8' : (isCalavera ? '#f5efe0' : (c.skinColor || '#f2c6a0'));
  const hair = c.hairColor || '#f2c94c';
  const hatCol = c.hatColor || '#1c2432';
  const prim = c.primaryColor || '#2b5ea8';
  const sec = c.secondaryColor || '#f2efe9';
  const pants = c.pantsColor || '#1e2436';
  const outfit = c.outfitStyle || 'pirate';
  const hairStyle = c.hairStyle || 'ponytail';
  const hatStyle = c.hatStyle || 'none';
  const faceExtra = c.faceExtra || 'none';
  const prop = c.prop || 'none';
  const outCol = '#090b12';

  const px = (rx, ry, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
  };

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale((facing >= 0 ? 1 : -1) * scale * sx, scale * sy);

  // Soft HD Ground Contact Shadow (2017 lighting over crisp 1987 pixels!)
  const shG = ctx.createRadialGradient(1, 0, 1, 1, 0, 9.5);
  shG.addColorStop(0, isGhost ? 'rgba(80,255,175,0.34)' : 'rgba(0,0,0,0.55)');
  shG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shG;
  ctx.fillRect(-9, -3, 20, 6);

  if (isGhost) ctx.globalAlpha = 0.86;

  // 1. LEGS & BOOTS (1px outline + crisp pixel stride)
  px(-5 + legL, -10, 5, 10, outCol);
  px(0 + legR, -10, 5, 10, outCol);
  px(-4 + legL, -10, 3, 6, pants);
  px(1 + legR, -10, 3, 6, pants);
  px(-4 + legL, -4, 4, 3, '#1e161c'); // left shoe
  px(1 + legR, -4, 4, 3, '#1e161c');  // right shoe
  px(-3 + legL, -4, 2, 1, '#475569'); // shoe glint
  px(2 + legR, -4, 2, 1, '#475569');

  // 2. SLENDER NEO-PIXEL TORSO / TRENCHCOAT / OUTFIT
  const armL = step === 1 ? 1 : step === 3 ? -1 : 0;
  const armR = -armL;
  // Back arm
  px(-7, -20 + by + armL, 3, 9, outCol);
  px(-6, -19 + by + armL, 2, 6, outfit === 'vest' ? sec : prim);
  px(-6, -13 + by + armL, 2, 2, skin);

  // Torso outline + fill
  px(-5, -21 + by, 10, 12, outCol);
  if (outfit === 'robe') {
    px(-4, -20 + by, 8, 13, prim);
    px(-1, -20 + by, 2, 12, sec);
  } else if (outfit === 'armor') {
    px(-4, -20 + by, 8, 10, '#8a99ad');
    px(-3, -19 + by, 6, 3, '#cbd5e1');
    px(-4, -14 + by, 8, 2, prim);
  } else if (outfit === 'suit_checkered') {
    px(-4, -20 + by, 8, 10, prim);
    for (let cy = -20; cy < -10; cy += 2) px(-4 + ((cy & 2) ? 2 : 0), cy + by, 2, 2, sec);
    px(0, -19 + by, 2, 7, '#e11d48'); // bright tie
  } else {
    // Classic Thimbleweed Detective Coat / Pirate Coat
    px(-4, -20 + by, 8, 10, prim);
    px(-1, -20 + by, 3, 9, sec); // shirt/lapel front
    px(0, -19 + by, 1, 6, outfit === 'coat' ? '#f59e0b' : prim); // tie/buttons
    px(-4, -13 + by, 8, 2, '#2d1c16'); // belt
    px(0, -13 + by, 2, 2, '#facc15');  // brass buckle
  }
  // Front arm
  px(4, -20 + by + armR, 3, 9, outCol);
  px(4, -19 + by + armR, 2, 6, prim);
  px(4, -13 + by + armR, 2, 2, skin);

  // 3. SIGNATURE THIMBLEWEED PARK "BIG-HEAD" (12×12 expressive pixel head!)
  px(-6, -34 + by, 12, 13, outCol);
  px(-5, -33 + by, 10, 11, skin);
  // Chunky protruding pixel nose
  px(5, -28 + by, 2, 3, outCol);
  px(4, -28 + by, 2, 2, skin);
  // Ear on back of head
  px(-6, -28 + by, 2, 3, skin);

  // Expressive Blinking Big-Head Pixel Eyes!
  const blinking = (Math.floor(now / 170) % 24) === 0;
  if (isCalavera) {
    px(-1, -30 + by, 3, 3, '#120d16');
    px(3, -30 + by, 2, 3, '#120d16');
    px(0, -29 + by, 1, 1, '#facc15');
    px(3, -29 + by, 1, 1, '#facc15');
  } else if (!blinking) {
    px(-1, -30 + by, 3, 3, '#ffffff');
    px(3, -30 + by, 2, 3, '#ffffff');
    px(1, -29 + by, 1, 2, '#0d111a');
    px(4, -29 + by, 1, 2, '#0d111a');
  } else {
    px(-1, -29 + by, 3, 1, '#1e1824');
    px(3, -29 + by, 2, 1, '#1e1824');
  }

  // Expressive Talking Pixel Mouth
  if (talking && Math.floor(now / 115) % 2 === 0) {
    px(0, -25 + by, 4, 2, '#4a121b');
    px(1, -25 + by, 2, 1, '#fca5a5');
  } else if (isCalavera) {
    px(-1, -25 + by, 5, 2, '#1c1524');
    px(0, -25 + by, 1, 2, '#f5efe0'); px(2, -25 + by, 1, 2, '#f5efe0');
  } else {
    px(1, -25 + by, 3, 1, '#7c3f35');
  }

  // 4. CHUNKY NEO-PIXEL HAIR
  if (hairStyle !== 'bald') {
    px(-6, -35 + by, 12, 4, outCol);
    px(-5, -34 + by, 10, 3, hair);
    if (hairStyle === 'ponytail') {
      px(-7, -32 + by, 2, 6, hair);
    } else if (hairStyle === 'long') {
      px(-6, -32 + by, 3, 11, hair);
    } else if (hairStyle === 'spiky') {
      px(-4, -37 + by, 2, 3, hair); px(0, -38 + by, 2, 4, hair); px(3, -36 + by, 2, 2, hair);
    } else if (hairStyle === 'mohawk') {
      px(-1, -38 + by, 4, 5, hair);
    } else if (hairStyle === 'bob') {
      px(-6, -32 + by, 3, 8, hair); px(4, -32 + by, 2, 4, hair);
    } else if (hairStyle === 'curly') {
      px(-6, -35 + by, 12, 5, hair);
    }
  }

  // 5. FACE EXTRAS (Beard / Mustache / Glasses / Eyepatch)
  if (faceExtra === 'beard_full' || faceExtra === 'beard_long') {
    px(-3, -26 + by, 8, faceExtra === 'beard_long' ? 9 : 5, hair);
  } else if (faceExtra === 'mustache') {
    px(0, -26 + by, 5, 2, hair);
  } else if (faceExtra === 'goatee') {
    px(1, -24 + by, 3, 3, hair);
  } else if (faceExtra === 'eyepatch') {
    px(-5, -30 + by, 10, 1, '#090b12');
    px(2, -31 + by, 3, 4, '#090b12');
  } else if (faceExtra === 'glasses') {
    px(-2, -31 + by, 4, 4, '#0f172a'); px(2, -31 + by, 4, 4, '#0f172a');
    px(-1, -30 + by, 2, 2, '#67e8f9'); px(3, -30 + by, 2, 2, '#67e8f9');
  }

  // 6. HATS (Detective Fedora / Tricorn / Voodoo / Hood / Helmet / Bandana)
  if (hatStyle === 'tricorn' || hatStyle === 'captain_plume') {
    px(-8, -35 + by, 16, 3, outCol);
    px(-7, -34 + by, 14, 2, hatCol);
    px(-5, -38 + by, 10, 4, hatCol);
    px(-5, -35 + by, 10, 1, '#facc15');
    if (hatStyle === 'captain_plume') px(-7, -41 + by, 3, 5, '#e11d48');
  } else if (hatStyle === 'voodoo') {
    px(-7, -35 + by, 14, 2, hatCol);
    px(-4, -42 + by, 8, 7, hatCol);
    px(-4, -37 + by, 8, 2, '#facc15');
  } else if (hatStyle === 'hood') {
    px(-7, -35 + by, 13, 13, hatCol);
    px(-4, -32 + by, 9, 9, skin);
  } else if (hatStyle === 'crown') {
    px(-5, -38 + by, 10, 4, '#facc15');
    px(-4, -39 + by, 2, 2, '#fef08a'); px(0, -40 + by, 2, 3, '#fef08a'); px(3, -39 + by, 2, 2, '#fef08a');
  } else if (hatStyle === 'helmet') {
    px(-6, -36 + by, 12, 6, '#94a3b8');
    px(-5, -35 + by, 10, 2, '#e2e8f0');
  } else if (hatStyle === 'straw') {
    px(-8, -34 + by, 16, 2, '#eab308');
    px(-5, -37 + by, 10, 3, '#eab308');
    px(-5, -35 + by, 10, 1, '#dc2626');
  } else if (hatStyle === 'bandana') {
    px(-6, -34 + by, 12, 3, hatCol);
    px(-8, -32 + by, 3, 3, hatCol);
  }

  // 7. PROPS
  if (prop === 'cutlass') {
    px(6, -15 + by + armR, 2, 3, '#f59e0b');
    px(7, -18 + by + armR, 7, 2, '#e2e8f0');
  } else if (prop === 'staff') {
    px(6, -32 + by, 2, 30, '#6b3e26');
    px(5, -35 + by, 4, 4, '#fde047');
  } else if (prop === 'lantern') {
    px(6, -13 + by + armR, 4, 5, '#fde047');
    px(6, -14 + by + armR, 4, 1, '#334155');
  } else if (prop === 'mug') {
    px(6, -15 + by + armR, 4, 4, '#92400e');
    px(6, -16 + by + armR, 4, 1, '#fef3c7');
  } else if (prop === 'parrot') {
    px(-8, -26 + by, 4, 5, '#ef4444');
    px(-5, -25 + by, 2, 2, '#facc15');
  }

  // 8. THIMBLEWEED PARK REAL-TIME DYNAMIC LIGHTING RIM OVER PIXEL CHARACTER!
  const bg = sceneBg || 'dock';
  const rimCol = bg === 'tavern' ? 'rgba(255, 110, 185, 0.38)'
    : (bg === 'desert' ? 'rgba(72, 226, 255, 0.36)'
    : (bg === 'ship' ? 'rgba(130, 224, 255, 0.36)' : 'rgba(255, 218, 120, 0.36)'));
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rimCol;
  ctx.fillRect(-5, -33 + by, 1.4, 11);
  ctx.fillRect(-4, -20 + by, 1.4, 10);
  if (prop === 'lantern' || prop === 'staff') {
    const lg = ctx.createRadialGradient(7, -12 + by, 1, 7, -12 + by, 14);
    lg.addColorStop(0, 'rgba(255, 224, 110, 0.48)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(-7, -26 + by, 28, 28);
  }

  ctx.restore();
}
