/**
 * HappyMonkey — Sprites héros / PNJ et export de personnage en data URL.
 * Fichier : js/render/characters/sprites.js
 */

function renderCharacterToDataUrl(cfg, artStyle) {
  const style = artStyle || (typeof project !== 'undefined' && project?.meta?.artStyle) || 'webgl_pbr';
  const c = document.createElement('canvas');
  if (style === 'retro_pixel') {
    c.width = 24; c.height = 36;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 24, 36);
    drawCustomCharacterSprite(ctx, 12, 34, 0.84, 1, 0, false, cfg, 0);
  } else if (style === 'thimbleweed_neo') {
    c.width = 48; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 64);
    drawThimbleweedCharacter(ctx, 24, 58, 1.42, 1, 0, false, cfg, 0, 'dock');
  } else if (style === 'webgl_pbr' && typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok) {
    c.width = 64; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    const glCv = HM_WEBGL.renderPortrait('tavern', cfg, 0.42, 0, false, 0, 128, 192);
    if (glCv) ctx.drawImage(glCv, 0, 0, 64, 96);
  } else {
    c.width = 56; c.height = 84;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, 56, 84);
    if (style === 'grim_25d' || style === 'webgl_pbr') {
      drawGrim3dCharacter(ctx, 28, 76, 1.85, 0.45, 0, false, cfg, 0);
    } else {
      drawMi3HdCharacter(ctx, 28, 76, 1.85, 1, 0, false, cfg, 0);
    }
  }
  return typeof c.toDataURL === 'function' ? c.toDataURL() : '';
}

function drawHeroSprite(ctx, x, y, scale, facing, walkFrame, talking, heroCfg, artStyle, yawRad, sceneBg, animDir, actionState) {
  if (typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(heroCfg)) {
    const actName = typeof actionState === 'string' && actionState ? actionState : (actionState ? 'action' : null);
    const stateName = actName || (talking ? 'talk' : (walkFrame > 0 ? 'walk' : 'idle'));
    const dir = animDir || (facing < 0 ? 'left' : 'right');
    drawAnimatedSpriteCycle(ctx, x, y, scale, heroCfg.spriteAnim, stateName, dir, facing, Date.now());
    return;
  }
  const style = artStyle || 'retro_pixel';
  if (style === 'mi3_hd') {
    drawMi3HdCharacter(ctx, x, y, scale, facing, walkFrame, talking, resolveHeroCharCfg(heroCfg), Date.now());
    return;
  }
  if (style === 'thimbleweed_neo') {
    drawThimbleweedCharacter(ctx, x, y, scale, facing, walkFrame, talking, resolveHeroCharCfg(heroCfg), Date.now(), sceneBg);
    return;
  }
  if (style === 'grim_25d' || style === 'webgl_pbr') {
    const yAng = typeof yawRad === 'number' ? yawRad : (facing >= 0 ? 0.55 : -0.55);
    drawGrim3dCharacter(ctx, x, y, scale, yAng, walkFrame, talking, resolveHeroCharCfg(heroCfg), Date.now(), sceneBg);
    return;
  }
  if (heroCfg && heroCfg.charConfig) {
    drawCustomCharacterSprite(ctx, x, y, scale, facing, walkFrame, talking, heroCfg.charConfig, Date.now());
    return;
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing * scale, scale);
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(-7, -2, 14, 4);
  const step = walkFrame % 4;
  const legL = step === 1 ? -2 : step === 3 ? 2 : 0;
  const legR = -legL;
  const bob = (step === 1 || step === 3) ? -1 : 0;
  const hair = heroCfg?.hairColor || '#f2c94c';
  const coat = heroCfg?.coatColor || '#2b5ea8';
  const pants = heroCfg?.pantsColor || '#2a223b';

  // Boots & Legs
  ctx.fillStyle = pants;
  ctx.fillRect(-4 + legL, -11, 3, 7);
  ctx.fillRect(1 + legR, -11, 3, 7);
  ctx.fillStyle = '#3b2012';
  ctx.fillRect(-5 + legL, -4, 4, 4);
  ctx.fillRect(1 + legR, -4, 4, 4);

  // Puffy Pirate Shirt & Coat
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(-4, -22 + bob, 8, 11);
  ctx.fillStyle = coat;
  ctx.fillRect(-5, -22 + bob, 3, 12);
  ctx.fillRect(2, -22 + bob, 3, 12);
  // Belt
  ctx.fillStyle = '#6b3a1c';
  ctx.fillRect(-5, -13 + bob, 10, 2);
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(-1, -13 + bob, 2, 2);

  // Arms
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(-7, -21 + bob + (legR > 0 ? 1 : 0), 2, 7);
  ctx.fillRect(5, -21 + bob + (legL > 0 ? 1 : 0), 2, 7);
  ctx.fillStyle = '#f2c6a0';
  ctx.fillRect(-7, -14 + bob, 2, 2);
  ctx.fillRect(5, -14 + bob, 2, 2);

  // Head
  ctx.fillStyle = '#f2c6a0';
  ctx.fillRect(-4, -30 + bob, 8, 8);
  // Hair & Ponytail
  ctx.fillStyle = hair;
  ctx.fillRect(-5, -32 + bob, 10, 4);
  ctx.fillRect(-6, -29 + bob, 2, 5); // ponytail on back
  // Eye
  ctx.fillStyle = '#14111c';
  ctx.fillRect(1, -27 + bob, 2, 2);
  // Mouth (animated when talking)
  if (talking && Math.floor(Date.now() / 130) % 2 === 0) {
    ctx.fillStyle = '#6b1d25';
    ctx.fillRect(1, -24 + bob, 3, 2);
  }
  ctx.restore();
}

