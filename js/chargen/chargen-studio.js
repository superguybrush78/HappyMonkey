/**
 * HappyMonkey — Générateur de personnages : état, interface et actions.
 * Fichier : js/chargen/chargen-studio.js
 */

let charGen = {
  initialized: false,
  mode: 'new', // 'new' | 'hero' | 'npc'
  targetSceneId: null,
  targetHotspotId: null,
  anim: 'idle', // 'idle' | 'walk' | 'talk'
  promptMode: 'turnaround', // 'turnaround' | 'portrait' | 'fullbody'
  facing: 1,
  spin3d: false,
  yaw: 0.48,
  backdrop: 'tavern',
  walkFrame: 0,
  meta: JSON.parse(JSON.stringify(CHARGEN_PRESETS[0].meta)),
  config: JSON.parse(JSON.stringify(CHARGEN_PRESETS[0].config))
};

function initCharacterGeneratorTab() {
  if (!charGen.initialized) {
    charGen.initialized = true;
    renderCharGenStaticControls();
  }
  if (!charGen.targetSceneId || !project.scenes.some(s => s.id === charGen.targetSceneId)) {
    charGen.targetSceneId = activeSceneId || project.scenes[0]?.id || null;
  }
  syncArtStyleSelectors();
  renderCharGenCastList();
  syncCharGenFormInputs();
  renderCharGenPreview();
  if (typeof syncPromptControlBars === 'function') syncPromptControlBars();
  if (typeof spriteAnimUi !== 'undefined' && spriteAnimUi.subTab === 'sprites' && typeof renderSpriteAnimEditor === 'function') {
    renderSpriteAnimEditor();
    startSpriteAnimPreviewLoop();
  }
}

function renderCharGenStaticControls() {
  // Presets grid
  const pGrid = document.getElementById('chargen-presets-grid');
  if (pGrid) {
    pGrid.innerHTML = CHARGEN_PRESETS.map(p => `
      <button type="button" onclick="charGenLoadPreset('${p.id}')" class="px-2 py-1.5 rounded text-left text-[11px] font-medium bg-[var(--background)] border border-[var(--border)] hover:border-[var(--primary)] truncate">
        ${escHtml(p.label)}
      </button>
    `).join('');
  }

  // Color swatches
  Object.entries(CHARGEN_SWATCHES).forEach(([key, colors]) => {
    const el = document.getElementById('cg-swatches-' + key);
    if (!el) return;
    el.innerHTML = colors.map(hex => `
      <button type="button" onclick="charGenSetProp('${key}', '${hex}')" class="w-4 h-4 rounded-sm border border-[var(--border)] hover:scale-110 transition-transform" style="background:${hex}" title="${hex}"></button>
    `).join('');
  });
}

function renderCharGenOptionPills() {
  Object.entries(CHARGEN_OPTIONS).forEach(([key, opts]) => {
    const el = document.getElementById('cg-opt-' + key);
    if (!el) return;
    el.innerHTML = opts.map(o => {
      const active = charGen.config[key] === o.id;
      return `<button type="button" onclick="charGenSetProp('${key}', '${o.id}')" class="px-2 py-1 rounded text-[11px] font-medium border transition-colors ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]'}">${escHtml(o.label)}</button>`;
    }).join('');
  });

  ['skinColor', 'hairColor', 'hatColor', 'primaryColor', 'secondaryColor', 'pantsColor'].forEach(k => {
    const inp = document.getElementById('cg-col-' + k);
    if (inp) inp.value = charGen.config[k] || '#ffffff';
  });

  renderCharGenAnimBar();
}

function renderCharGenAnimBar() {
  const bar = document.getElementById('chargen-anim-bar');
  if (!bar) return;
  const target = typeof getSpriteAnimTargetObject === 'function' ? getSpriteAnimTargetObject() : null;
  const sa = target?.spriteAnim || null;
  const defs = typeof getAllSpriteCycleDefs === 'function'
    ? getAllSpriteCycleDefs(sa)
    : [
      { id: 'idle', icon: '🧍', short: 'Attente', label: 'Attente (Idle)' },
      { id: 'walk_right', icon: '→', short: 'Droite', label: 'Marche Droite' },
      { id: 'talk', icon: '💬', short: 'Parole', label: 'Parole (Talk)' }
    ];
  const curAnim = charGen.anim === 'walk' ? 'walk_right' : (charGen.anim || 'idle');
  bar.innerHTML = defs.map(d => {
    const active = curAnim === d.id;
    const cnt = sa?.cycles?.[d.id]?.frames?.length || 0;
    const lbl = d.short || d.label.split(' ')[0];
    return `
      <button type="button" data-cganim="${escHtml(d.id)}" onclick="charGenSetAnim('${escHtml(d.id)}')"
        class="cg-anim-btn px-1.5 py-0.5 rounded text-[11px] border flex items-center gap-1 transition-colors ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-semibold' : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]'}"
        title="${escHtml(d.label)}${cnt > 0 ? ` (${cnt} frames perso)` : ''}">
        <span>${d.icon}</span>
        <span>${escHtml(lbl)}</span>
        ${cnt > 0 ? `<span class="text-[9px] font-mono opacity-80">${cnt}</span>` : ''}
      </button>`;
  }).join('') + `
    <button type="button" onclick="setCharGenRightPanel('sprites'); saeOpenAddCycleForm();"
      class="px-1.5 py-0.5 rounded text-[11px] font-semibold border border-dashed border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--secondary)]"
      title="Ajouter un cycle d'animation personnalisé (ex. Grimper, Danser, Crocheter...)">+ Cycle</button>
  `;
}

