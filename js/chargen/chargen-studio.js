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

  document.querySelectorAll('.cg-anim-btn').forEach(btn => {
    const active = btn.dataset.cganim === charGen.anim;
    btn.className = active
      ? 'cg-anim-btn px-2 py-1 rounded text-xs font-semibold border bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
      : 'cg-anim-btn px-2 py-1 rounded text-xs font-medium border bg-[var(--background)] text-[var(--foreground)] border-[var(--border)]';
  });
}

function syncCharGenFormInputs() {
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
  setVal('cg-name', charGen.meta.name);
  setVal('cg-archetype', charGen.meta.archetype);
  setVal('cg-goal', charGen.meta.goal);
  setVal('cg-speech-color', charGen.meta.speechColor || '#ffcf6b');
  setVal('cg-look-text', charGen.meta.lookText);
  setVal('cg-greeting', charGen.meta.greeting);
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
}

function renderCharGenCastList() {
  const list = document.getElementById('chargen-cast-list');
  if (!list) return;
  const heroCfg = charConfigFromHero(project.hero);
  const heroThumb = renderCharacterToDataUrl(heroCfg);
  const heroActive = charGen.mode === 'hero';
  let html = `
    <button type="button" onclick="openCharacterGeneratorForHero()" class="w-full flex items-center gap-2 p-1.5 rounded border text-left transition-colors ${heroActive ? 'bg-[var(--secondary)] border-[var(--primary)]' : 'bg-[var(--background)] border-[var(--border)] hover:border-[var(--primary)]'}">
      <img src="${heroThumb}" alt="" class="w-7 h-9 pixelated shrink-0 bg-black/25 rounded" />
      <div class="min-w-0 flex-1">
        <div class="text-xs font-bold truncate">🦸 ${escHtml(project.hero?.name || 'Héros')}</div>
        <div class="text-[10px] text-[var(--muted-foreground)] truncate">Héros jouable</div>
      </div>
    </button>
  `;

  project.scenes.forEach(sc => {
    (sc.hotspots || []).filter(h => h.type === 'npc').forEach(npc => {
      const cfg = charConfigFromNpc(npc);
      const thumb = npc.spriteDataUrl || renderCharacterToDataUrl(cfg);
      const isSel = charGen.mode === 'npc' && charGen.targetHotspotId === npc.id;
      html += `
        <button type="button" onclick="openCharacterGeneratorForNpc('${sc.id}', '${npc.id}')" class="w-full flex items-center gap-2 p-1.5 rounded border text-left transition-colors ${isSel ? 'bg-[var(--secondary)] border-[var(--primary)]' : 'bg-[var(--background)] border-[var(--border)] hover:border-[var(--primary)]'}">
          <img src="${thumb}" alt="" class="w-7 h-9 pixelated shrink-0 bg-black/25 rounded" />
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold truncate">${escHtml(npc.name)}</div>
            <div class="text-[10px] text-[var(--muted-foreground)] truncate">${escHtml(sc.name)}${npc.happyArchetype ? ' · ' + escHtml(npc.happyArchetype) : ''}</div>
          </div>
        </button>
      `;
    });
  });

  list.innerHTML = html;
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
    greeting: project.meta?.introLine || "Je suis prêt à explorer !"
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
    greeting: dlg?.nodes?.[0]?.npcText || `Salut ! Moi c'est ${npc.name}.`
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
    charGen.meta = JSON.parse(JSON.stringify(p.meta));
  }
  syncCharGenFormInputs();
  renderCharGenPreview();
  showToast(`Archétype « ${p.label} » appliqué`);
}

function charGenSetProp(key, val) {
  charGen.config[key] = val;
  renderCharGenOptionPills();
  renderCharGenPreview();
}

function charGenUpdateMeta(key, val) {
  charGen.meta[key] = val;
  if (key === 'speechColor' || key === 'greeting' || key === 'name') renderCharGenPreview();
}

function charGenSetAnim(anim) {
  charGen.anim = anim;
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
  project.hero = {
    ...project.hero,
    name: (charGen.meta.name || 'Héros').trim(),
    speechColor: charGen.meta.speechColor || '#ffffff',
    hairColor: cfg.hairColor,
    coatColor: cfg.primaryColor,
    pantsColor: cfg.pantsColor,
    charConfig: cfg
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
      existing.spriteDataUrl = '';
      existing.happyArchetype = charGen.meta.archetype || 'Allié';
      existing.happyGoal = goal;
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
