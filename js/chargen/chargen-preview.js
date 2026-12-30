/**
 * HappyMonkey — Générateur de personnages : import/export GLB et aperçu.
 * Fichier : js/chargen/chargen-preview.js
 */

function updateCharGenGlbBadge() {
  const st = document.getElementById('cg-glb-status');
  const clr = document.getElementById('cg-glb-clear');
  if (!st) return;
  if (charGen.config && charGen.config.glbDataUrl) {
    const parsed = typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok ? HM_WEBGL.getOrLoadGlb(charGen.config.glbDataUrl) : null;
    const info = parsed ? ` (${parsed.tris} tris)` : '';
    st.textContent = (charGen.config.glbName || 'modele.glb') + info;
    st.className = 'font-mono text-[var(--primary)] font-semibold truncate';
    if (clr) clr.classList.remove('hidden');
  } else {
    st.textContent = 'Procédural PBR';
    st.className = 'font-mono text-[var(--muted-foreground)] truncate';
    if (clr) clr.classList.add('hidden');
  }
}

function charGenImportGlb(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  if (file.size > 6 * 1024 * 1024) {
    showToast('Fichier .glb trop volumineux (> 6 Mo) — essayez un modèle optimisé (< 2 Mo).');
    event.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const dataUrl = reader.result;
      if (!HM_WEBGL.ok) {
        showToast('WebGL indisponible dans ce navigateur.');
        return;
      }
      const parsed = HM_WEBGL.getOrLoadGlb(dataUrl);
      if (!parsed) {
        showToast('Impossible de lire ce fichier .glb (vérifiez le format glTF 2.0 binaire).');
        return;
      }
      charGen.config.glbDataUrl = dataUrl;
      charGen.config.glbName = file.name;
      if (getArtStyle() !== 'webgl_pbr') setArtStyle('webgl_pbr');
      updateCharGenGlbBadge();
      renderCharGenPreview();
      showToast(`Modèle 3D « ${file.name} » chargé (${parsed.tris} triangles) !`);
    } catch (err) {
      showToast('Erreur lecture .glb : ' + err.message);
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsDataURL(file);
}

function charGenExportGlb() {
  try {
    const bytes = HM_WEBGL.exportCharacterToGlb(charGen.config);
    const slug = (charGen.meta?.name || 'personnage_happymonkey').toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const blob = new Blob([bytes], { type: 'model/gltf-binary' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.glb`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast(`Modèle 3D « ${slug}.glb » exporté (${Math.round(bytes.byteLength / 1024)} Ko) !`);
  } catch (err) {
    showToast('Erreur export .glb : ' + err.message);
  }
}

function charGenClearGlb() {
  if (charGen.config) {
    delete charGen.config.glbDataUrl;
    delete charGen.config.glbName;
  }
  updateCharGenGlbBadge();
  renderCharGenPreview();
  showToast('Retour au personnage 3D procédural');
}

function charGenToggleSpin() {
  charGen.spin3d = !charGen.spin3d;
  if (charGen.spin3d && getArtStyle() !== 'grim_25d' && getArtStyle() !== 'webgl_pbr') {
    setArtStyle('webgl_pbr');
  }
  const btn = document.getElementById('cg-btn-spin3d');
  if (btn) {
    btn.className = charGen.spin3d
      ? 'px-2 py-1 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] border border-[var(--primary)]'
      : 'px-2 py-1 rounded text-xs bg-[var(--secondary)] border border-[var(--border)] hover:opacity-90';
  }
  renderCharGenPreview();
}

function drawCharGenImportedMedia(ctx, url, facing, pixelated) {
  const img = getCachedImage(url);
  if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) return false;
  const maxW = 120;
  const maxH = 90;
  const fit = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const drawW = Math.max(1, img.naturalWidth * fit);
  const drawH = Math.max(1, img.naturalHeight * fit);

  ctx.save();
  ctx.translate(80, 51);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = !pixelated;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  return true;
}

function renderCharGenPreview() {
  const cv = document.getElementById('chargen-preview-canvas');
  if (!cv) return;
  updateCharGenGlbBadge();
  const style = getArtStyle();
  const mult = syncCanvasResolution(cv, 160, 110, style);
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'retro_pixel';
  const now = Date.now();

  ctx.save();
  ctx.scale(mult, mult);

  const animKey = charGen.anim === 'walk' ? 'walk_right' : (charGen.anim || 'idle');
  const isWalk = animKey.startsWith('walk_');
  const wf = isWalk ? Math.max(1, charGen.walkFrame) : 0;
  const talking = animKey === 'talk';
  const effFacing = animKey === 'walk_left' ? -1 : (animKey === 'walk_right' ? 1 : charGen.facing);
  const baseYaw = animKey === 'walk_up'
    ? Math.PI
    : (animKey === 'walk_down' ? 0 : (effFacing >= 0 ? 0.48 : -0.48));
  const yaw = charGen.spin3d ? ((now / 950) % (Math.PI * 2)) : baseYaw;

  const activeTarget = typeof getSpriteAnimTargetObject === 'function' ? getSpriteAnimTargetObject() : null;
  const media = typeof getCharacterMediaRefs === 'function' ? getCharacterMediaRefs(activeTarget) : null;
  const hasCustomCycle = typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(activeTarget);
  const hasStaticSprite = !hasCustomCycle && Boolean(media?.sprite);
  const hasImportedPortrait = !hasCustomCycle && !hasStaticSprite && Boolean(media?.portrait);
  const useWebglPortrait = !hasCustomCycle && !hasStaticSprite && !hasImportedPortrait && style === 'webgl_pbr' && typeof HM_WEBGL !== 'undefined' && HM_WEBGL.ok;
  if (useWebglPortrait) {
    const glCv = HM_WEBGL.renderPortrait(charGen.backdrop || 'tavern', charGen.config, yaw, wf, talking, now, cv.width, cv.height);
    if (glCv) ctx.drawImage(glCv, 0, 0, 160, 110);
  } else {
    // Render zoomed backdrop in active Art Style
    ctx.save();
    ctx.scale(0.55, 0.78);
    drawSceneBackground(ctx, { bgPreset: charGen.backdrop || 'tavern', bgDataUrl: '' }, now, style);
    ctx.restore();

    // Subtle vignette & spotlight floor
    const grad = ctx.createLinearGradient(0, 0, 0, 110);
    grad.addColorStop(0, 'rgba(0,0,0,0.22)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 110);

    const stateName = isWalk ? 'walk' : animKey;
    const dir = isWalk ? animKey.replace('walk_', '') : (effFacing < 0 ? 'left' : 'right');
    const hasImportedMedia = hasCustomCycle || hasStaticSprite || hasImportedPortrait;
    if (hasImportedMedia) {
      const drawn = hasCustomCycle
        ? drawAnimatedSpriteCycle(ctx, 80, 96, 1.9, activeTarget.spriteAnim, stateName, dir, effFacing, now)
        : drawCharGenImportedMedia(ctx, hasStaticSprite ? media.sprite : media.portrait, hasStaticSprite ? effFacing : 1, hasStaticSprite);
      if (!drawn) {
        // Ne jamais réafficher l'ancien personnage pendant le chargement d'un visuel importé.
        ctx.save();
        ctx.fillStyle = 'rgba(10, 12, 22, 0.82)';
        ctx.fillRect(31, 45, 98, 14);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 6.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Chargement du visuel…', 80, 54);
        ctx.restore();
      }
    } else if (style === 'mi3_hd') {
      drawMi3HdCharacter(ctx, 80, 96, 1.9, effFacing, wf, talking, charGen.config, now);
    } else if (style === 'thimbleweed_neo') {
      drawThimbleweedCharacter(ctx, 80, 96, 1.85, effFacing, wf, talking, charGen.config, now, charGen.backdrop || 'tavern');
    } else if (style === 'grim_25d' || style === 'webgl_pbr') {
      drawGrim3dCharacter(ctx, 80, 96, 1.85, yaw, wf, talking, charGen.config, now, charGen.backdrop || 'tavern');
    } else {
      drawCustomCharacterSprite(ctx, 80, 96, 1.9, effFacing, wf, talking, charGen.config, now);
    }
  }
  drawEngineBadge(ctx, style, useWebglPortrait, false, 160);

  // Subtle cycle indicator badge at top-left when previewing any non-idle cycle
  if (animKey !== 'idle') {
    const allDefs = typeof getAllSpriteCycleDefs === 'function' ? getAllSpriteCycleDefs(activeTarget?.spriteAnim) : [];
    const def = allDefs.find(d => d.id === animKey);
    const lbl = def ? `${def.icon} ${def.short || def.label}` : animKey;
    ctx.save();
    ctx.font = 'bold 6.5px monospace';
    const tw = Math.min(92, ctx.measureText(lbl).width + 8);
    ctx.fillStyle = 'rgba(10, 12, 22, 0.8)';
    ctx.fillRect(4, 4, tw, 11);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
    ctx.lineWidth = 0.6;
    ctx.strokeRect(4, 4, tw, 11);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(lbl, 7, 11.5);
    ctx.restore();
  }

  // Speech preview when talking (word-wrapped neatly up to 2 lines)
  if (talking) {
    const words = (charGen.meta.greeting || 'Ahoy !').split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length <= 28) {
        cur = (cur + ' ' + w).trim();
      } else {
        if (cur) lines.push(cur);
        cur = w;
        if (lines.length === 2) break;
      }
    }
    if (cur && lines.length < 2) lines.push(cur);
    ctx.font = style === 'retro_pixel' ? 'bold 7px ui-monospace, monospace' : 'bold 7px system-ui, sans-serif';
    ctx.textAlign = 'center';
    lines.forEach((ln, idx) => {
      const ly = 11 + idx * 9;
      ctx.fillStyle = '#000';
      ctx.fillText(ln, 81, ly);
      ctx.fillText(ln, 79, ly);
      ctx.fillText(ln, 80, ly + 1);
      ctx.fillText(ln, 80, ly - 1);
      ctx.fillStyle = charGen.meta.speechColor || '#ffcf6b';
      ctx.fillText(ln, 80, ly);
    });
  }

  // Name plate at bottom
  const label = (charGen.meta.name || 'Sans nom').slice(0, 26);
  ctx.font = 'bold 7px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(16, 99, 128, 10);
  ctx.fillStyle = '#ffe8a3';
  ctx.fillText(label, 80, 106);

  ctx.restore();
}