function syncCharGenFormInputs() {
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
  setVal('cg-name', charGen.meta.name);
  setVal('cg-archetype', charGen.meta.archetype);
  setVal('cg-goal', charGen.meta.goal);
  setVal('cg-speech-color', charGen.meta.speechColor || '#ffcf6b');
  setVal('cg-look-text', charGen.meta.lookText);
  setVal('cg-greeting', charGen.meta.greeting);
  setVal('cg-image-prompt', charGen.meta.imagePrompt || '');
  setVal('chargen-backdrop', charGen.backdrop);

  const scSel = document.getElementById('cg-target-scene');
  if (scSel) {
    scSel.innerHTML = project.scenes.map(s => `<option value="${s.id}">${escHtml(s.name)}</option>`).join('');
    scSel.value = charGen.targetSceneId || project.scenes[0]?.id || '';
  }

  const badge = document.getElementById('chargen-editing-badge');
  const saveNpcBtn = document.getElementById('cg-btn-save-npc');
  if (charGen.mode === 'hero') {
    if (badge) badge.textContent = `Édition : 🦸 Héros (${project.hero?.name || 'Héros'})`;
    if (saveNpcBtn) saveNpcBtn.textContent = '🧑 Dupliquer en PNJ';
  } else if (charGen.mode === 'npc') {
    if (badge) badge.textContent = `Édition : 🧑 PNJ (${charGen.meta.name})`;
    if (saveNpcBtn) saveNpcBtn.textContent = '💾 Mettre à jour ce PNJ';
  } else {
    if (badge) badge.textContent = 'Nouveau personnage';
    if (saveNpcBtn) saveNpcBtn.textContent = '🧑 Ajouter comme PNJ';
  }

  renderCharGenOptionPills();
  updateCharGenPromptPreview();
  if (typeof spriteAnimUi !== 'undefined' && spriteAnimUi.subTab === 'sprites' && typeof renderSpriteAnimEditor === 'function') {
    renderSpriteAnimEditor();
  }
  renderCharGenImportedMedia();
}

function getCharacterMediaRefs(character) {
  const dialogue = character?.dialogueId
    ? (project.dialogues || []).find(d => d.id === character.dialogueId)
    : null;
  const spriteAnim = character?.spriteAnim || null;
  const frameCount = typeof countTotalSpriteFrames === 'function' ? countTotalSpriteFrames(spriteAnim) : 0;
  const hasAnim = Boolean(spriteAnim?.enabled && frameCount > 0);
  let anim = '';

  if (frameCount > 0) {
    if (hasAnim && typeof resolveSpriteAnimFrame === 'function') {
      anim = resolveSpriteAnimFrame(spriteAnim, 'idle', 'right', 1, Date.now())?.frameUrl || '';
    }
    if (!anim) {
      const cycleIds = ['idle', 'walk_down', 'walk_right', 'walk_left', 'walk_up', 'talk', ...Object.keys(spriteAnim?.cycles || {})];
      for (const cycleId of cycleIds) {
        const frame = spriteAnim?.cycles?.[cycleId]?.frames?.[0];
        if (frame) {
          anim = frame;
          break;
        }
      }
    }
  }

  return {
    portrait: character?.portraitUrl || character?.happyPortraitUrl || dialogue?.portraitUrl || '',
    sprite: character?.spriteDataUrl || '',
    anim,
    hasAnim,
    frameCount,
    sourceSheet: spriteAnim?.sourceSheet || ''
  };
}

