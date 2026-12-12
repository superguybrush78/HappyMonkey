/**
 * HappyMonkey — Rendu des personnages style MI3 HD.
 * Fichier : js/render/characters/mi3-hd.js
 */

// MONKEY ISLAND 3 HD HAND-PAINTED CEL-SHADED CHARACTER RENDERER
function drawMi3HdCharacter(ctx, x, y, scale, facing, walkFrame, talking, cfg, timeMs) {
  const c = cfg || {};
  const now = timeMs || Date.now();
  const t = now / 1000;
  const bodyType = c.bodyType || 'normal';
  const isGhost = bodyType === 'ghost';
  const isCalavera = bodyType === 'calavera';
  const sx = bodyType === 'stocky' ? 1.18 : (bodyType === 'small' ? 0.86 : 1.0);
  const sy = bodyType === 'tall' ? 1.13 : (bodyType === 'small' ? 0.84 : 1.0);

  const stridePhase = (walkFrame || 0) * (Math.PI / 2);
  const legSwing = walkFrame ? Math.sin(stridePhase) * 3.2 : 0;
  const walkBob = walkFrame ? -Math.abs(Math.sin(stridePhase)) * 1.4 : Math.sin(t * 2.4) * 0.35;
  const ghostBob = isGhost ? Math.sin(t * 3.2) * 2.4 - 2.5 : 0;
  const bob = walkBob + ghostBob;

  const skin = isGhost ? '#74f5a8' : (isCalavera ? '#f7f3e6' : (c.skinColor || '#f2c6a0'));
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
  ctx.translate(x, y);
  ctx.scale(facing * scale * sx, scale * sy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = '#181020';

  // Soft elliptical contact shadow
  ctx.fillStyle = isGhost ? 'rgba(72,255,168,0.28)' : 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();

  if (isGhost) ctx.globalAlpha = 0.86;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.9;

  // 1. BACK ARM
  const armCol = (outfit === 'pirate' || outfit === 'vest') ? sec : prim;
  ctx.save();
  ctx.translate(-4.5, -21 + bob);
  ctx.rotate((-legSwing * 0.14) - 0.12);
  ctx.fillStyle = armCol;
  ctx.beginPath(); ctx.roundRect(-2.2, 0, 3.6, 8.5, 1.8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-0.4, 9.2, 1.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // 2. LEGS & PIRATE BOOTS (or Flowing Robe / Ghost Tail)
  if (isGhost) {
    const gTail = ctx.createLinearGradient(0, -14 + bob, 0, -2 + bob);
    gTail.addColorStop(0, prim); gTail.addColorStop(1, 'rgba(74,222,128,0.2)');
    ctx.fillStyle = gTail;
    ctx.beginPath();
    ctx.moveTo(-6, -13 + bob); ctx.lineTo(6, -13 + bob);
    ctx.quadraticCurveTo(7, -5 + bob, 3, -2 + bob);
    ctx.quadraticCurveTo(0, -6 + bob, -3, -2 + bob);
    ctx.quadraticCurveTo(-7, -5 + bob, -6, -13 + bob);
    ctx.fill(); ctx.stroke();
  } else if (outfit === 'robe') {
    ctx.fillStyle = prim;
    ctx.beginPath();
    ctx.moveTo(-5.5, -21 + bob); ctx.lineTo(5.5, -21 + bob);
    ctx.quadraticCurveTo(8, -9 + bob, 7.2, -1); ctx.lineTo(-7.2, -1);
    ctx.quadraticCurveTo(-8, -9 + bob, -5.5, -21 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sec;
    ctx.beginPath(); ctx.moveTo(-1.4, -21 + bob); ctx.lineTo(1.4, -21 + bob); ctx.lineTo(2.4, -1); ctx.lineTo(-2.4, -1); ctx.closePath(); ctx.fill();
  } else {
    // Back leg & Front leg with cuffed cartoon boots
    [-1, 1].forEach(side => {
      const lx = side < 0 ? -2.4 - legSwing * 0.7 : 2.4 + legSwing * 0.7;
      ctx.fillStyle = pants;
      ctx.beginPath(); ctx.roundRect(lx - 1.8, -12, 3.6, 8, 1.4); ctx.fill(); ctx.stroke();
      // Boot with flared cuff & toe
      ctx.fillStyle = '#3b2113';
      ctx.beginPath();
      ctx.moveTo(lx - 2.1, -5.5); ctx.lineTo(lx + 2.1, -5.5);
      ctx.lineTo(lx + 2.4, -1.5); ctx.quadraticCurveTo(lx + 4.4, -0.5, lx + 3.2, 0.5);
      ctx.lineTo(lx - 2.2, 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
  }

  // 3. TORSO / FLARED COAT / SUIT
  if (outfit === 'coat') {
    ctx.fillStyle = prim;
    ctx.beginPath();
    ctx.moveTo(-5.5, -23 + bob); ctx.lineTo(5.5, -23 + bob);
    ctx.lineTo(7.4, -9 + bob); ctx.lineTo(-7.4, -9 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Inner shirt lapel & gold buttons
    ctx.fillStyle = sec;
    ctx.beginPath(); ctx.moveTo(-2.2, -23 + bob); ctx.lineTo(2.2, -23 + bob); ctx.lineTo(1.4, -12 + bob); ctx.lineTo(-1.4, -12 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-6.5, -13.5 + bob, 13, 2.2); ctx.strokeRect(-6.5, -13.5 + bob, 13, 2.2);
  } else if (outfit === 'armor') {
    ctx.fillStyle = prim;
    ctx.beginPath(); ctx.roundRect(-6.2, -23.5 + bob, 12.4, 12.5, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sec;
    ctx.beginPath(); ctx.moveTo(-4, -22 + bob); ctx.lineTo(4, -22 + bob); ctx.lineTo(0, -14 + bob); ctx.closePath(); ctx.fill();
    // Pauldrons
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(-6, -21.5 + bob, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(6, -21.5 + bob, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (outfit === 'suit_checkered') {
    ctx.fillStyle = prim;
    ctx.beginPath(); ctx.roundRect(-5.8, -23.5 + bob, 11.6, 13.5, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = sec; ctx.lineWidth = 0.85;
    for (let py = -21; py <= -12; py += 3) { ctx.beginPath(); ctx.moveTo(-5, py + bob); ctx.lineTo(5, py + bob); ctx.stroke(); }
    for (let px = -3; px <= 3; px += 3) { ctx.beginPath(); ctx.moveTo(px, -23 + bob); ctx.lineTo(px, -10.5 + bob); ctx.stroke(); }
    ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
  } else if (outfit === 'stillsuit') {
    ctx.fillStyle = prim;
    ctx.beginPath(); ctx.roundRect(-5.4, -23.5 + bob, 10.8, 13, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = sec;
    ctx.beginPath(); ctx.roundRect(-3.6, -22 + bob, 7.2, 8.5, 1.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(-0.8, -20.5 + bob, 1.6, 5.5);
  } else if (outfit !== 'robe') {
    // Billowing MI3 Pirate Shirt + Open Vest/Coat
    ctx.fillStyle = sec;
    ctx.beginPath(); ctx.roundRect(-5, -23 + bob, 10, 11.5, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = prim;
    ctx.beginPath(); ctx.moveTo(-5.8, -23 + bob); ctx.lineTo(-1.8, -23 + bob); ctx.lineTo(-2.6, -10.5 + bob); ctx.lineTo(-6.4, -10.5 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.8, -23 + bob); ctx.lineTo(5.8, -23 + bob); ctx.lineTo(6.4, -10.5 + bob); ctx.lineTo(2.6, -10.5 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Sash / Belt + Gold Buckle
    ctx.fillStyle = '#6b3a1c'; ctx.beginPath(); ctx.roundRect(-5.8, -13.2 + bob, 11.6, 2.4, 1); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5c542'; ctx.fillRect(-1.4, -13.4 + bob, 2.8, 2.8); ctx.strokeRect(-1.4, -13.4 + bob, 2.8, 2.8);
  }

  // 4. HEAD (Expressive Cartoon Oval OR Grim Fandango Calavera Skull)
  ctx.fillStyle = skin;
  if (isCalavera) {
    ctx.beginPath();
    ctx.arc(0, -28.2 + bob, 4.9, Math.PI, 0);
    ctx.lineTo(4.2, -24.5 + bob); ctx.lineTo(2.9, -22.2 + bob); ctx.lineTo(-2.9, -22.2 + bob); ctx.lineTo(-4.2, -24.5 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Hollow Calavera eye sockets & nose + teeth lines
    ctx.fillStyle = '#140f1c';
    ctx.beginPath(); ctx.ellipse(2.1, -27.4 + bob, 1.5, 1.8, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-1.2, -27.4 + bob, 1.3, 1.6, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1.2, -25.4 + bob); ctx.lineTo(2.2, -25.4 + bob); ctx.lineTo(1.7, -26.5 + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#140f1c'; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-1.5, -23.6 + bob); ctx.lineTo(3.2, -23.6 + bob); ctx.stroke();
    if (talking && Math.floor(now / 130) % 2 === 0) {
      ctx.fillStyle = '#140f1c'; ctx.fillRect(-1, -23.8 + bob, 3.8, 1.8);
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -27 + bob, 4.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Subtle cartoon cheek highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(1.5, -28.4 + bob, 2, 1.4, -0.3, 0, Math.PI * 2); ctx.fill();

    // Expressive Eyes with automatic blinking!
    const blinking = (Math.floor(now / 120) % 29 === 0);
    if (blinking) {
      ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(0.8, -27.2 + bob); ctx.lineTo(3.4, -27.2 + bob); ctx.stroke();
    } else {
      ctx.fillStyle = isGhost ? '#ef4444' : '#ffffff';
      ctx.beginPath(); ctx.ellipse(2.1, -27.4 + bob, 1.4, 1.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isGhost ? '#7f1d1d' : '#14111c';
      ctx.beginPath(); ctx.arc(2.5, -27.3 + bob, 0.75, 0, Math.PI * 2); ctx.fill();
    }
    // Expressive eyebrow
    ctx.strokeStyle = hair; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0.6, -29.4 + bob); ctx.quadraticCurveTo(2.2, -30.2 + bob, 3.8, -29.2 + bob); ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 0.9;

    // Animated Talking Mouth
    if (talking && Math.floor(now / 125) % 2 === 0) {
      ctx.fillStyle = '#6b1d25';
      ctx.beginPath(); ctx.ellipse(2.1, -24 + bob, 1.8, 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0.8, -24.1 + bob); ctx.quadraticCurveTo(2.2, -23.5 + bob, 3.4, -24.2 + bob); ctx.stroke();
    }
  }

  // 5. SCULPTED HAIR (unless Calavera skull or bald)
  if (!isCalavera && hairStyle !== 'bald') {
    ctx.fillStyle = hair;
    if (hairStyle === 'ponytail') {
      ctx.beginPath(); ctx.arc(0, -29.2 + bob, 5.1, Math.PI * 0.92, Math.PI * 2.08); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4.8, -29 + bob); ctx.quadraticCurveTo(-8.5, -27 + bob, -6.5, -21 + bob); ctx.quadraticCurveTo(-4.2, -24 + bob, -4.4, -27 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hairStyle === 'spiky') {
      ctx.beginPath(); ctx.moveTo(-5, -29 + bob); ctx.lineTo(-4.5, -34 + bob); ctx.lineTo(-1.5, -32 + bob); ctx.lineTo(0.5, -35.5 + bob); ctx.lineTo(2.5, -32 + bob); ctx.lineTo(5.2, -33.5 + bob); ctx.lineTo(4.8, -29 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hairStyle === 'long') {
      ctx.beginPath(); ctx.arc(0, -29.2 + bob, 5.2, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(4.6, -24 + bob); ctx.lineTo(-5.8, -18 + bob); ctx.quadraticCurveTo(-7.2, -24 + bob, -5.2, -29 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hairStyle === 'bob') {
      ctx.beginPath(); ctx.arc(0, -29.2 + bob, 5.3, Math.PI * 0.8, Math.PI * 2.2); ctx.lineTo(4.8, -23.5 + bob); ctx.lineTo(-4.8, -23.5 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hairStyle === 'mohawk') {
      ctx.beginPath(); ctx.moveTo(-2.2, -31 + bob); ctx.quadraticCurveTo(0, -37 + bob, 3.2, -31 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hairStyle === 'curly') {
      [[-4, -30], [-1.5, -32], [1.8, -32], [4.2, -30], [-5.2, -27.5]].forEach(([hx, hy]) => {
        ctx.beginPath(); ctx.arc(hx, hy + bob, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
  }

  // 6. FACE EXTRAS (Beards, Eyepatch, Glasses, Scar)
  if (faceExtra === 'eyepatch') {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-4.5, -28.5 + bob); ctx.lineTo(4.5, -27 + bob); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(2.1, -27.4 + bob, 1.9, 1.9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (faceExtra === 'glasses') {
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.8;
    ctx.fillStyle = 'rgba(125,211,252,0.45)';
    ctx.beginPath(); ctx.arc(2.1, -27.4 + bob, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (faceExtra === 'scar') {
    ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-0.5, -29 + bob); ctx.lineTo(0.8, -24.5 + bob); ctx.stroke();
  } else if (faceExtra === 'mustache') {
    ctx.fillStyle = hair; ctx.strokeStyle = ink; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(-0.8, -24.8 + bob); ctx.quadraticCurveTo(2.2, -26.2 + bob, 5.2, -24.2 + bob); ctx.quadraticCurveTo(2.2, -23.6 + bob, -0.8, -24.8 + bob); ctx.fill(); ctx.stroke();
  } else if (faceExtra === 'goatee') {
    ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(0.4, -23.5 + bob); ctx.lineTo(3.8, -23.5 + bob); ctx.lineTo(2.1, -20.5 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (faceExtra === 'beard_full') {
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.moveTo(-4.2, -26 + bob); ctx.quadraticCurveTo(0, -19.5 + bob, 5, -25.2 + bob); ctx.quadraticCurveTo(1.5, -24.2 + bob, -4.2, -26 + bob); ctx.fill(); ctx.stroke();
  } else if (faceExtra === 'beard_long') {
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.moveTo(-4.2, -26 + bob); ctx.quadraticCurveTo(-2, -16 + bob, 1.5, -14 + bob); ctx.quadraticCurveTo(5, -18 + bob, 5, -25.2 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // 7. EXPRESSIVE CARTOON HATS
  ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
  if (hatStyle === 'tricorn' || hatStyle === 'captain_plume') {
    ctx.fillStyle = hatCol;
    ctx.beginPath();
    ctx.moveTo(-8.5, -31 + bob); ctx.quadraticCurveTo(0, -34 + bob, 8.8, -31.5 + bob);
    ctx.quadraticCurveTo(5, -38.5 + bob, 0, -37.2 + bob);
    ctx.quadraticCurveTo(-5, -38.5 + bob, -8.5, -31 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-7.2, -31.5 + bob); ctx.quadraticCurveTo(0, -33.5 + bob, 7.6, -31.8 + bob); ctx.stroke();
    if (hatStyle === 'captain_plume') {
      ctx.fillStyle = '#ef4444'; ctx.strokeStyle = ink; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-5, -35 + bob); ctx.quadraticCurveTo(-11, -42 + bob, -3.5, -43 + bob); ctx.quadraticCurveTo(-2, -38 + bob, -4, -35 + bob); ctx.fill(); ctx.stroke();
    }
  } else if (hatStyle === 'bandana') {
    ctx.fillStyle = hatCol;
    ctx.beginPath(); ctx.roundRect(-5.2, -32.2 + bob, 10.4, 3.2, 1.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -30.5 + bob); ctx.lineTo(-8.5, -28 + bob); ctx.lineTo(-6.8, -26.2 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (hatStyle === 'voodoo') {
    ctx.fillStyle = hatCol;
    ctx.beginPath(); ctx.ellipse(0, -31.5 + bob, 8, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4.4, -31.8 + bob); ctx.lineTo(-5.2, -40.5 + bob); ctx.lineTo(5.2, -40.5 + bob); ctx.lineTo(4.4, -31.8 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5c542'; ctx.fillRect(-4.6, -33.8 + bob, 9.2, 1.8);
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, -36.8 + bob, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (hatStyle === 'hood') {
    ctx.fillStyle = hatCol;
    ctx.beginPath(); ctx.arc(0, -28 + bob, 6.2, Math.PI * 0.65, Math.PI * 2.1); ctx.lineTo(-6.2, -21 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (hatStyle === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-4.5, -31.5 + bob); ctx.lineTo(-5, -36.5 + bob); ctx.lineTo(-2, -34 + bob); ctx.lineTo(0, -37.5 + bob); ctx.lineTo(2, -34 + bob); ctx.lineTo(5, -36.5 + bob); ctx.lineTo(4.5, -31.5 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (hatStyle === 'helmet') {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(0, -29 + bob, 5.5, Math.PI, 0); ctx.lineTo(5.5, -27 + bob); ctx.lineTo(-5.5, -27 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hatCol; ctx.beginPath(); ctx.moveTo(-1, -34.5 + bob); ctx.quadraticCurveTo(0, -38.5 + bob, 3, -34.5 + bob); ctx.fill(); ctx.stroke();
  } else if (hatStyle === 'straw') {
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.ellipse(0, -31 + bob, 8.8, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -31.5 + bob, 4.6, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.fillRect(-4.6, -32.2 + bob, 9.2, 1.4);
  }

  // 8. FRONT ARM & ILLUSTRATED PROPS
  ctx.save();
  ctx.translate(4.6, -21 + bob);
  ctx.rotate(legSwing * 0.14 + 0.1);
  ctx.fillStyle = armCol;
  ctx.beginPath(); ctx.roundRect(-1.4, 0, 3.6, 8.5, 1.8); ctx.fill(); ctx.stroke();
  if (prop === 'hook') {
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(1.2, 9.8, 2.2, -0.4, Math.PI * 1.1); ctx.stroke();
  } else {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0.4, 9.2, 1.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Held Props
  ctx.strokeStyle = ink; ctx.lineWidth = 0.8;
  if (prop === 'cutlass') {
    ctx.fillStyle = '#d97706'; ctx.fillRect(0.2, 7.2, 2.2, 3.4); ctx.strokeRect(0.2, 7.2, 2.2, 3.4);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(1.2, 7.2); ctx.quadraticCurveTo(5, 0, 4.5, -6); ctx.quadraticCurveTo(2.4, -2, 0.4, 7.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (prop === 'mug') {
    ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.roundRect(0.5, 5.5, 4.6, 5.6, 1); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.ellipse(2.8, 5.4, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === 'lantern') {
    const lg = ctx.createRadialGradient(2.2, 12.5, 1, 2.2, 12.5, 12);
    lg.addColorStop(0, 'rgba(255,240,150,0.85)'); lg.addColorStop(1, 'rgba(255,180,40,0)');
    ctx.fillStyle = lg; ctx.fillRect(-10, 0, 24, 24);
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.roundRect(0.2, 9.8, 4.2, 5.6, 1); ctx.fill(); ctx.stroke();
  } else if (prop === 'map') {
    ctx.fillStyle = '#f5deb3'; ctx.beginPath(); ctx.roundRect(0.2, 6.2, 6.2, 4.8, 1); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(2, 7.8); ctx.lineTo(4.2, 9.8); ctx.moveTo(4.2, 7.8); ctx.lineTo(2, 9.8); ctx.stroke();
  }
  ctx.restore();

  if (prop === 'staff') {
    ctx.fillStyle = '#754626'; ctx.fillRect(7.4, -33 + bob, 2.2, 33); ctx.strokeRect(7.4, -33 + bob, 2.2, 33);
    const og = ctx.createRadialGradient(8.5, -35 + bob, 1, 8.5, -35 + bob, 10);
    og.addColorStop(0, 'rgba(255,244,160,0.95)'); og.addColorStop(1, 'rgba(255,200,40,0)');
    ctx.fillStyle = og; ctx.fillRect(-2, -45 + bob, 22, 22);
    ctx.fillStyle = '#ffe57f'; ctx.beginPath(); ctx.arc(8.5, -35 + bob, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === 'parrot') {
    const flap = Math.sin(t * 7) * 1.4;
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.ellipse(-7.5, -24 + bob, 2.8, 4.2, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath(); ctx.ellipse(-9.2, -23.5 + bob + flap * 0.4, 1.8, 3.2, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-5.2, -26.5 + bob); ctx.lineTo(-3, -25.5 + bob); ctx.lineTo(-5.2, -24.5 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}