function drawNpcSprite(ctx, x, y, scale, preset, facing, timeMs, talking, customDataUrl, charConfig, artStyle, yawRad, sceneBg, spriteAnim, actionState, walkFrame, animDir) {
  const wf = walkFrame || 0;
  if (spriteAnim && spriteAnim.enabled && typeof drawAnimatedSpriteCycle === 'function') {
    const stateName = (typeof actionState === 'string' && actionState) ? actionState : (talking ? 'talk' : (wf > 0 ? 'walk' : 'idle'));
    const dir = animDir || (facing < 0 ? 'left' : 'right');
    if (drawAnimatedSpriteCycle(ctx, x, y, scale, spriteAnim, stateName, dir, facing, timeMs || Date.now())) {
      return;
    }
    if (typeof countTotalSpriteFrames === 'function' && countTotalSpriteFrames(spriteAnim) > 0) return;
  }
  if (customDataUrl) {
    const img = getCachedImage(customDataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(facing * scale, scale);
      ctx.drawImage(img, -12, -32, 24, 32);
      ctx.restore();
    }
    // Conserver le sprite importé pendant son chargement, sans repli procédural clignotant.
    return;
  }
  const style = artStyle || 'retro_pixel';
  if (style === 'mi3_hd') {
    drawMi3HdCharacter(ctx, x, y, scale, facing, wf, talking, resolveNpcCharCfg(preset, charConfig), timeMs);
    return;
  }
  if (style === 'thimbleweed_neo') {
    drawThimbleweedCharacter(ctx, x, y, scale, facing, wf, talking, resolveNpcCharCfg(preset, charConfig), timeMs, sceneBg);
    return;
  }
  if (style === 'grim_25d' || style === 'webgl_pbr') {
    const yAng = typeof yawRad === 'number' ? yawRad : (facing >= 0 ? 0.52 : -0.52);
    drawGrim3dCharacter(ctx, x, y, scale, yAng, wf, talking, resolveNpcCharCfg(preset, charConfig), timeMs, sceneBg);
    return;
  }
  if (charConfig) {
    drawCustomCharacterSprite(ctx, x, y, scale, facing, wf, talking, charConfig, timeMs);
    return;
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing * scale, scale);
  const bob = preset === 'ghost' ? Math.round(Math.sin(timeMs / 300) * 2) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(-8, -2, 16, 4);

  if (preset === 'captain') {
    // Legs
    ctx.fillStyle = '#241b29';
    ctx.fillRect(-4, -10, 3, 10);
    ctx.fillRect(1, -10, 3, 10);
    // Red pirate coat
    ctx.fillStyle = '#a82838';
    ctx.fillRect(-6, -24, 12, 15);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-1, -23, 2, 13);
    ctx.fillRect(-6, -13, 12, 2);
    // Hook hand
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(6, -16, 3, 3);
    // Head & Bushy Beard
    ctx.fillStyle = '#e8b48e';
    ctx.fillRect(-4, -31, 8, 7);
    ctx.fillStyle = '#382218';
    ctx.fillRect(-5, -26, 10, 5);
    // Eyepatch
    ctx.fillStyle = '#111';
    ctx.fillRect(0, -29, 3, 2);
    // Tricorn Hat + Feather
    ctx.fillStyle = '#1a1423';
    ctx.fillRect(-7, -34, 14, 3);
    ctx.fillRect(-5, -37, 10, 4);
    ctx.fillStyle = '#f0544f';
    ctx.fillRect(-6, -39, 3, 4);
  } else if (preset === 'hermit') {
    // Cloak
    ctx.fillStyle = '#284a3d';
    ctx.fillRect(-6, -24, 12, 23);
    ctx.fillStyle = '#1c362c';
    ctx.fillRect(-5, -33, 10, 10);
    // Face & long white beard
    ctx.fillStyle = '#e8b994';
    ctx.fillRect(-3, -30, 6, 5);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(-3, -26, 6, 8);
    // Wooden staff
    ctx.fillStyle = '#754626';
    ctx.fillRect(7, -32, 2, 32);
    ctx.fillStyle = '#ffe57f';
    ctx.fillRect(6, -34, 4, 4);
  } else if (preset === 'ghost') {
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = '#2e8756';
    ctx.fillRect(-6, -24 + bob, 12, 18);
    ctx.fillStyle = '#6eff9e';
    ctx.fillRect(-4, -31 + bob, 8, 8);
    ctx.fillStyle = '#0b2920';
    ctx.fillRect(-6, -35 + bob, 12, 4);
    ctx.fillStyle = '#f0544f';
    ctx.fillRect(1, -29 + bob, 2, 2);
  } else if (preset === 'voodoo') {
    ctx.fillStyle = '#4e2a6e';
    ctx.fillRect(-6, -24, 12, 23);
    ctx.fillStyle = '#8c5a3c';
    ctx.fillRect(-4, -31, 8, 7);
    ctx.fillStyle = '#d94862';
    ctx.fillRect(-5, -35, 10, 5);
    ctx.fillStyle = '#f7d58b';
    ctx.fillRect(-1, -34, 2, 2);
  } else if (preset === 'parrot') {
    // Perch
    ctx.fillStyle = '#6b3e22';
    ctx.fillRect(-1, -14, 2, 14);
    ctx.fillRect(-5, -14, 10, 2);
    // Parrot body
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-3, -24, 6, 10);
    ctx.fillStyle = '#3374b5';
    ctx.fillRect(-4, -20, 3, 6);
    ctx.fillStyle = '#f7d58b';
    ctx.fillRect(2, -23, 3, 3);
  } else {
    // Merchant (Stan-style checkered jacket!)
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(-4, -10, 3, 10);
    ctx.fillRect(1, -10, 3, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-6, -24, 12, 14);
    ctx.fillStyle = '#facc15';
    for (let py = -23; py < -11; py += 3) ctx.fillRect(-5, py, 10, 1);
    ctx.fillStyle = '#f2c6a0';
    ctx.fillRect(-4, -31, 8, 7);
    ctx.fillStyle = '#754626';
    ctx.fillRect(-7, -33, 14, 2);
    ctx.fillRect(-4, -36, 8, 3);
  }
  if (talking && Math.floor(timeMs / 130) % 2 === 0) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(1, -26 + bob, 2, 2);
  }
  ctx.restore();
}