function renderCharGenImportedMedia() {
  const container = document.getElementById('chargen-imported-media');
  if (!container) return;
  const target = typeof getSpriteAnimTargetObject === 'function' ? getSpriteAnimTargetObject() : null;
  const media = getCharacterMediaRefs(target);
  const previewLabel = document.getElementById('chargen-preview-media-label');
  const primaryLabel = media.hasAnim && media.anim
    ? `🎞 Aperçu : spritesheet importée (${media.frameCount} frames)`
    : media.sprite
      ? '🧍 Aperçu : sprite simple importé'
      : media.portrait
        ? '🖼 Aperçu : portrait importé'
        : '';
  if (previewLabel) {
    previewLabel.textContent = primaryLabel;
    previewLabel.classList.toggle('hidden', !primaryLabel);
  }

  const items = [];
  if (media.portrait) {
    items.push({ kind: 'portrait', url: media.portrait, label: '🖼 Portrait importé', detail: 'Portrait de dialogue' });
  }
  if (media.sprite) {
    items.push({ kind: 'sprite', url: media.sprite, label: '🧍 Sprite importé', detail: 'Image fixe du personnage' });
  }
  if (media.frameCount > 0 && media.anim) {
    items.push({
      kind: 'sheet',
      url: media.anim,
      label: '🎞 Spritesheet importée',
      detail: `${media.frameCount} frame${media.frameCount > 1 ? 's' : ''}${media.hasAnim ? '' : ' · cycles désactivés'} · ouvrir les cycles`
    });
  }

  if (!items.length) {
    container.className = 'hidden';
    container.innerHTML = '';
    return;
  }

  container.className = 'grid grid-cols-2 sm:grid-cols-3 gap-2';
  container.innerHTML = '<div class="col-span-full text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Visuels importés</div>' + items.map(item => {
    const content = `
      <img src="${escHtml(item.url)}" alt="${escHtml(item.label)}" class="w-full h-24 object-contain rounded bg-[#0c111d] border border-[var(--border)]" />
      <span class="block mt-1 text-[11px] font-bold text-[var(--foreground)]">${escHtml(item.label)}</span>
      <span class="block text-[10px] leading-relaxed text-[var(--muted-foreground)]">${escHtml(item.detail)}</span>`;
    return item.kind === 'sheet'
      ? `<button type="button" onclick="setCharGenRightPanel('sprites')" class="min-w-0 p-1.5 rounded-lg bg-[var(--background)] border border-[var(--primary)] text-left hover:opacity-85" title="Ouvrir les cycles de sprites">${content}</button>`
      : `<div class="min-w-0 p-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)]">${content}</div>`;
  }).join('');
}

function renderCharGenCastList() {
  const list = document.getElementById('chargen-cast-list');
  if (!list) return;
  const heroCfg = charConfigFromHero(project.hero);
  const heroMedia = getCharacterMediaRefs(project.hero);
  const heroThumb = (heroMedia.hasAnim && heroMedia.anim) || heroMedia.sprite || heroMedia.portrait || renderCharacterToDataUrl(heroCfg);
  const heroActive = charGen.mode === 'hero';
  const heroHasAnim = heroMedia.hasAnim;
  let html = `
    <button type="button" onclick="openCharacterGeneratorForHero()" class="w-full flex items-center gap-2 p-1.5 rounded border text-left transition-colors ${heroActive ? 'bg-[var(--secondary)] border-[var(--primary)]' : 'bg-[var(--background)] border-[var(--border)] hover:border-[var(--primary)]'}">
      <img src="${escHtml(heroThumb)}" alt="${escHtml(project.hero?.name || 'Héros')}" class="w-14 h-16 object-contain shrink-0 bg-black/25 rounded border border-[var(--border)]" />
      <div class="min-w-0 flex-1">
        <div class="text-xs font-bold truncate">🦸 ${escHtml(project.hero?.name || 'Héros')}</div>
        <div class="text-[10px] text-[var(--muted-foreground)] truncate">Héros jouable${heroMedia.portrait ? ' · 🖼' : ''}${heroMedia.sprite ? ' · 🧍' : ''}${project.hero?.imagePrompt ? ' · ✨ Prompt' : ''}${heroHasAnim ? ` · 🎞 ${heroMedia.frameCount}` : ''}</div>
      </div>
    </button>
  `;

  project.scenes.forEach(sc => {
    (sc.hotspots || []).filter(h => h.type === 'npc').forEach(npc => {
      const cfg = charConfigFromNpc(npc);
      const media = getCharacterMediaRefs(npc);
      const thumb = (media.hasAnim && media.anim) || media.sprite || media.portrait || renderCharacterToDataUrl(cfg);
      const isSel = charGen.mode === 'npc' && charGen.targetHotspotId === npc.id;
      const dlg = (project.dialogues || []).find(d => d.id === npc.dialogueId);
      const hasPrompt = !!(npc.imagePrompt || dlg?.imagePrompt);
      const hasAnim = media.hasAnim;
      html += `
        <button type="button" onclick="openCharacterGeneratorForNpc('${sc.id}', '${npc.id}')" class="w-full flex items-center gap-2 p-1.5 rounded border text-left transition-colors ${isSel ? 'bg-[var(--secondary)] border-[var(--primary)]' : 'bg-[var(--background)] border-[var(--border)] hover:border-[var(--primary)]'}">
          <img src="${escHtml(thumb)}" alt="${escHtml(npc.name)}" class="w-14 h-16 object-contain shrink-0 bg-black/25 rounded border border-[var(--border)]" />
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold truncate">${escHtml(npc.name)}</div>
            <div class="text-[10px] text-[var(--muted-foreground)] truncate">${escHtml(sc.name)}${npc.happyArchetype ? ' · ' + escHtml(npc.happyArchetype) : ''}${media.portrait ? ' · 🖼' : ''}${media.sprite ? ' · 🧍' : ''}${hasPrompt ? ' · ✨' : ''}${hasAnim ? ` · 🎞 ${media.frameCount}` : ''}</div>
          </div>
        </button>
      `;
    });
  });

  list.innerHTML = html;
  renderCharGenImportedMedia();
}

