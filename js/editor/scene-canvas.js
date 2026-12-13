/**
 * HappyMonkey — Onglet Scènes : canevas d’édition et interactions souris.
 * Fichier : js/editor/scene-canvas.js
 */

// --- EDITOR CANVAS RENDERING & INTERACTION ---
let dragState = null;

function getCanvasCoords(canvas, evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(GAME_W, Math.round((evt.clientX - rect.left) * (GAME_W / rect.width)))),
    y: Math.max(0, Math.min(GAME_H, Math.round((evt.clientY - rect.top) * (GAME_H / rect.height))))
  };
}

function renderEditorCanvas() {
  const canvas = document.getElementById('editor-canvas');
  if (!canvas) return;
  const artStyle = getArtStyle();
  const mult = syncCanvasResolution(canvas, GAME_W, GAME_H, artStyle);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = artStyle !== 'retro_pixel';
  const scene = getActiveScene();
  if (!scene) return;
  const now = Date.now();

  ctx.save();
  ctx.scale(mult, mult);

  const previewFlags = typeof getEditorPreviewFlags === 'function' ? getEditorPreviewFlags() : (project.flags || {});
  const scVis = typeof resolveSceneVisual === 'function'
    ? resolveSceneVisual(scene, previewFlags)
    : { bgPreset: scene.bgPreset || 'dock', bgDataUrl: scene.bgDataUrl || null };
  const heroHasCustomCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(project.hero);

  const useWebgl = artStyle === 'webgl_pbr' && typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok;
  const use3dPbr = artStyle === 'webgl_pbr';
  if (use3dPbr) {
    const chars = [];
    scene.hotspots.forEach(h => {
      const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, previewFlags) : { visible: h.visible !== false, spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
      if (!hVis.visible) return;
      const npcHasCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(h);
      if (h.type === 'npc' && !hVis.spriteDataUrl && !npcHasCycle) {
        const footY = h.y + h.h;
        chars.push({
          x: h.x + h.w / 2, y: footY, scale: calcScaleForY(footY, scene),
          yaw: (h.facing || -1) >= 0 ? 0.52 : -0.52,
          walkFrame: 0, talking: false,
          cfg: resolveNpcCharCfg(h.npcPreset || 'captain', h.charConfig)
        });
      }
    });
    if (scene.spawn && !heroHasCustomCycle) {
      chars.push({
        x: scene.spawn.x, y: scene.spawn.y, scale: calcScaleForY(scene.spawn.y, scene),
        yaw: 0.45, walkFrame: 0, talking: false,
        cfg: resolveHeroCharCfg(project.hero)
      });
    }
    if (scVis.bgPreset === 'custom' && scVis.bgDataUrl) {
      drawSceneBackground(ctx, scene, now, 'grim_25d', previewFlags);
      if (useWebgl) {
        const glCv = HM_WEBGL.renderCharactersOverlay(chars, now, canvas.width, canvas.height, GAME_W, GAME_H, scene.happyLightMood || 'desert');
        if (glCv) ctx.drawImage(glCv, 0, 0, GAME_W, GAME_H);
      } else {
        HM_SOFT3D.renderCharactersOverlay(ctx, chars, now, GAME_W, GAME_H, scene.happyLightMood || 'desert');
      }
    } else {
      if (useWebgl) {
        const glCv = HM_WEBGL.renderScene(scVis.bgPreset || 'dock', chars, now, canvas.width, canvas.height, GAME_W, GAME_H);
        if (glCv) ctx.drawImage(glCv, 0, 0, GAME_W, GAME_H);
      } else {
        HM_SOFT3D.renderScene(ctx, scVis.bgPreset || 'dock', chars, now, GAME_W, GAME_H);
      }
    }
    // Layer any 2D item icons, conditional sprites, or custom animated sprite cycles on top
    scene.hotspots.forEach(h => {
      const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, previewFlags) : { visible: h.visible !== false, spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
      if (!hVis.visible) return;
      if (h.type === 'npc' && typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(h)) {
        const footX = h.x + h.w / 2;
        const footY = h.y + h.h;
        drawNpcSprite(ctx, footX, footY, calcScaleForY(footY, scene), h.npcPreset || 'captain', h.facing || -1, now, false, hVis.spriteDataUrl, h.charConfig, artStyle, undefined, scVis.bgPreset, h.spriteAnim);
      } else if (hVis.spriteDataUrl) {
        const img = getCachedImage(hVis.spriteDataUrl);
        if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
        else if (img) img.onload = () => renderEditorCanvas();
      } else if (h.type !== 'npc' && hVis.iconSprite) {
        const img = getCachedImage(renderItemIconDataUrl(hVis.iconSprite));
        if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
        else img.onload = () => renderEditorCanvas();
      }
    });
    if (scene.spawn && heroHasCustomCycle) {
      const sc = calcScaleForY(scene.spawn.y, scene);
      drawHeroSprite(ctx, scene.spawn.x, scene.spawn.y, sc, 1, 0, false, project.hero, artStyle, undefined, scVis.bgPreset, 'right', false);
    }
  } else {
    drawSceneBackground(ctx, scene, now, artStyle, previewFlags);

    // Draw Hotspot Icon Sprites & NPCs (resolving conditional visual states)
    scene.hotspots.forEach(h => {
      const hVis = typeof resolveHotspotVisual === 'function' ? resolveHotspotVisual(h, previewFlags) : { visible: h.visible !== false, spriteDataUrl: h.spriteDataUrl, iconSprite: h.iconSprite };
      if (!hVis.visible) return;
      if (h.type === 'npc') {
        const footX = h.x + h.w / 2;
        const footY = h.y + h.h;
        const sc = calcScaleForY(footY, scene);
        drawNpcSprite(ctx, footX, footY, sc, h.npcPreset || 'captain', h.facing || -1, now, false, hVis.spriteDataUrl, h.charConfig, artStyle, undefined, scVis.bgPreset, h.spriteAnim);
      } else if (hVis.spriteDataUrl) {
        const img = getCachedImage(hVis.spriteDataUrl);
        if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
        else if (img) img.onload = () => renderEditorCanvas();
      } else if (hVis.iconSprite) {
        const img = getCachedImage(renderItemIconDataUrl(hVis.iconSprite));
        if (img && img.complete) ctx.drawImage(img, h.x, h.y, h.w, h.h);
        else img.onload = () => renderEditorCanvas();
      }
    });

    // Draw Hero Spawn Preview
    if (scene.spawn) {
      const sc = calcScaleForY(scene.spawn.y, scene);
      drawHeroSprite(ctx, scene.spawn.x, scene.spawn.y, sc, 1, 0, false, project.hero, artStyle, undefined, scVis.bgPreset, 'right', false);
    }
  }

  drawEngineBadge(ctx, artStyle, useWebgl, scVis.bgPreset === 'custom' && !!scVis.bgDataUrl, GAME_W);

  if (!document.getElementById('chk-show-overlays')?.checked) {
    ctx.restore();
    return;
  }

  // Draw Walkbox Polygon
  if (scene.walkbox && scene.walkbox.length >= 3) {
    ctx.save();
    ctx.fillStyle = canvasTool === 'walkbox' ? 'rgba(96, 165, 250, 0.25)' : 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = canvasTool === 'walkbox' ? '#60a5fa' : 'rgba(255, 255, 255, 0.65)';
    ctx.setLineDash([3, 2]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    scene.walkbox.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    if (canvasTool === 'walkbox') {
      scene.walkbox.forEach((p, i) => {
        const next = scene.walkbox[(i + 1) % scene.walkbox.length];
        const mx = (p.x + next.x) / 2, my = (p.y + next.y) / 2;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(mx - 2, my - 2, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
        ctx.strokeStyle = '#0f172a';
        ctx.strokeRect(p.x - 3, p.y - 3, 6, 6);
      });
    }
    ctx.restore();
  }

  // Draw Hotspots & NPC boxes
  scene.hotspots.forEach(h => {
    const sel = h.id === selectedHotspotId;
    const col = h.type === 'npc' ? '#38bdf8' : h.type === 'exit' ? '#34d399' : '#fbbf24';
    ctx.save();
    ctx.fillStyle = sel ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.strokeStyle = col;
    ctx.lineWidth = sel ? 1.5 : 1;
    ctx.strokeRect(h.x + 0.5, h.y + 0.5, h.w - 1, h.h - 1);

    // Label badge (clamped within canvas bounds)
    ctx.font = 'bold 6px monospace';
    const labelTxt = h.name.slice(0, 22);
    const tw = ctx.measureText(labelTxt).width;
    const bw = Math.min(tw + 4, 120);
    const lx = Math.max(1, Math.min(GAME_W - bw - 1, h.x));
    const ly = h.y > 10 ? h.y - 8 : h.y + 2;
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(lx, ly, bw, 8);
    ctx.fillStyle = col;
    ctx.fillText(labelTxt, lx + 2, ly + 6);

    if (sel) {
      // Resize corner handle
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(h.x + h.w - 4, h.y + h.h - 4, 5, 5);
      ctx.strokeStyle = '#000';
      ctx.strokeRect(h.x + h.w - 4, h.y + h.h - 4, 5, 5);
      // Walk-To crosshair
      if (h.walkTo) {
        ctx.strokeStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(h.walkTo.x - 3, h.walkTo.y); ctx.lineTo(h.walkTo.x + 3, h.walkTo.y);
        ctx.moveTo(h.walkTo.x, h.walkTo.y - 3); ctx.lineTo(h.walkTo.x, h.walkTo.y + 3);
        ctx.stroke();
      }
    }
    ctx.restore();
  });

  // Draft box while drawing a new hotspot
  if (dragState?.kind === 'create_hotspot') {
    const x = Math.min(dragState.sx, dragState.cx);
    const y = Math.min(dragState.sy, dragState.cy);
    const w = Math.abs(dragState.cx - dragState.sx);
    const h = Math.abs(dragState.cy - dragState.sy);
    ctx.strokeStyle = '#fbbf24';
    ctx.setLineDash([2, 2]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function initEditorCanvasEvents() {
  const canvas = document.getElementById('editor-canvas');
  canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (canvasTool !== 'walkbox') return;
    const sc = getActiveScene();
    if (!sc || sc.walkbox.length <= 3) return;
    const p = getCanvasCoords(canvas, e);
    const idx = sc.walkbox.findIndex(v => Math.hypot(v.x - p.x, v.y - p.y) < 7);
    if (idx >= 0) {
      sc.walkbox.splice(idx, 1);
      saveProject();
      renderEditorCanvas();
    }
  });

  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    const sc = getActiveScene();
    if (!sc) return;
    const p = getCanvasCoords(canvas, e);

    if (canvasTool === 'spawn') {
      sc.spawn = { x: p.x, y: p.y };
      saveProject();
      renderEditorCanvas();
      showToast(`Départ déplacé (${p.x}, ${p.y})`);
      return;
    }

    if (canvasTool === 'npc') {
      const nh = {
        id: uid('hs'),
        name: 'Nouveau PNJ',
        type: 'npc',
        npcPreset: 'merchant',
        facing: -1,
        speechColor: '#7dd3fc',
        dialogueId: project.dialogues[0]?.id || '',
        x: Math.max(0, p.x - 11),
        y: Math.max(0, p.y - 34),
        w: 22, h: 36,
        walkTo: { x: Math.max(16, p.x - 26), y: Math.min(GAME_H - 6, p.y + 4) },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: "Voilà un personnage intrigant." }] }
        ]
      };
      sc.hotspots.push(nh);
      selectedHotspotId = nh.id;
      saveProject();
      setCanvasTool('select');
      refreshSceneEditor();
      showToast('PNJ ajouté à la scène');
      return;
    }

    if (canvasTool === 'hotspot') {
      dragState = { kind: 'create_hotspot', sx: p.x, sy: p.y, cx: p.x, cy: p.y };
      return;
    }

    if (canvasTool === 'walkbox') {
      const vi = sc.walkbox.findIndex(v => Math.hypot(v.x - p.x, v.y - p.y) < 7);
      if (vi >= 0) {
        dragState = { kind: 'walkbox_vertex', idx: vi };
        return;
      }
      // Check midpoints to insert vertex
      for (let i = 0; i < sc.walkbox.length; i++) {
        const a = sc.walkbox[i];
        const b = sc.walkbox[(i + 1) % sc.walkbox.length];
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (Math.hypot(mx - p.x, my - p.y) < 6) {
          sc.walkbox.splice(i + 1, 0, { x: Math.round(mx), y: Math.round(my) });
          dragState = { kind: 'walkbox_vertex', idx: i + 1 };
          saveProject();
          renderEditorCanvas();
          return;
        }
      }
      return;
    }

    // Select tool: check resize handle on selected hotspot first
    const sel = getSelectedHotspot();
    if (sel && Math.abs(p.x - (sel.x + sel.w)) <= 6 && Math.abs(p.y - (sel.y + sel.h)) <= 6) {
      dragState = { kind: 'resize', hs: sel };
      return;
    }
    // Check walkTo drag if Shift held on selected hotspot
    if (sel && e.shiftKey) {
      sel.walkTo = { x: p.x, y: p.y };
      saveProject();
      renderInspector();
      renderEditorCanvas();
      return;
    }
    // Hit test hotspots (topmost first)
    for (let i = sc.hotspots.length - 1; i >= 0; i--) {
      const h = sc.hotspots[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        selectedHotspotId = h.id;
        dragState = { kind: 'move', hs: h, ox: p.x - h.x, oy: p.y - h.y };
        renderHotspotList();
        renderInspector();
        renderEditorCanvas();
        return;
      }
    }
    selectedHotspotId = null;
    renderHotspotList();
    renderInspector();
    renderEditorCanvas();
  });

  canvas.addEventListener('mousemove', e => {
    const p = getCanvasCoords(canvas, e);
    document.getElementById('canvas-coords').textContent = `X:${p.x} Y:${p.y}`;
    if (!dragState) return;
    const sc = getActiveScene();
    if (dragState.kind === 'create_hotspot') {
      dragState.cx = p.x; dragState.cy = p.y;
      renderEditorCanvas();
    } else if (dragState.kind === 'move') {
      dragState.hs.x = Math.max(0, Math.min(GAME_W - dragState.hs.w, p.x - dragState.ox));
      dragState.hs.y = Math.max(0, Math.min(GAME_H - dragState.hs.h, p.y - dragState.oy));
      renderEditorCanvas();
    } else if (dragState.kind === 'resize') {
      dragState.hs.w = Math.max(10, p.x - dragState.hs.x);
      dragState.hs.h = Math.max(10, p.y - dragState.hs.y);
      renderEditorCanvas();
    } else if (dragState.kind === 'walkbox_vertex' && sc) {
      sc.walkbox[dragState.idx] = { x: p.x, y: p.y };
      renderEditorCanvas();
    }
  });

  window.addEventListener('mouseup', () => {
    if (!dragState) return;
    const sc = getActiveScene();
    if (dragState.kind === 'create_hotspot' && sc) {
      const x = Math.min(dragState.sx, dragState.cx);
      const y = Math.min(dragState.sy, dragState.cy);
      const w = Math.max(14, Math.abs(dragState.cx - dragState.sx));
      const h = Math.max(14, Math.abs(dragState.cy - dragState.sy));
      const nh = {
        id: uid('hs'),
        name: 'Nouvel Objet',
        type: 'object',
        x, y, w, h,
        walkTo: { x: Math.round(x + w / 2), y: Math.min(GAME_H - 6, y + h + 8) },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: "C'est un objet tout à fait fascinant." }] }
        ]
      };
      sc.hotspots.push(nh);
      selectedHotspotId = nh.id;
      setCanvasTool('select');
      refreshSceneEditor();
      showToast('Hotspot créé');
    } else if (dragState.kind === 'move' || dragState.kind === 'resize') {
      renderInspector();
    }
    saveProject();
    dragState = null;
  });
}
