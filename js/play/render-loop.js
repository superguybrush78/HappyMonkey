/**
 * HappyMonkey — Playtest : texte de parole et boucle de rendu.
 * Fichier : js/play/render-loop.js
 */

function drawSpeechText(ctx, sp, artStyle) {
  ctx.save();
  const isPixel = artStyle === 'retro_pixel' || artStyle === 'thimbleweed_neo';
  const fontPref = project?.meta?.speechFont || 'auto';
  if (fontPref === 'mono') ctx.font = 'bold 7px monospace';
  else if (fontPref === 'sans') ctx.font = 'bold 7.2px system-ui, -apple-system, sans-serif';
  else if (fontPref === 'serif') ctx.font = 'bold 7.4px Georgia, "Times New Roman", serif';
  else ctx.font = isPixel ? 'bold 7px monospace' : 'bold 7.4px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  const words = sp.text.split(' ');
  const lines = [];
  let cur = '';
  words.forEach(w => {
    if ((cur + ' ' + w).trim().length > 36) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  });
  if (cur) lines.push(cur);

  const lineH = 9.5;
  const totalH = lines.length * lineH;
  const posPref = project?.meta?.speechPosition || 'above';
  const startY = posPref === 'top'
    ? 16
    : (posPref === 'bottom' ? Math.max(20, GAME_H - totalH - 6) : Math.max(13, sp.y - totalH));
  const cx = Math.max(70, Math.min(GAME_W - 70, sp.x));

  lines.forEach((line, i) => {
    const ly = startY + i * lineH;
    if (!isPixel) {
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(8,6,14,0.92)';
      ctx.lineJoin = 'round';
      ctx.strokeText(line, cx, ly);
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillText(line, cx - 1, ly);
      ctx.fillText(line, cx + 1, ly);
      ctx.fillText(line, cx, ly - 1);
      ctx.fillText(line, cx, ly + 1);
    }
    ctx.fillStyle = sp.color || '#ffffff';
    ctx.fillText(line, cx, ly);
  });
  ctx.restore();
}

function getBoredomDelayMs() {
  const v = Number(project?.meta?.boredomDelayMs) || Number(HM_BOREDOM_DELAY_MS) || 8000;
  return Math.max(2000, v);
}

/**
 * État d'animation demandé pour un PNJ inactif : cycle 'boredom' (Impatience)
 * après une longue période sans marche, sans parole et sans animation chorégraphiée.
 */
function resolveNpcActState(h, nPos, npcTalking, npcAnimRec, now) {
  const animActive = !!(npcAnimRec && now < npcAnimRec.until);
  const busy = !!(nPos.walking || npcTalking || animActive);
  if (!playState.npcIdle) playState.npcIdle = {};
  if (busy) {
    playState.npcIdle[h.id] = null;
  } else if (typeof playState.npcIdle[h.id] !== 'number') {
    playState.npcIdle[h.id] = now;
  }
  if (animActive) return npcAnimRec.cycleId;
  const bored = !busy && typeof playState.npcIdle[h.id] === 'number'
    && (now - playState.npcIdle[h.id]) >= getBoredomDelayMs();
  return bored ? 'boredom' : null;
}