function openCharacterGeneratorForHero() {
  charGen.mode = 'hero';
  charGen.targetHotspotId = null;
  charGen.targetSceneId = activeSceneId || project.scenes[0]?.id || null;
  charGen.meta = {
    name: project.hero?.name || 'Héros',
    archetype: 'Protagoniste',
    goal: project.meta?.introLine || "Accomplir l'aventure",
    speechColor: project.hero?.speechColor || '#ffffff',
    lookText: `C'est ${project.hero?.name || 'moi'}, prêt pour l'aventure !`,
    greeting: project.meta?.introLine || "Je suis prêt à explorer !",
    imagePrompt: project.hero?.imagePrompt || '',
    videoPrompt: project.hero?.videoPrompt || ''
  };
  charGen.config = charConfigFromHero(project.hero);
  setEditorTab('characters');
}

function openCharacterGeneratorForNpc(sceneId, hotspotId) {
  const sc = project.scenes.find(s => s.id === sceneId);
  const npc = sc?.hotspots?.find(h => h.id === hotspotId);
  if (!sc || !npc) return;
  const dlg = (project.dialogues || []).find(d => d.id === npc.dialogueId);
  const lookRule = (npc.interactions || []).find(r => r.verb === 'look' && !r.itemId);
  const lookAct = (lookRule?.actions || []).find(a => a.type === 'say_hero');
  charGen.mode = 'npc';
  charGen.targetSceneId = sc.id;
  charGen.targetHotspotId = npc.id;
  charGen.backdrop = sc.bgPreset || 'tavern';
  charGen.meta = {
    name: npc.name,
    archetype: npc.happyArchetype || (NPC_PRESETS[npc.npcPreset]?.label || 'Allié'),
    goal: npc.happyGoal || dlg?.nodes?.[0]?.choices?.[0]?.npcReply || '',
    speechColor: npc.speechColor || '#ffcf6b',
    lookText: lookAct?.text || `${npc.name} semble avoir une histoire à raconter.`,
    greeting: dlg?.nodes?.[0]?.npcText || `Salut ! Moi c'est ${npc.name}.`,
    imagePrompt: npc.imagePrompt || dlg?.imagePrompt || '',
    videoPrompt: npc.videoPrompt || dlg?.videoPrompt || ''
  };
  charGen.config = charConfigFromNpc(npc);
  setEditorTab('characters');
}

function charGenNewBlank() {
  charGen.mode = 'new';
  charGen.targetHotspotId = null;
  charGen.targetSceneId = activeSceneId || project.scenes[0]?.id || null;
  charGenRandomizeAll();
}

function charGenLoadPreset(presetId) {
  const p = CHARGEN_PRESETS.find(x => x.id === presetId);
  if (!p) return;
  charGen.config = JSON.parse(JSON.stringify(p.config));
  if (charGen.mode === 'new') {
    charGen.meta = Object.assign({ imagePrompt: '', videoPrompt: '' }, JSON.parse(JSON.stringify(p.meta)));
  }
  syncCharGenFormInputs();
  renderCharGenPreview();
  showToast(`Archétype « ${p.label} » appliqué`);
}

function charGenSetProp(key, val) {
  charGen.config[key] = val;
  renderCharGenOptionPills();
  renderCharGenPreview();
  updateCharGenPromptPreview();
}

