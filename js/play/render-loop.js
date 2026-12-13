/**
 * HappyMonkey — Playtest : texte de parole et boucle de rendu.
 * Fichier : js/play/render-loop.js
 */

function drawSpeechText(ctx, sp, artStyle) {
  ctx.save();
  const isPixel = artStyle === 'retro_pixel' || artStyle === 'thimbleweed_neo';
  ctx.font = isPixel ? 'bold 7px monospace' : 'bold 7.4px Georgia, "Times New Roman", serif';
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
  const startY = Math.max(13, sp.y - totalH);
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

function playLoop() {
  if (appMode !== 'play' || !playState) return;
  const canvas = document.getElementById('play-canvas');
  const artStyle = getArtStyle();
  const mult = syncCanvasResolution(canvas, GAME_W, GAME_H, artStyle);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = artStyle !== 'retro_pixel';
  const now = Date.now();
  const sc = project.scenes.find(s => s.id === playState.sceneId);

  if (playState.hero.walking) {
    const dx = playState.hero.targetX - playState.hero.x;
    const dy = playState.hero.targetY - playState.hero.y;
    const dist = Math.hypot(dx, dy);
    const speed = 1.65;
    if (dist <= speed) {
      playState.hero.x = playState.hero.targetX;
      playState.hero.y = playState.hero.targetY;
      playState.hero.walking = false;
      playState.hero.walkFrame = 0;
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
      if (playState.hero.walkTick % 6 === 0) playState.hero.walkFrame++;
    }
  }

  if (playState.speech && now >= playState.speech.expiresAt) {
    skipCurrentSpeech();
  }

  ctx.save();
  ctx.scale(mult, mult);

  if (sc) {
    const scVis = typeof resolveSceneVisual === 'function'
      ? resolveSceneVisual(sc, playState.flags)
      : { bgPreset: sc.bgPreset || 'dock', bgDataUrl: sc.bgDataUrl || null };
    const heroHasCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(project.hero);
    const heroActionActive = (playState.hero.actionUntil && now < playState.hero.actionUntil)
      ? (playState.hero.actionKind || 'action')
      : false;
    const heroDir = playState.hero.dir || (playState.hero.facing < 0 ? 'left' : 'right');

    const useWebgl = artStyle === 'webgl_pbr' && typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok;
    const use3dPbr = artStyle === 'webgl_pbr';
    if (use3dPbr) {
      const chars = [];
      sc.hotspots.forEach(h => {
        if (typeof isHotspotVisibleInPlay === 'function' ? !isHotspotVisibleInPlay(h) : playState.visibility[h.id] === false) return;
        const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, playState.flags) : { spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
        const npcHasCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(h);
        if (h.type === 'npc' && !hVis.spriteDataUrl && !npcHasCycle) {
          const footX = h.x + h.w / 2;
          const footY = h.y + h.h;
          const npcTalking = playState.speech && !playState.speech.isHero;
          const npcYaw = Math.atan2(playState.hero.x - footX, Math.max(12, playState.hero.y - footY + 26));
          chars.push({
            x: footX, y: footY, scale: calcScaleForY(footY, sc), yaw: npcYaw, walkFrame: 0, talking: npcTalking,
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
          const footX = h.x + h.w / 2;
          const footY = h.y + h.h;
          const npcTalking = playState.speech && !playState.speech.isHero;
          const npcAnimRec = playState.npcAnims?.[h.id];
          const npcActState = (npcAnimRec && now < npcAnimRec.until) ? npcAnimRec.cycleId : null;
          overlays.push({
            y: footY,
            draw: () => drawNpcSprite(ctx, footX, footY, calcScaleForY(footY, sc), h.npcPreset || 'captain', h.facing || -1, now, npcTalking, hVis.spriteDataUrl, h.charConfig, artStyle, undefined, scVis.bgPreset, h.spriteAnim, npcActState)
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
            drawHeroSprite(ctx, playState.hero.x, playState.hero.y, s, playState.hero.facing, playState.hero.walking ? Math.max(1, playState.hero.walkFrame) : 0, heroTalking, project.hero, artStyle, playState.hero.yaw, scVis.bgPreset, heroDir, heroActionActive);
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
          drawables.push({
            y: h.y + h.h,
            draw: () => {
              const footX = h.x + h.w / 2;
              const footY = h.y + h.h;
              const s = calcScaleForY(footY, sc);
              const npcTalking = playState.speech && !playState.speech.isHero;
              const npcAnimRec = playState.npcAnims?.[h.id];
              const npcActState = (npcAnimRec && now < npcAnimRec.until) ? npcAnimRec.cycleId : null;
              const npcYaw = (artStyle === 'grim_25d' || artStyle === 'webgl_pbr')
                ? Math.atan2(playState.hero.x - footX, Math.max(12, playState.hero.y - footY + 26))
                : undefined;
              drawNpcSprite(ctx, footX, footY, s, h.npcPreset || 'captain', h.facing || -1, now, npcTalking, hVis.spriteDataUrl, h.charConfig, artStyle, npcYaw, scVis.bgPreset, h.spriteAnim, npcActState);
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

      drawables.push({
        y: playState.hero.y,
        draw: () => {
          const s = calcScaleForY(playState.hero.y, sc);
          const heroTalking = playState.speech && playState.speech.isHero;
          drawHeroSprite(ctx, playState.hero.x, playState.hero.y, s, playState.hero.facing, playState.hero.walking ? Math.max(1, playState.hero.walkFrame) : 0, heroTalking, project.hero, artStyle, playState.hero.yaw, scVis.bgPreset, heroDir, heroActionActive);
        }
      });

      drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());
    }

    drawEngineBadge(ctx, artStyle, useWebgl, scVis.bgPreset === 'custom' && !!scVis.bgDataUrl, GAME_W);

    if (playState.hoveredTarget && !playState.dialogue && !playState.chestOpen) {
      const h = playState.hoveredTarget;
      ctx.strokeStyle = 'rgba(255, 226, 122, 0.52)';
      ctx.lineWidth = 1;
      ctx.strokeRect(h.x + 0.5, h.y + 0.5, h.w - 1, h.h - 1);
    }
  }

  if (playState.speech) {
    drawSpeechText(ctx, playState.speech, artStyle);
  }

  if (playState.fadeAlpha > 0) {
    ctx.fillStyle = `rgba(0,0,0,${playState.fadeAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    playState.fadeAlpha = Math.max(0, playState.fadeAlpha - 0.06);
  }

  ctx.restore();
  playRaf = requestAnimationFrame(playLoop);
}