function playLoop() {
  if (appMode !== 'play' || !playState) return;
  const canvas = document.getElementById('play-canvas');
  const artStyle = getArtStyle();
  const mult = syncCanvasResolution(canvas, GAME_W, GAME_H, artStyle);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = artStyle !== 'retro_pixel';
  const now = Date.now();
  const dt = Math.min(0.05, Math.max(0.008, (now - (playState.lastTickMs || (now - 16))) / 1000));
  playState.lastTickMs = now;
  const frameMult = dt * 60;
  const sc = project.scenes.find(s => s.id === playState.sceneId);
  const defaultWalkSpd = Math.max(0.35, Math.min(3.5, Number(project?.meta?.walkSpeed) || 0.85));

  if (playState.hero.walking) {
    const dx = playState.hero.targetX - playState.hero.x;
    const dy = playState.hero.targetY - playState.hero.y;
    const dist = Math.hypot(dx, dy);
    const heroScale = sc && typeof calcScaleForY === 'function' ? calcScaleForY(playState.hero.y, sc) : 1;
    const rawSpd = playState.hero.walkSpeedOverride || defaultWalkSpd;
    const speed = Math.max(0.3, rawSpd * heroScale * frameMult);
    if (dist <= speed) {
      playState.hero.x = playState.hero.targetX;
      playState.hero.y = playState.hero.targetY;
      playState.hero.walking = false;
      playState.hero.walkFrame = 0;
      playState.hero.walkSpeed = defaultWalkSpd;
      playState.hero.walkSpeedOverride = 0;
      const cb = playState.hero.onArrive;
      playState.hero.onArrive = null;
      if (cb) cb();
    } else {
      playState.hero.x += (dx / dist) * speed;
      playState.hero.y += (dy / dist) * speed;
      if (Math.abs(dx) > 0.2) playState.hero.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        playState.hero.dir = dy < 0 ? 'up' : 'down';
      } else {
        playState.hero.dir = dx >= 0 ? 'right' : 'left';
      }
      // Smooth 360° 3D heading for Grim Fandango 2.5D mode
      const targetYaw = Math.atan2(dx, dy);
      let diff = targetYaw - (playState.hero.yaw || 0);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playState.hero.yaw = (playState.hero.yaw || 0) + diff * 0.22;
      playState.hero.walkTick++;
      if (playState.hero.walkTick % 8 === 0) {
        playState.hero.walkFrame++;
        if (typeof SoundEngine !== 'undefined' && SoundEngine.playFootstep) {
          const surf = SoundEngine.resolveSceneFootstepSurface ? SoundEngine.resolveSceneFootstepSurface(sc) : 'wood';
          SoundEngine.playFootstep(surf, false);
        }
      }
    }
  }

  // Tick any choreographed walking NPCs
  if (playState.npcPos) {
    Object.values(playState.npcPos).forEach(pos => {
      if (!pos || !pos.walking) return;
      const dx = pos.targetX - pos.x;
      const dy = pos.targetY - pos.y;
      const dist = Math.hypot(dx, dy);
      const npcScale = sc && typeof calcScaleForY === 'function' ? calcScaleForY(pos.y, sc) : 1;
      const speed = Math.max(0.3, (pos.speed || defaultWalkSpd) * npcScale * frameMult);
      if (dist <= speed) {
        pos.x = pos.targetX;
        pos.y = pos.targetY;
        pos.walking = false;
        pos.walkFrame = 0;
        const cb = pos.onArrive;
        pos.onArrive = null;
        if (cb) cb();
      } else {
        pos.x += (dx / dist) * speed;
        pos.y += (dy / dist) * speed;
        if (Math.abs(dx) > 0.2) pos.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dy) > Math.abs(dx) * 1.15) {
          pos.dir = dy < 0 ? 'up' : 'down';
        } else {
          pos.dir = dx >= 0 ? 'right' : 'left';
        }
        const targetYaw = Math.atan2(dx, dy);
        let diff = targetYaw - (pos.yaw || 0);
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        pos.yaw = (pos.yaw || 0) + diff * 0.22;
        pos.walkTick = (pos.walkTick || 0) + 1;
        if (pos.walkTick % 6 === 0) {
          pos.walkFrame = (pos.walkFrame || 0) + 1;
          if (typeof SoundEngine !== 'undefined' && SoundEngine.playFootstep) {
            const surf = SoundEngine.resolveSceneFootstepSurface ? SoundEngine.resolveSceneFootstepSurface(sc) : 'wood';
            SoundEngine.playFootstep(surf, true);
          }
        }
      }
    });
  }

  if (playState.speech && now >= playState.speech.expiresAt) {
    skipCurrentSpeech();
  }

  const maxCamX = Math.max(0, (sc?.sceneWidth || GAME_W) - GAME_W);
  const targetCamX = Math.max(0, Math.min(maxCamX, (playState.hero.x || 0) - GAME_W / 2));
  playState.cameraX = maxCamX > 0 ? ((playState.cameraX || 0) + (targetCamX - (playState.cameraX || 0)) * 0.14) : 0;
  const camX = Math.round(playState.cameraX);

  ctx.save();
  ctx.scale(mult, mult);
  ctx.save();
  if (camX > 0) ctx.translate(-camX, 0);

  if (sc) {
    const scVis = typeof resolveSceneVisual === 'function'
      ? resolveSceneVisual(sc, playState.flags)
      : { bgPreset: sc.bgPreset || 'dock', bgDataUrl: sc.bgDataUrl || null };
    const heroHasCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(project.hero);
    const heroActionActive = (playState.hero.actionUntil && now < playState.hero.actionUntil)
      ? (playState.hero.actionKind || 'action')
      : false;
    const heroDir = playState.hero.dir || (playState.hero.facing < 0 ? 'left' : 'right');

    // Long idle → cycle 'boredom' (Impatience / Ennui) pour le héros
    const heroBusy = !!(playState.hero.walking || (playState.speech && playState.speech.isHero) || heroActionActive);
    if (heroBusy) {
      playState.hero.idleSince = null;
    } else if (typeof playState.hero.idleSince !== 'number') {
      playState.hero.idleSince = now;
    }
    const heroBoredom = !heroBusy && typeof playState.hero.idleSince === 'number'
      && (now - playState.hero.idleSince) >= getBoredomDelayMs();
    const heroStateReq = heroActionActive || (heroBoredom ? 'boredom' : false);

    const useWebgl = artStyle === 'webgl_pbr' && typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok;
    const use3dPbr = artStyle === 'webgl_pbr';
    if (use3dPbr) {
      const chars = [];
      sc.hotspots.forEach(h => {
        if (typeof isHotspotVisibleInPlay === 'function' ? !isHotspotVisibleInPlay(h) : playState.visibility[h.id] === false) return;
        const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, playState.flags) : { spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
        const npcHasCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(h);
        if (h.type === 'npc' && !hVis.spriteDataUrl && !npcHasCycle) {
          const nPos = typeof getLiveNpcPosition === 'function' ? getLiveNpcPosition(h) : { x: h.x + h.w / 2, y: h.y + h.h, walking: false, walkFrame: 0, yaw: undefined };
          const footX = nPos.x;
          const footY = nPos.y;
          const npcTalking = playState.speech && !playState.speech.isHero;
          const npcYaw = nPos.walking && typeof nPos.yaw === 'number'
            ? nPos.yaw
            : Math.atan2(playState.hero.x - footX, Math.max(12, playState.hero.y - footY + 26));
          chars.push({
            x: footX, y: footY, scale: calcScaleForY(footY, sc), yaw: npcYaw,
            walkFrame: nPos.walking ? Math.max(1, nPos.walkFrame || 1) : 0,
            talking: npcTalking,
            cfg: resolveNpcCharCfg(h.npcPreset || 'captain', h.charConfig)
          });
        }
      });
      if (!heroHasCycle) {
        chars.push({
          x: playState.hero.x, y: playState.hero.y, scale: calcScaleForY(playState.hero.y, sc),
          yaw: typeof playState.hero.yaw === 'number' ? playState.hero.yaw : (playState.hero.facing >= 0 ? 0.52 : -0.52),
          walkFrame: playState.hero.walkFrame,
          talking: playState.speech && playState.speech.isHero,
          cfg: resolveHeroCharCfg(project.hero)
        });
      }
      if (scVis.bgPreset === 'custom' && scVis.bgDataUrl) {
        drawSceneBackground(ctx, sc, now, 'grim_25d', playState.flags);
        if (useWebgl) {
          const glCv = HM_WEBGL.renderCharactersOverlay(chars, now, canvas.width, canvas.height, GAME_W, GAME_H, sc.happyLightMood || 'desert');
          if (glCv) ctx.drawImage(glCv, 0, 0, GAME_W, GAME_H);
        } else {
          HM_SOFT3D.renderCharactersOverlay(ctx, chars, now, GAME_W, GAME_H, sc.happyLightMood || 'desert');
        }
      } else {
        if (useWebgl) {
          const glCv = HM_WEBGL.renderScene(scVis.bgPreset || 'dock', chars, now, canvas.width, canvas.height, GAME_W, GAME_H);
          if (glCv) ctx.drawImage(glCv, 0, 0, GAME_W, GAME_H);
        } else {
          HM_SOFT3D.renderScene(ctx, scVis.bgPreset || 'dock', chars, now, GAME_W, GAME_H);
        }
      }
      // Layer 2D item hotspots, conditional sprites, and custom sprite animation cycles on top
      const overlays = [];
      sc.hotspots.forEach(h => {
        if (typeof isHotspotVisibleInPlay === 'function' ? !isHotspotVisibleInPlay(h) : playState.visibility[h.id] === false) return;
        const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, playState.flags) : { spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
        if (h.type === 'npc' && typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(h)) {
          const nPos = typeof getLiveNpcPosition === 'function' ? getLiveNpcPosition(h) : { x: h.x + h.w / 2, y: h.y + h.h, facing: h.facing || -1, dir: (h.facing || -1) < 0 ? 'left' : 'right', walking: false, walkFrame: 0 };
          const footX = nPos.x;
          const footY = nPos.y;
          const npcTalking = playState.speech && !playState.speech.isHero;
          const npcAnimRec = playState.npcAnims?.[h.id];
          const npcActState = resolveNpcActState(h, nPos, npcTalking, npcAnimRec, now);
          overlays.push({
            y: footY,
            draw: () => drawNpcSprite(ctx, footX, footY, calcScaleForY(footY, sc), h.npcPreset || 'captain', nPos.facing || -1, now, npcTalking, hVis.spriteDataUrl, h.charConfig, artStyle, undefined, scVis.bgPreset, h.spriteAnim, npcActState, nPos.walking ? Math.max(1, nPos.walkFrame || 1) : 0, nPos.dir)
          });
        } else if (hVis.spriteDataUrl) {
          overlays.push({
            y: h.y + h.h,
            draw: () => {
              const img = getCachedImage(hVis.spriteDataUrl);
              if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
            }
          });
        } else if (h.type !== 'npc' && hVis.iconSprite) {
          overlays.push({
            y: h.y + h.h,
            draw: () => {
              const img = getCachedImage(renderItemIconDataUrl(hVis.iconSprite));
              if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
            }
          });
        }
      });
      if (heroHasCycle) {
        overlays.push({
          y: playState.hero.y,
          draw: () => {
            const s = calcScaleForY(playState.hero.y, sc);
            const heroTalking = playState.speech && playState.speech.isHero;
            drawHeroSprite(ctx, playState.hero.x, playState.hero.y, s, playState.hero.facing, playState.hero.walking ? Math.max(1, playState.hero.walkFrame) : 0, heroTalking, project.hero, artStyle, playState.hero.yaw, scVis.bgPreset, heroDir, heroStateReq);
          }
        });
      }
      overlays.sort((a, b) => a.y - b.y).forEach(d => d.draw());
    } else {
      drawSceneBackground(ctx, sc, now, artStyle, playState.flags);

      const drawables = [];
      sc.hotspots.forEach(h => {
        if (typeof isHotspotVisibleInPlay === 'function' ? !isHotspotVisibleInPlay(h) : playState.visibility[h.id] === false) return;
        const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, playState.flags) : { spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
        if (h.type === 'npc') {
          const nPos = typeof getLiveNpcPosition === 'function' ? getLiveNpcPosition(h) : { x: h.x + h.w / 2, y: h.y + h.h, facing: h.facing || -1, dir: (h.facing || -1) < 0 ? 'left' : 'right', walking: false, walkFrame: 0, yaw: undefined };
          drawables.push({
            y: nPos.y,
            draw: () => {
              const footX = nPos.x;
              const footY = nPos.y;
              const s = calcScaleForY(footY, sc);
              const npcTalking = playState.speech && !playState.speech.isHero;
              const npcAnimRec = playState.npcAnims?.[h.id];
              const npcActState = resolveNpcActState(h, nPos, npcTalking, npcAnimRec, now);
              const npcYaw = (artStyle === 'grim_25d' || artStyle === 'webgl_pbr')
                ? (nPos.walking && typeof nPos.yaw === 'number' ? nPos.yaw : Math.atan2(playState.hero.x - footX, Math.max(12, playState.hero.y - footY + 26)))
                : undefined;
              drawNpcSprite(ctx, footX, footY, s, h.npcPreset || 'captain', nPos.facing || -1, now, npcTalking, hVis.spriteDataUrl, h.charConfig, artStyle, npcYaw, scVis.bgPreset, h.spriteAnim, npcActState, nPos.walking ? Math.max(1, nPos.walkFrame || 1) : 0, nPos.dir);
            }
          });
        } else if (hVis.spriteDataUrl) {
          drawables.push({
            y: h.y + h.h,
            draw: () => {
              const img = getCachedImage(hVis.spriteDataUrl);
              if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
            }
          });
        } else if (hVis.iconSprite) {
          drawables.push({
            y: h.y + h.h,
            draw: () => {
              const img = getCachedImage(renderItemIconDataUrl(hVis.iconSprite));
              if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
            }
          });
        }
      });

      let regionScaleOverride = null;
      let activeTintRegion = null;
      (sc.regions || []).forEach(reg => {
        const hx = playState.hero.x || 0;
        const hy = playState.hero.y || 0;
        const isIn = hx >= reg.x && hx <= reg.x + reg.w && hy >= reg.y && hy <= reg.y + reg.h;
        if (!playState.activeRegions) playState.activeRegions = {};
        const wasIn = !!playState.activeRegions[reg.id];
        if (reg.type === 'trigger') {
          const shouldFire = (reg.triggerMode === 'exit') ? (wasIn && !isIn) : (!wasIn && isIn);
          if (shouldFire) {
            if (reg.actionType === 'set_flag' && reg.actionTarget) {
              playState.flags[reg.actionTarget] = reg.actionValue !== false;
              if (typeof renderPlayDebug === 'function') renderPlayDebug();
            } else if (reg.actionType === 'sfx' && reg.actionTarget) {
              SoundEngine.playSfx(reg.actionTarget);
            } else if (reg.actionType === 'say_hero' && reg.actionTarget && typeof sayLine === 'function') {
              sayLine(reg.actionTarget, hx, hy - 34, project.hero.speechColor || '#fff', true);
            }
          }
        } else if (reg.type === 'scale' && isIn) {
          const t = Math.max(0, Math.min(1, (hy - reg.y) / Math.max(1, reg.h)));
          regionScaleOverride = (reg.scaleMin ?? 0.65) + ((reg.scaleMax ?? 1.25) - (reg.scaleMin ?? 0.65)) * t;
        } else if (reg.type === 'tint' && isIn) {
          activeTintRegion = reg;
        }
        playState.activeRegions[reg.id] = isIn;
      });

      drawables.push({
        y: playState.hero.y,
        draw: () => {
          const s = regionScaleOverride !== null ? regionScaleOverride : calcScaleForY(playState.hero.y, sc);
          const heroTalking = playState.speech && playState.speech.isHero;
          drawHeroSprite(ctx, playState.hero.x, playState.hero.y, s, playState.hero.facing, playState.hero.walking ? Math.max(1, playState.hero.walkFrame) : 0, heroTalking, project.hero, artStyle, playState.hero.yaw, scVis.bgPreset, heroDir, heroStateReq);
          if (activeTintRegion) {
            ctx.save();
            ctx.globalAlpha = activeTintRegion.tintAlpha ?? 0.35;
            ctx.fillStyle = activeTintRegion.tintColor || '#1e3a8a';
            ctx.fillRect(playState.hero.x - 14 * s, playState.hero.y - 46 * s, 28 * s, 48 * s);
            ctx.restore();
          }
        }
      });

      (sc.walkBehinds || []).forEach(wb => {
        const by = wb.baselineY ?? ((wb.y || 0) + (wb.h || 40));
        drawables.push({
          y: by,
          draw: () => {
            if (scVis.bgPreset === 'custom' && scVis.bgDataUrl && typeof bgImgCache !== 'undefined' && bgImgCache[scVis.bgDataUrl]?.complete) {
              const img = bgImgCache[scVis.bgDataUrl];
              const sw = sc.sceneWidth || GAME_W;
              const sx = (wb.x / sw) * img.naturalWidth;
              const sy = (wb.y / GAME_H) * img.naturalHeight;
              const sW = (wb.w / sw) * img.naturalWidth;
              const sH = (wb.h / GAME_H) * img.naturalHeight;
              ctx.drawImage(img, sx, sy, sW, sH, wb.x, wb.y, wb.w, wb.h);
            } else {
              ctx.save();
              ctx.fillStyle = 'rgba(20, 24, 38, 0.88)';
              ctx.fillRect(wb.x, wb.y, wb.w, wb.h);
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
              ctx.strokeRect(wb.x + 0.5, wb.y + 0.5, wb.w - 1, wb.h - 1);
              ctx.restore();
            }
          }
        });
      });

      drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());
    }

    drawEngineBadge(ctx, artStyle, useWebgl, scVis.bgPreset === 'custom' && !!scVis.bgDataUrl, GAME_W + camX);

    if (playState.hoveredTarget && !playState.dialogue && !playState.chestOpen && !playState.cutsceneActive) {
      const h = playState.hoveredTarget;
      const rx = h.type === 'npc' && playState.npcPos?.[h.id] ? playState.npcPos[h.id].x - h.w / 2 : h.x;
      const ry = h.type === 'npc' && playState.npcPos?.[h.id] ? playState.npcPos[h.id].y - h.h : h.y;
      ctx.strokeStyle = 'rgba(255, 226, 122, 0.52)';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, h.w - 1, h.h - 1);
    }
  }

  if (typeof playDebugOpts !== 'undefined' && sc) {
    if (playDebugOpts.showWalkbox && Array.isArray(sc.walkbox) && sc.walkbox.length >= 3) {
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      sc.walkbox.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (playDebugOpts.showHotspots) {
      ctx.save();
      ctx.lineWidth = 1;
      ctx.font = '6px monospace';
      (sc.hotspots || []).forEach(h => {
        if (!isHotspotVisibleInPlay(h)) return;
        ctx.strokeStyle = h.type === 'npc' ? '#60a5fa' : (h.type === 'exit' ? '#34d399' : '#fbbf24');
        ctx.strokeRect(h.x + 0.5, h.y + 0.5, h.w - 1, h.h - 1);
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(h.x, Math.max(0, h.y - 8), Math.min(72, (h.name || h.id).length * 4 + 4), 8);
        ctx.fillStyle = '#fff';
        ctx.fillText((h.name || h.id).slice(0, 16), h.x + 2, Math.max(6, h.y - 2));
      });
      ctx.restore();
    }
  }

  ctx.restore();

  if (playState.speech) {
    drawSpeechText(ctx, playState.speech, artStyle);
  }

  // Choreographed cutscene black/white timed fade
  if (playState.choreoFade) {
    const cf = playState.choreoFade;
    const elapsed = now - cf.startTime;
    const t = Math.min(1, Math.max(0, elapsed / Math.max(1, cf.durationMs)));
    cf.alpha = cf.fromAlpha + (cf.toAlpha - cf.fromAlpha) * t;
    if (cf.alpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, cf.alpha));
      ctx.fillStyle = cf.color || '#000000';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      ctx.restore();
    }
    if (t >= 1 && cf.resolve) {
      const done = cf.resolve;
      cf.resolve = null;
      done();
    }
  } else if (playState.fadeAlpha > 0) {
    ctx.fillStyle = `rgba(0,0,0,${playState.fadeAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    playState.fadeAlpha = Math.max(0, playState.fadeAlpha - 0.06);
  }

  ctx.restore();
  playRaf = requestAnimationFrame(playLoop);
}