function charGenUpdateMeta(key, val) {
  charGen.meta[key] = val;
  if (key === 'imagePrompt' || key === 'videoPrompt') {
    // Persist live to active Hero or NPC so HappyScenar prompt edits are never lost
    if (charGen.mode === 'hero' && project.hero) {
      project.hero[key] = val;
      saveProject();
    } else if (charGen.mode === 'npc' && charGen.targetHotspotId) {
      for (const s of project.scenes) {
        const found = (s.hotspots || []).find(h => h.id === charGen.targetHotspotId);
        if (found) {
          found[key] = val;
          const dlg = (project.dialogues || []).find(d => d.id === found.dialogueId);
          if (dlg) dlg[key] = val;
          saveProject();
          break;
        }
      }
    }
  }
  if (key === 'speechColor' || key === 'greeting' || key === 'name') renderCharGenPreview();
  if (key === 'name' || key === 'archetype' || key === 'goal' || key === 'lookText' || key === 'imagePrompt') {
    updateCharGenPromptPreview();
  }
}

function charGenSetAnim(anim) {
  charGen.anim = anim;
  if (typeof spriteAnimUi !== 'undefined') {
    spriteAnimUi.activeCycle = anim === 'walk' ? 'walk_right' : anim;
    if (spriteAnimUi.subTab === 'sprites' && typeof renderSpriteAnimEditor === 'function') {
      renderSpriteAnimEditor();
    }
  }
  renderCharGenOptionPills();
  renderCharGenPreview();
}

function charGenSetBackdrop(bg) {
  charGen.backdrop = bg;
  renderCharGenPreview();
}

function charGenToggleFacing() {
  charGen.facing = charGen.facing === 1 ? -1 : 1;
  renderCharGenPreview();
}

function charGenRandomizeLook() {
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  charGen.config = {
    bodyType: pick(CHARGEN_OPTIONS.bodyType).id,
    skinColor: pick(CHARGEN_SWATCHES.skinColor.slice(0, 6)),
    hairStyle: pick(CHARGEN_OPTIONS.hairStyle).id,
    hairColor: pick(CHARGEN_SWATCHES.hairColor),
    hatStyle: pick(CHARGEN_OPTIONS.hatStyle).id,
    hatColor: pick(CHARGEN_SWATCHES.hatColor),
    faceExtra: pick(CHARGEN_OPTIONS.faceExtra).id,
    outfitStyle: pick(CHARGEN_OPTIONS.outfitStyle).id,
    primaryColor: pick(CHARGEN_RANDOM_POOL.outfitPrimaries),
    secondaryColor: pick(CHARGEN_RANDOM_POOL.outfitSecondaries),
    pantsColor: pick(CHARGEN_RANDOM_POOL.pantsColors),
    prop: pick(CHARGEN_OPTIONS.prop).id
  };
  if (charGen.config.bodyType === 'ghost') charGen.config.skinColor = '#74f5a8';
  syncCharGenFormInputs();
  renderCharGenPreview();
}

function charGenRandomizeIdentity() {
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const title = pick(CHARGEN_RANDOM_POOL.titles);
  const fullName = `${title ? title + ' ' : ''}${pick(CHARGEN_RANDOM_POOL.firstNames)} ${pick(CHARGEN_RANDOM_POOL.surnames)}`;
  charGen.meta = {
    name: fullName,
    archetype: pick(CHARGEN_RANDOM_POOL.archetypes),
    goal: pick(CHARGEN_RANDOM_POOL.goals),
    speechColor: pick(CHARGEN_RANDOM_POOL.speechColors),
    lookText: pick(CHARGEN_RANDOM_POOL.lookTemplates),
    greeting: pick(CHARGEN_RANDOM_POOL.greetings)
  };
  syncCharGenFormInputs();
  renderCharGenPreview();
}

function charGenRandomizeAll() {
  charGenRandomizeIdentity();
  charGenRandomizeLook();
  showToast(`Personnage généré : ${charGen.meta.name}`);
}

function charGenApplyAsHero() {
  const cfg = JSON.parse(JSON.stringify(charGen.config));
  const draftAnim = (charGen.mode === 'new' && charGen.spriteAnim && typeof countTotalSpriteFrames === 'function' && countTotalSpriteFrames(charGen.spriteAnim) > 0)
    ? JSON.parse(JSON.stringify(charGen.spriteAnim))
    : project.hero?.spriteAnim;
  project.hero = {
    ...project.hero,
    name: (charGen.meta.name || 'Héros').trim(),
    speechColor: charGen.meta.speechColor || '#ffffff',
    hairColor: cfg.hairColor,
    coatColor: cfg.primaryColor,
    pantsColor: cfg.pantsColor,
    imagePrompt: charGen.meta.imagePrompt || '',
    videoPrompt: charGen.meta.videoPrompt || '',
    charConfig: cfg,
    ...(draftAnim ? { spriteAnim: draftAnim } : {})
  };
  charGen.mode = 'hero';
  charGen.targetHotspotId = null;
  saveProject();
  renderCharGenCastList();
  syncCharGenFormInputs();
  showToast(`🦸 « ${project.hero.name} » est maintenant votre héros jouable !`);
}

function charGenApplyAsNpc() {
  const scSel = document.getElementById('cg-target-scene');
  const targetScId = scSel?.value || activeSceneId || project.scenes[0]?.id;
  const targetSc = project.scenes.find(s => s.id === targetScId);
  if (!targetSc) { showToast('Créez d\'abord une scène.'); return; }

  const name = (charGen.meta.name || 'Nouveau PNJ').trim();
  const cfg = JSON.parse(JSON.stringify(charGen.config));
  const color = charGen.meta.speechColor || '#ffcf6b';
  const lookText = (charGen.meta.lookText || `${name}, un personnage intrigant.`).trim();
  const greeting = (charGen.meta.greeting || `Salut ! Moi c'est ${name}.`).trim();
  const goal = (charGen.meta.goal || '').trim();
  const imgPrompt = (charGen.meta.imagePrompt || '').trim();
  const vidPrompt = (charGen.meta.videoPrompt || '').trim();

  if (charGen.mode === 'npc' && charGen.targetHotspotId) {
    // Update existing NPC
    let oldSc = null, existing = null;
    for (const s of project.scenes) {
      const found = (s.hotspots || []).find(h => h.id === charGen.targetHotspotId);
      if (found) { oldSc = s; existing = found; break; }
    }
    if (existing) {
      existing.name = name;
      existing.speechColor = color;
      existing.charConfig = cfg;
      existing.happyArchetype = charGen.meta.archetype || 'Allié';
      existing.happyGoal = goal;
      existing.imagePrompt = imgPrompt;
      existing.videoPrompt = vidPrompt;
      if (oldSc && oldSc.id !== targetSc.id) {
        oldSc.hotspots = oldSc.hotspots.filter(h => h.id !== existing.id);
        targetSc.hotspots.push(existing);
      }
      // Update look interaction
      const lookR = (existing.interactions || []).find(r => r.verb === 'look' && !r.itemId);
      if (lookR && lookR.actions?.[0]?.type === 'say_hero') {
        lookR.actions[0].text = lookText;
      }
      // Update dialogue greeting if linked
      const dlg = (project.dialogues || []).find(d => d.id === existing.dialogueId);
      if (dlg) {
        dlg.name = name;
        dlg.speakerName = name;
        dlg.speakerColor = color;
        dlg.imagePrompt = imgPrompt;
        dlg.videoPrompt = vidPrompt;
        if (dlg.nodes?.[0]) dlg.nodes[0].npcText = greeting;
      }
      charGen.targetSceneId = targetSc.id;
      activeSceneId = targetSc.id;
      selectedHotspotId = existing.id;
      saveProject();
      renderCharGenCastList();
      syncCharGenFormInputs();
      showToast(`💾 PNJ « ${name} » mis à jour dans ${targetSc.name} !`);
      return;
    }
  }

  // Create new Dialogue tree + NPC Hotspot
  const dlgId = uid('dlg');
  const choices = [];
  if (goal) {
    choices.push({
      id: uid('c'),
      text: `Quel est votre objectif ici ?`,
      npcReply: goal,
      nextNodeId: 'n_root',
      condFlag: '', condItem: '', setFlag: '', giveItem: ''
    });
  }
  choices.push({
    id: uid('c'),
    text: `Avez-vous un conseil pour un aventurier ?`,
    npcReply: `Ramasse tout ce qui n'est pas cloué au sol et utilise ta Pièce d'Or !`,
    nextNodeId: 'n_root',
    condFlag: '', condItem: '', setFlag: '', giveItem: ''
  });
  choices.push({
    id: uid('c'),
    text: `À bientôt, ${name.split(' ')[0]}.`,
    npcReply: `Bon vent !`,
    nextNodeId: 'END',
    condFlag: '', condItem: '', setFlag: '', giveItem: ''
  });

  project.dialogues.push({
    id: dlgId,
    name,
    speakerName: name,
    speakerColor: color,
    imagePrompt: imgPrompt,
    videoPrompt: vidPrompt,
    startNodeId: 'n_root',
    nodes: [{ id: 'n_root', npcText: greeting, choices }]
  });

  const npcCount = (targetSc.hotspots || []).filter(h => h.type === 'npc').length;
  const nx = 86 + ((npcCount * 58) % 168);
  const ny = 80 + ((npcCount % 2) * 8);
  const hsId = uid('hs_npc');
  const newNpc = {
    id: hsId,
    name,
    type: 'npc',
    npcPreset: 'captain',
    charConfig: cfg,
    facing: nx > 160 ? -1 : 1,
    speechColor: color,
    spriteDataUrl: '',
    dialogueId: dlgId,
    happyArchetype: charGen.meta.archetype || 'Allié',
    happyGoal: goal,
    imagePrompt: imgPrompt,
    videoPrompt: vidPrompt,
    x: nx, y: ny, w: 22, h: 38,
    walkTo: { x: Math.max(24, nx - 22), y: Math.min(138, ny + 36) },
    visible: true,
    interactions: [
      { id: uid('r'), verb: 'talk', itemId: '', condFlag: '', actions: [{ type: 'dialogue', target: dlgId }] },
      { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: lookText }] }
    ]
  };
  targetSc.hotspots.push(newNpc);
  charGen.mode = 'npc';
  charGen.targetSceneId = targetSc.id;
  charGen.targetHotspotId = hsId;
  activeSceneId = targetSc.id;
  selectedHotspotId = hsId;
  saveProject();
  renderCharGenCastList();
  syncCharGenFormInputs();
  showToast(`🧑 PNJ « ${name} » ajouté dans ${targetSc.name} avec son dialogue !`);
}

function charGenSendToPixelArt() {
  setEditorTab('pixelart');
  switchPixelArtMode('sprite');
  const bctx = paState.buffer.getContext('2d');
  bctx.imageSmoothingEnabled = false;
  bctx.clearRect(0, 0, paState.w, paState.h);
  drawCustomCharacterSprite(bctx, 12, 31, 0.78, charGen.facing, 0, false, charGen.config, 0);
  renderPixelArtCanvas();
  showToast('Sprite chargé dans l\'Atelier Pixel Art (24×32) !');
}

// --- AI PROMPTS « JEU » POUR PERSONNAGES (TURNAROUND / PORTRAIT / EN PIED) ---
function describeCharConfigForPrompt(cfg, meta, lang) {
  const isFr = lang === 'fr';
  const c = cfg || {};
  const m = meta || {};
  const mapEn = {
    bodyType: { normal: 'medium build', tall: 'tall slender build', stocky: 'stocky broad-shouldered build', small: 'petite build', calavera: 'skeleton Calavera figure', ghost: 'translucent glowing ghost figure' },
    hairStyle: { ponytail: 'ponytail hair', spiky: 'spiky messy hair', long: 'long flowing hair', bob: 'bob haircut', curly: 'curly hair', mohawk: 'mohawk hair', bald: 'bald head' },
    hatStyle: { tricorn: 'pirate tricorn hat', captain_plume: 'feathered captain hat', bandana: 'bandana', voodoo: 'ornate voodoo top hat', hood: 'mysterious hood', crown: 'royal crown', helmet: 'protective helmet', straw: 'woven straw hat' },
    faceExtra: { beard_full: 'full beard', beard_long: 'long flowing beard', mustache: 'expressive mustache', goatee: 'goatee', eyepatch: 'eyepatch', glasses: 'glasses', scar: 'facial scar' },
    outfitStyle: { pirate: 'adventure pirate shirt and sash', coat: 'long tailored captain coat', robe: 'mystical robe and cape', vest: 'seafarer vest', armor: 'armored tunic', suit_checkered: 'checkered vintage jacket suit', stillsuit: 'sci-fi desert stillsuit' },
    prop: { cutlass: 'holding a cutlass blade', mug: 'holding a grog mug', staff: 'holding a mystical voodoo staff', lantern: 'holding a glowing lantern', map: 'holding a rolled treasure map', hook: 'with a metal hook hand', parrot: 'with a colorful parrot perched on the shoulder' }
  };
  const mapFr = {
    bodyType: { normal: 'carrure équilibrée', tall: 'silhouette grande et élancée', stocky: 'carrure robuste et large d\'épaules', small: 'petite taille', calavera: 'personnage squelette Calavera', ghost: 'silhouette fantomatique translucide et luminescente' },
    hairStyle: { ponytail: 'cheveux en queue de cheval', spiky: 'cheveux hirsutes', long: 'cheveux longs', bob: 'coupe au carré', curly: 'cheveux bouclés', mohawk: 'crête punk', bald: 'crâne chauve' },
    hatStyle: { tricorn: 'chapeau tricorne de pirate', captain_plume: 'chapeau de capitaine à plume', bandana: 'bandana', voodoo: 'haut-de-forme vaudou orné', hood: 'capuche mystérieuse', crown: 'couronne royale', helmet: 'casque', straw: 'chapeau de paille' },
    faceExtra: { beard_full: 'barbe fournie', beard_long: 'longue barbe', mustache: 'moustache expressive', goatee: 'bouc', eyepatch: 'cache-œil', glasses: 'lunettes', scar: 'cicatrice au visage' },
    outfitStyle: { pirate: 'chemise d\'aventurier pirate', coat: 'long manteau de capitaine', robe: 'robe et cape mystique', vest: 'gilet marin', armor: 'armure légère', suit_checkered: 'veste vintage à carreaux', stillsuit: 'combinaison distille sci-fi' },
    prop: { cutlass: 'tenant un sabre', mug: 'tenant une chope de grog', staff: 'tenant un bâton vaudou', lantern: 'tenant une lanterne allumée', map: 'tenant une carte au trésor roulée', hook: 'avec un crochet métallique', parrot: 'avec un perroquet coloré sur l\'épaule' }
  };
  const dict = isFr ? mapFr : mapEn;
  const parts = [];
  const charName = (m.name || (isFr ? 'Personnage d\'aventure' : 'Adventure character')).trim();
  const role = (m.archetype || '').trim();
  parts.push(role ? `${charName} (${role})` : charName);
  if (dict.bodyType[c.bodyType]) parts.push(dict.bodyType[c.bodyType]);
  if (dict.hairStyle[c.hairStyle]) parts.push(dict.hairStyle[c.hairStyle]);
  if (c.hatStyle && c.hatStyle !== 'none' && dict.hatStyle[c.hatStyle]) {
    parts.push((isFr ? 'portant un ' : 'wearing a ') + dict.hatStyle[c.hatStyle]);
  }
  if (c.faceExtra && c.faceExtra !== 'none' && dict.faceExtra[c.faceExtra]) {
    parts.push((isFr ? 'avec ' : 'with ') + dict.faceExtra[c.faceExtra]);
  }
  if (dict.outfitStyle[c.outfitStyle]) {
    parts.push((isFr ? 'vêtu de : ' : 'wearing ') + dict.outfitStyle[c.outfitStyle]);
  }
  if (c.prop && c.prop !== 'none' && dict.prop[c.prop]) {
    parts.push(dict.prop[c.prop]);
  }
  if (m.lookText && m.lookText.trim()) {
    parts.push(m.lookText.trim().replace(/\.+$/, ''));
  }
  return parts.join(', ');
}

function charGenSetPromptMode(mode) {
  if (!['turnaround', 'portrait', 'fullbody'].includes(mode)) mode = 'turnaround';
  charGen.promptMode = mode;
  updateCharGenPromptPreview();
}

function getActiveCharGenPrompt() {
  const lang = typeof getPromptLang === 'function' ? getPromptLang() : 'en';
  const imported = (charGen.meta?.imagePrompt || '').trim();
  const baseDesc = imported || describeCharConfigForPrompt(charGen.config, charGen.meta, lang);
  const mode = charGen.promptMode || 'turnaround';
  const kind = mode === 'portrait' ? 'char_portrait' : (mode === 'fullbody' ? 'char_fullbody' : 'char_turnaround');
  return buildAdaptedPointClickPrompt(kind, baseDesc, charGen.meta?.name || 'Character', { lang });
}

function updateCharGenPromptPreview() {
  const mode = charGen.promptMode || 'turnaround';
  document.querySelectorAll('.cg-prompt-mode-btn').forEach(btn => {
    const active = btn.dataset.cgpromptmode === mode;
    btn.className = active
      ? 'cg-prompt-mode-btn px-2 py-1 rounded text-[11px] font-semibold border bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
      : 'cg-prompt-mode-btn px-2 py-1 rounded text-[11px] font-medium border bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]';
  });

  const hasImported = !!(charGen.meta?.imagePrompt && charGen.meta.imagePrompt.trim());
  const badge = document.getElementById('cg-prompt-source-badge');
  if (badge) {
    badge.textContent = hasImported
      ? '✨ Prompt HappyScenar / personnalisé réutilisé'
      : '⚙️ Généré automatiquement depuis l\'apparence';
  }

  const preview = document.getElementById('cg-prompt-preview');
  if (preview && typeof buildAdaptedPointClickPrompt === 'function') {
    preview.value = getActiveCharGenPrompt();
  }
  if (typeof updateSaeSpritesheetPromptPreview === 'function') {
    updateSaeSpritesheetPromptPreview();
  }
}

function copyCharGenPrompt() {
  const txt = getActiveCharGenPrompt();
  const preview = document.getElementById('cg-prompt-preview');
  if (preview) preview.value = txt;
  const modeLabels = {
    turnaround: 'Turnaround (Face/Profil/Dos)',
    portrait: 'Portrait Dialogue',
    fullbody: 'Sprite En Pied'
  };
  const label = modeLabels[charGen.promptMode] || 'Turnaround / Portrait';
  const langTag = (typeof getPromptLang === 'function' ? getPromptLang() : 'en').toUpperCase();
  const engNames = { nanobanana: 'Nano Banana', midjourney: 'Midjourney', flux: 'Flux' };
  const engTag = engNames[typeof getPromptEngine === 'function' ? getPromptEngine() : 'nanobanana'] || 'Nano Banana';
  copyTextWithFeedback(txt, `📋 Prompt ${label} (${engTag} · ${langTag}) copié !`);
}
