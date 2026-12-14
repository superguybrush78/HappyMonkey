/**
 * HappyMonkey — Éditeur de cycles de sprites animés (spritesheets & images séquentielles).
 * Fichier : js/editor/sprite-anim-editor.js
 */

let spriteAnimUi = {
  subTab: 'appearance', // 'appearance' | 'sprites'
  activeCycle: 'idle',
  promptLayout: 'master_4x10', // 'master_4x10' (4x10) | 'complete_4x8' (4x8) | 'walk_4dir' (4x4) | 'active_cycle' (Nx1)
  promptBgMode: 'transparent', // 'transparent' | 'chroma_green' | 'chroma_magenta'
  chromaKey: {
    enabled: false,
    color: '#00ff00',
    tolerance: 38,
    feather: 12,
    pipetteActive: false
  },
  playing: true,
  previewRaf: null,
  sheetDataUrl: null,
  sheetImg: null,
  sheetCols: 4,
  sheetRows: 10,
  sheetRowIdx: 0,
  addingCycle: false,
  promptExcludeProps: ''
};

function getSpriteAnimTargetObject() {
  if (typeof charGen === 'undefined') return project?.hero || null;
  if (charGen.mode === 'hero') return project.hero;
  if (charGen.mode === 'npc' && charGen.targetHotspotId) {
    for (let i = 0; i < (project.scenes || []).length; i++) {
      const found = (project.scenes[i].hotspots || []).find(h => h.id === charGen.targetHotspotId);
      if (found) return found;
    }
  }
  if (!charGen.spriteAnim) charGen.spriteAnim = createDefaultSpriteAnim();
  return charGen;
}

function getSpriteAnimTargetLabel() {
  if (typeof charGen === 'undefined') return 'Héros';
  if (charGen.mode === 'hero') return `🦸 Héros (${project.hero?.name || 'Héros'})`;
  if (charGen.mode === 'npc') return `🧑 PNJ (${charGen.meta?.name || 'PNJ'})`;
  return `✨ Nouveau personnage (${charGen.meta?.name || 'Brouillon'})`;
}

function getActiveSaeSpritesheetPrompt() {
  const lang = typeof getPromptLang === 'function' ? getPromptLang() : 'en';
  const isFr = lang === 'fr';
  const imported = (typeof charGen !== 'undefined' && charGen.meta?.imagePrompt || '').trim();
  const baseDesc = imported || (typeof describeCharConfigForPrompt === 'function'
    ? describeCharConfigForPrompt(charGen?.config, charGen?.meta, lang)
    : (charGen?.meta?.name || 'Character'));
  const cfg = charGen?.config || {};
  const paletteNote = !imported && cfg.primaryColor
    ? (isFr
      ? ` Palette de couleurs fidèle : tenue ${cfg.primaryColor}, chemise/accent ${cfg.secondaryColor || '#f2efe9'}, pantalon ${cfg.pantsColor || '#2a223b'}, cheveux ${cfg.hairColor || '#f2c94c'}.`
      : ` Consistent color palette: main outfit ${cfg.primaryColor}, shirt/accent ${cfg.secondaryColor || '#f2efe9'}, trousers ${cfg.pantsColor || '#2a223b'}, hair ${cfg.hairColor || '#f2c94c'}.`)
    : '';
  const fullDesc = `${baseDesc.replace(/\.+$/, '')}.${paletteNote}`;
  const layout = spriteAnimUi.promptLayout || 'master_4x10';
  const kindMap = {
    master_8x10: 'char_spritesheet_4x10',
    master_4x10: 'char_spritesheet_4x10',
    complete_4x8: 'char_spritesheet_4x8',
    full_sheet: 'char_spritesheet_4x8',
    walk_4dir: 'char_spritesheet_4dir',
    active_cycle: 'char_spritesheet_cycle'
  };
  const kind = kindMap[layout] || 'char_spritesheet_4x10';
  const target = getSpriteAnimTargetObject();
  const allDefs = typeof getAllSpriteCycleDefs === 'function' ? getAllSpriteCycleDefs(target?.spriteAnim) : SPRITE_CYCLE_DEFS;
  const activeDef = allDefs.find(d => d.id === spriteAnimUi.activeCycle);
  let out = typeof buildAdaptedPointClickPrompt === 'function'
    ? buildAdaptedPointClickPrompt(kind, fullDesc, charGen?.meta?.name || 'Character', {
      lang,
      cycleId: spriteAnimUi.activeCycle || 'idle',
      cycleLabel: activeDef?.label || '',
      cols: layout === 'master_8x10' ? 8 : (spriteAnimUi.sheetCols || 4),
      bgMode: spriteAnimUi.promptBgMode || 'transparent',
      excludeProps: spriteAnimUi.promptExcludeProps || ''
    })
    : fullDesc;
  if (layout === 'master_12x10') {
    out = out.replace(/4 columns/gi, '12 columns').replace(/40 poses/gi, '120 poses') +
      ' CRITICAL LUCASARTS 12-FRAME GAIT RULE (12 columns per walk row, like Monkey Island 3): EMPTY HANDS (no props). Show a silky-smooth 12-frame full-stride walk cycle: 6 frames for right step + 6 frames for left step, with pronounced 45-degree arm swing, clear knee lift, wide stride extension, and subtle vertical head bobbing. Frame 12 loops seamlessly back to Frame 1.';
  } else if (layout === 'master_8x10') {
    out = out.replace(/4 columns/gi, '8 columns').replace(/40 poses/gi, '80 poses') +
      ' CRITICAL GAIT RULE (8 columns per walk row): EMPTY HANDS (NO scroll, NO map, NO prop in hands). NEVER repeat the same static stride! Show 8 distinct biomechanical phases with wide leg separation and pronounced opposite arm swing: Col 1 Right heel-strike contact (wide stride, left arm forward), Col 2 Down/recoil weight-shift, Col 3 Passing leg (knee bent passing standing leg), Col 4 High-point push-off, Col 5 Left heel-strike contact (wide stride, right arm forward), Col 6 Down/recoil, Col 7 Passing leg, Col 8 High-point push-off (loops seamlessly back to Col 1).';
  } else {
    out += ' CRITICAL: EMPTY HANDS (no props). Each column in walk rows MUST show a distinctly different leg & arm phase (Contact, Down, Passing, Push-off) with clear arm swing — NEVER repeat the same stride pose across columns.';
  }
  return out;
}

function updateSaeSpritesheetPromptPreview() {
  const layout = spriteAnimUi.promptLayout || 'master_4x10';
  document.querySelectorAll('[data-sae-prompt-layout]').forEach(btn => {
    const active = btn.dataset.saePromptLayout === layout;
    btn.className = active
      ? 'px-2 py-1 rounded text-[11px] font-semibold border bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
      : 'px-2 py-1 rounded text-[11px] font-medium border bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]';
  });
  const bgMode = spriteAnimUi.promptBgMode || 'transparent';
  document.querySelectorAll('[data-sae-bg-mode]').forEach(btn => {
    const active = btn.dataset.saeBgMode === bgMode;
    btn.className = active
      ? 'px-2 py-0.5 rounded text-[11px] font-semibold border bg-[#065f46] text-[#ecfdf5] border-[#10b981]'
      : 'px-2 py-0.5 rounded text-[11px] font-medium border bg-[var(--card)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)]';
  });
  const badge = document.getElementById('sae-prompt-source-badge');
  if (badge) {
    const hasImported = !!(typeof charGen !== 'undefined' && charGen.meta?.imagePrompt && charGen.meta.imagePrompt.trim());
    badge.textContent = hasImported
      ? '✨ Prompt HappyScenar / personnalisé réutilisé'
      : `⚙️ Généré depuis l'apparence de ${charGen?.meta?.name || 'ce personnage'}`;
  }
  const ta = document.getElementById('sae-spritesheet-prompt-preview');
  if (ta) ta.value = getActiveSaeSpritesheetPrompt();
}

function saeSetPromptLayout(layout) {
  if (layout === 'full_sheet') layout = 'complete_4x8';
  if (!['master_12x10', 'master_8x10', 'master_4x10', 'complete_4x8', 'walk_4dir', 'active_cycle'].includes(layout)) layout = 'master_4x10';
  spriteAnimUi.promptLayout = layout;
  updateSaeSpritesheetPromptPreview();
}

function inferExcludePropsFromLabel(label) {
  const raw = String(label || '').trim().toLowerCase();
  if (!raw) return '';
  const norm = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const propPairs = [
    { re: /\b(echelle|ladders?)\b/, out: 'échelle, ladder' },
    { re: /\b(portes?|doors?)\b/, out: 'porte, door' },
    { re: /\b(coffres?|chests?)\b/, out: 'coffre, chest' },
    { re: /\b(chaises?|chairs?)\b/, out: 'chaise, chair' },
    { re: /\b(cordes?|ropes?)\b/, out: 'corde, rope' },
    { re: /\b(murs?|walls?)\b/, out: 'mur, wall' },
    { re: /\b(eau|water|nager|swim(?:ming)?)\b/, out: 'eau, water' },
    { re: /\b(tables?)\b/, out: 'table' },
    { re: /\b(bateaux?|barques?|boats?)\b/, out: 'bateau, boat' },
    { re: /\b(trappes?|trapdoors?)\b/, out: 'trappe, trapdoor' },
    { re: /\b(fenetres?|windows?)\b/, out: 'fenêtre, window' },
    { re: /\b(leviers?|levers?)\b/, out: 'levier, lever' }
  ];
  const matched = [];
  for (const p of propPairs) {
    if (p.re.test(norm)) matched.push(p.out);
  }
  return matched.join(', ');
}

function saeSetPromptExcludeProps(val) {
  spriteAnimUi.promptExcludeProps = String(val ?? '');
  updateSaeSpritesheetPromptPreview();
}

function saeSetPromptBgMode(mode) {
  if (!['transparent', 'chroma_green', 'chroma_magenta'].includes(mode)) mode = 'transparent';
  spriteAnimUi.promptBgMode = mode;
  if (mode === 'chroma_green') spriteAnimUi.chromaKey.color = '#00ff00';
  else if (mode === 'chroma_magenta') spriteAnimUi.chromaKey.color = '#ff00ff';
  const colInp = document.getElementById('sae-chroma-color');
  if (colInp) colInp.value = spriteAnimUi.chromaKey.color;
  const hexLbl = document.getElementById('sae-chroma-hex');
  if (hexLbl) hexLbl.textContent = spriteAnimUi.chromaKey.color.toUpperCase();
  updateSaeSpritesheetPromptPreview();
  if (spriteAnimUi.chromaKey.enabled) drawSaeSpritesheetGrid();
}

function saeSyncGridToPromptLayout() {
  const layout = spriteAnimUi.promptLayout || 'master_4x10';
  if (layout === 'master_12x10') {
    spriteAnimUi.sheetCols = 12;
    spriteAnimUi.sheetRows = 10;
    spriteAnimUi.sheetRowIdx = 0;
  } else if (layout === 'master_8x10') {
    spriteAnimUi.sheetCols = 8;
    spriteAnimUi.sheetRows = 10;
    spriteAnimUi.sheetRowIdx = 0;
  } else if (layout === 'master_4x10') {
    spriteAnimUi.sheetCols = 4;
    spriteAnimUi.sheetRows = 10;
    spriteAnimUi.sheetRowIdx = 0;
  } else if (layout === 'complete_4x8' || layout === 'full_sheet') {
    spriteAnimUi.sheetCols = 4;
    spriteAnimUi.sheetRows = 8;
    spriteAnimUi.sheetRowIdx = 0;
  } else if (layout === 'active_cycle') {
    spriteAnimUi.sheetCols = Math.max(2, spriteAnimUi.sheetCols || 8);
    spriteAnimUi.sheetRows = 1;
    spriteAnimUi.sheetRowIdx = 0;
  } else {
    spriteAnimUi.sheetCols = 4;
    spriteAnimUi.sheetRows = 4;
    spriteAnimUi.sheetRowIdx = 0;
  }
  renderSpriteAnimEditor();
  showToast(`🧩 Grille du découpeur réglée sur ${spriteAnimUi.sheetCols}×${spriteAnimUi.sheetRows} !`);
}

function copySaeSpritesheetPrompt() {
  const txt = getActiveSaeSpritesheetPrompt();
  const ta = document.getElementById('sae-spritesheet-prompt-preview');
  if (ta) ta.value = txt;
  const langTag = typeof getPromptLang === 'function' ? getPromptLang().toUpperCase() : 'EN';
  const labels = {
    master_8x10: 'Master Fluide 8×10 (80 poses, 8 frames/cycle)',
    master_4x10: 'Master Spritesheet 4×10 (40 poses)',
    complete_4x8: 'Spritesheet complète 4×8 (32 poses)',
    walk_4dir: 'Spritesheet 4×4 (Marche 4 directions)',
    active_cycle: `Bande cycle ${spriteAnimUi.activeCycle}`
  };
  copyTextWithFeedback(txt, `✨ Prompt ${labels[spriteAnimUi.promptLayout] || 'Spritesheet'} (${langTag}) copié !`);
}

function persistSpriteAnimChanges() {
  if (charGen.mode === 'hero' || charGen.mode === 'npc') {
    saveProject();
    if (typeof renderCharGenCastList === 'function') renderCharGenCastList();
    if (typeof renderEditorCanvas === 'function') renderEditorCanvas();
  }
  if (typeof renderCharGenAnimBar === 'function') renderCharGenAnimBar();
  if (typeof renderCharGenPreview === 'function') renderCharGenPreview();
}

function setCharGenRightPanel(panel) {
  spriteAnimUi.subTab = panel === 'sprites' ? 'sprites' : 'appearance';
  const appEl = document.getElementById('chargen-appearance-panel');
  const sprEl = document.getElementById('chargen-sprite-anim-panel');
  if (appEl) appEl.classList.toggle('hidden', spriteAnimUi.subTab !== 'appearance');
  if (sprEl) sprEl.classList.toggle('hidden', spriteAnimUi.subTab !== 'sprites');

  document.querySelectorAll('[data-cg-subtab]').forEach(btn => {
    const active = btn.dataset.cgSubtab === spriteAnimUi.subTab;
    btn.className = active
      ? 'px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]'
      : 'px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--background)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]';
  });

  if (spriteAnimUi.subTab === 'sprites') {
    renderSpriteAnimEditor();
    startSpriteAnimPreviewLoop();
  } else {
    stopSpriteAnimPreviewLoop();
  }
}

function openSpriteAnimEditorForNpc(sceneId, hotspotId) {
  openCharacterGeneratorForNpc(sceneId, hotspotId);
  setCharGenRightPanel('sprites');
}

function openSpriteAnimEditorForHero() {
  openCharacterGeneratorForHero();
  setCharGenRightPanel('sprites');
}

function renderSpriteAnimEditor() {
  const panel = document.getElementById('chargen-sprite-anim-panel');
  if (!panel) return;
  const target = getSpriteAnimTargetObject();
  const sa = ensureSpriteAnim(target);
  const allDefs = typeof getAllSpriteCycleDefs === 'function' ? getAllSpriteCycleDefs(sa) : SPRITE_CYCLE_DEFS;
  let cycKey = spriteAnimUi.activeCycle || 'idle';
  if (!sa.cycles[cycKey]) {
    cycKey = 'idle';
    spriteAnimUi.activeCycle = 'idle';
  }
  const cyc = sa.cycles[cycKey] || sa.cycles.idle;
  const totalFrames = countTotalSpriteFrames(sa);
  const activeDef = allDefs.find(d => d.id === cycKey) || allDefs[0];

  const cycleButtonsHtml = allDefs.map(d => {
    const cnt = sa.cycles[d.id]?.frames?.length || 0;
    const active = d.id === cycKey;
    const shortLbl = d.short || d.label.split(' ')[0];
    return `
      <button type="button" data-sae-cycle="${escHtml(d.id)}" onclick="saeSelectCycle('${escHtml(d.id)}')"
        class="px-2 py-1 rounded text-[11px] border flex items-center gap-1 transition-colors ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-semibold' : (d.custom ? 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--primary)] hover:opacity-90' : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]')}" title="${escHtml(d.label)}${d.custom ? ' (cycle personnalisé)' : ''}">
        <span>${d.icon}</span>
        <span>${escHtml(shortLbl)}</span>
        <span class="px-1 rounded text-[10px] font-mono ${cnt > 0 ? 'bg-black/25' : 'opacity-50'}">${cnt}</span>
      </button>`;
  }).join('') + `
    <button type="button" id="btn-sae-add-cycle" onclick="saeOpenAddCycleForm()"
      class="px-2 py-1 rounded text-[11px] font-semibold border border-dashed border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--secondary)]"
      title="Créer un nouveau cycle d'animation personnalisé (ex. Grimper, Danser, Crocheter, Nager...)">
      + Cycle perso
    </button>
  `;

  const addCycleFormHtml = spriteAnimUi.addingCycle ? `
    <div id="sae-add-cycle-form" class="bg-[var(--background)] border border-[var(--primary)] rounded-lg p-2.5 space-y-2">
      <div class="flex items-center justify-between">
        <span class="font-bold text-[var(--foreground)]">✨ Nouveau cycle d'action personnalisé</span>
        <button type="button" onclick="saeCancelAddCycleForm()" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">✕</button>
      </div>
      <div class="grid grid-cols-12 gap-1.5 items-end">
        <label class="col-span-3 flex flex-col gap-0.5">
          <span class="text-[10px] text-[var(--muted-foreground)]">Icône</span>
          <select id="sae-new-cycle-icon" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
            <option value="⚡">⚡ Action</option>
            <option value="🧗">🧗 Grimper</option>
            <option value="🗝">🗝 Crocheter</option>
            <option value="💃">💃 Danser</option>
            <option value="🏊">🏊 Nager</option>
            <option value="⚔">⚔ Combattre</option>
            <option value="🛌">🛌 Dormir</option>
            <option value="🏃">🏃 Courir</option>
            <option value="🎭">🎭 Déguiser</option>
            <option value="✨">✨ Magie</option>
          </select>
        </label>
        <label class="col-span-6 flex flex-col gap-0.5">
          <span class="text-[10px] text-[var(--muted-foreground)]">Nom du cycle (ex. Grimper, Danser...)</span>
          <input id="sae-new-cycle-label" type="text" placeholder="Ex : Grimper à l'échelle" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)]" />
        </label>
        <label class="col-span-3 flex flex-col gap-0.5">
          <span class="text-[10px] text-[var(--muted-foreground)]">FPS</span>
          <input id="sae-new-cycle-fps" type="number" min="1" max="24" value="8" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        </label>
      </div>
      <div class="flex items-center justify-between gap-2">
        <label class="flex items-center gap-1.5 cursor-pointer text-[11px]">
          <input id="sae-new-cycle-loop" type="checkbox" class="accent-[var(--primary)]" />
          <span>Jouer en boucle</span>
        </label>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="saeCancelAddCycleForm()" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] text-[11px]">Annuler</button>
          <button type="button" id="btn-sae-confirm-cycle" onclick="saeCreateCustomCycle()" class="px-2.5 py-1 rounded bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-[11px] hover:opacity-90">✓ Créer le cycle</button>
        </div>
      </div>
    </div>
  ` : '';

  const framesHtml = cyc.frames.length
    ? cyc.frames.map((src, i) => `
        <div class="bg-[var(--background)] border border-[var(--border)] rounded p-1.5 flex flex-col items-center gap-1 w-[82px] shrink-0" data-sae-frame-idx="${i}">
          <div class="w-14 h-14 flex items-center justify-center rounded bg-[#0c111d] overflow-hidden border border-[var(--border)]">
            <img src="${src}" alt="Frame ${i + 1}" class="max-w-full max-h-full object-contain ${sa.pixelated ? 'pixelated' : ''}" />
          </div>
          <div class="text-[10px] font-mono text-[var(--muted-foreground)]">#${i + 1}</div>
          <div class="flex items-center gap-0.5">
            <button type="button" onclick="saeMoveFrame(${i}, -1)" class="px-1 py-0.5 rounded bg-[var(--secondary)] text-[10px] hover:opacity-80" title="Déplacer à gauche" ${i === 0 ? 'disabled' : ''}>◀</button>
            <button type="button" onclick="saeDuplicateFrame(${i})" class="px-1 py-0.5 rounded bg-[var(--secondary)] text-[10px] hover:opacity-80" title="Dupliquer">⧉</button>
            <button type="button" onclick="saeDeleteFrame(${i})" class="px-1 py-0.5 rounded bg-[var(--secondary)] text-[var(--error)] text-[10px] hover:opacity-80" title="Supprimer">✕</button>
            <button type="button" onclick="saeMoveFrame(${i}, 1)" class="px-1 py-0.5 rounded bg-[var(--secondary)] text-[10px] hover:opacity-80" title="Déplacer à droite" ${i === cyc.frames.length - 1 ? 'disabled' : ''}>▶</button>
          </div>
        </div>
      `).join('')
    : `<div class="w-full py-4 text-center text-[11px] text-[var(--muted-foreground)] border border-dashed border-[var(--border)] rounded">
         Aucune frame dans ce cycle. Importez une feuille de sprites, des images séquentielles ou cliquez sur « ✨ Capturer 4 frames ».
       </div>`;

  const curLang = typeof getPromptLang === 'function' ? getPromptLang() : 'en';
  const curEng = typeof getPromptEngine === 'function' ? getPromptEngine() : 'nanobanana';

  panel.innerHTML = `
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-lg p-3.5 space-y-3 text-xs">
      <!-- HEADER & MASTER TOGGLE -->
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div>
          <h2 class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">🎞 Cycles de Sprites Animés</h2>
          <p class="text-[11px] text-[var(--muted-foreground)]">Cible : <strong class="text-[var(--foreground)]">${escHtml(getSpriteAnimTargetLabel())}</strong> · ${totalFrames} frame${totalFrames > 1 ? 's' : ''}</p>
        </div>
        <label class="flex items-center gap-2 px-2.5 py-1.5 rounded-md border ${sa.enabled ? 'border-[#10b981] bg-[#064e3b] text-[#ecfdf5]' : 'border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]'} cursor-pointer font-semibold">
          <input id="sae-chk-enabled" type="checkbox" ${sa.enabled ? 'checked' : ''} onchange="saeSetEnabled(this.checked)" class="accent-[#10b981]" />
          <span>${sa.enabled ? 'Cycles actifs' : 'Repli 5 moteurs'}</span>
        </label>
      </div>

      <p class="text-[11px] text-[var(--muted-foreground)]">
        Quand activé avec au moins 1 frame, le moteur joue vos cycles personnalisés (avec miroir auto Droite ↔ Gauche). Ajoutez autant de cycles personnalisés que nécessaire et déclenchez-les via l'action « 🎞 Jouer une animation » dans vos règles.
      </p>

      <!-- CYCLE SELECTOR (10 BUILT-IN + CUSTOM) -->
      <div class="flex flex-wrap gap-1.5" id="sae-cycle-bar">
        ${cycleButtonsHtml}
      </div>
      ${addCycleFormHtml}

      <!-- LIVE PREVIEW + SETTINGS -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5">
        <div class="sm:col-span-5 flex flex-col items-center gap-1.5">
          <div class="w-full rounded overflow-hidden border border-[var(--border)] bg-[#0c111d]" style="aspect-ratio: 4/3;">
            <canvas id="sae-preview-canvas" width="160" height="120" class="w-full h-full block"></canvas>
          </div>
          <div class="flex items-center gap-1.5 w-full">
            <button type="button" onclick="saeTogglePlay()" class="flex-1 px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] font-semibold hover:border-[var(--primary)]">
              ${spriteAnimUi.playing ? '⏸ Pause' : '▶ Lecture'}
            </button>
            <button type="button" onclick="saeCaptureFromActiveEngine()" class="flex-1 px-2 py-1 rounded bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold hover:opacity-90" title="Capture 4 frames animées depuis le moteur graphique actif pour tester ou retoucher">
              ✨ Capturer 4 frames
            </button>
          </div>
        </div>

        <div class="sm:col-span-7 space-y-2">
          <div class="font-semibold text-[var(--foreground)]">${activeDef.icon} ${escHtml(activeDef.label)}${activeDef.custom ? ' <span class="text-[10px] font-mono text-[var(--primary)]">(Perso)</span>' : ''}</div>
          <div class="grid grid-cols-2 gap-2">
            <label class="flex flex-col gap-0.5">
              <span class="text-[11px] text-[var(--muted-foreground)]">Vitesse : <strong id="sae-fps-val">${cyc.fps} FPS</strong></span>
              <input id="sae-inp-fps" type="range" min="1" max="24" step="1" value="${cyc.fps}" oninput="saeUpdateCycleProp('fps', parseInt(this.value, 10))" class="accent-[var(--primary)]" />
            </label>
            <label class="flex flex-col gap-0.5">
              <span class="text-[11px] text-[var(--muted-foreground)]">Échelle : <strong id="sae-scale-val">${(sa.scale || 1).toFixed(2)}×</strong></span>
              <input id="sae-inp-scale" type="range" min="0.5" max="2.0" step="0.05" value="${sa.scale || 1}" oninput="saeUpdateRootProp('scale', parseFloat(this.value))" class="accent-[var(--primary)]" />
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3 pt-0.5">
            <label class="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" ${cyc.loop !== false ? 'checked' : ''} onchange="saeUpdateCycleProp('loop', this.checked)" class="accent-[var(--primary)]" />
              <span>Boucle</span>
            </label>
            <label class="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" ${cyc.flipX ? 'checked' : ''} onchange="saeUpdateCycleProp('flipX', this.checked)" class="accent-[var(--primary)]" />
              <span>Miroir H</span>
            </label>
            <label class="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" ${sa.pixelated !== false ? 'checked' : ''} onchange="saeUpdateRootProp('pixelated', this.checked)" class="accent-[var(--primary)]" />
              <span>Pixel Art net</span>
            </label>
          </div>
          <div class="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--border)]">
            <label class="px-2.5 py-1 rounded bg-[var(--secondary)] border border-[var(--primary)] font-semibold cursor-pointer hover:opacity-90">
              🖼 + Images séquentielles
              <input id="sae-seq-input" type="file" accept="image/*" multiple class="hidden" onchange="saeImportSequentialImages(event)" />
            </label>
            <button type="button" onclick="saeClearCycle()" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] text-[var(--error)] hover:opacity-90">🗑 Vider</button>
            ${activeDef.custom ? `<button type="button" onclick="saeDeleteActiveCustomCycle()" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--error)] text-[var(--error)] font-semibold hover:opacity-90">✕ Suppr. cycle</button>` : ''}
          </div>
        </div>
      </div>

      <!-- FRAME TIMELINE STRIP -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Images du cycle « ${escHtml(activeDef.label)} » (${cyc.frames.length})</span>
        </div>
        <div id="sae-frames-strip" class="flex gap-2 overflow-x-auto pb-1 custom-scroll">
          ${framesHtml}
        </div>
      </div>

      <!-- AI SPRITESHEET PROMPT GENERATOR (CURRENT CHARACTER) -->
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5 space-y-2" id="sae-spritesheet-prompt-card">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-bold text-[var(--foreground)]">✨ Prompt IA — Spritesheet complète</div>
            <div id="sae-prompt-source-badge" class="text-[10px] text-[var(--muted-foreground)]"></div>
          </div>
          <div class="flex items-center gap-1.5">
            <select data-prompt-engine-select onchange="setPromptEngine(this.value)" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[11px] font-medium" title="Calibrer le prompt spritesheet pour ce moteur IA">
              <option value="nanobanana" ${curEng === 'nanobanana' ? 'selected' : ''}>🍌 Nano Banana</option>
              <option value="midjourney" ${curEng === 'midjourney' ? 'selected' : ''}>🎨 Midjourney v6.1</option>
              <option value="flux" ${curEng === 'flux' ? 'selected' : ''}>⚡ Flux</option>
            </select>
            <button type="button" data-prompt-lang-toggle onclick="togglePromptLang()" class="px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] text-[11px] font-semibold">
              ${curLang === 'fr' ? '🇫🇷 FR → EN' : '🇬🇧 EN → FR'}
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-sae-prompt-layout="master_12x10" onclick="saeSetPromptLayout('master_12x10')" class="px-2 py-1 rounded text-[11px] border" title="10 lignes × 12 colonnes (120 poses) : marche ultra-fluide style Monkey Island 3">✨ LucasArts 12×10 (120)</button>
          <button type="button" data-sae-prompt-layout="master_8x10" onclick="saeSetPromptLayout('master_8x10')" class="px-2 py-1 rounded text-[11px] border" title="10 lignes × 8 colonnes (80 poses) : marche ultra-fluide à 8 phases (Contact, Descente, Passage, Poussée G/D)">🌊 Fluide 8×10 (80)</button>
          <button type="button" data-sae-prompt-layout="master_4x10" onclick="saeSetPromptLayout('master_4x10')" class="px-2 py-1 rounded text-[11px] border" title="10 lignes × 4 colonnes (40 poses) : Attente, 4 dir, Parole, Action, Ramasser, Observer, Réaction">🏆 Master 4×10 (40)</button>
          <button type="button" data-sae-prompt-layout="complete_4x8" onclick="saeSetPromptLayout('complete_4x8')" class="px-2 py-1 rounded text-[11px] border" title="8 lignes × 4 colonnes (32 poses) : Attente, 4 dir, Parole, Action, Ramasser">🎬 Complète 4×8 (32)</button>
          <button type="button" data-sae-prompt-layout="walk_4dir" onclick="saeSetPromptLayout('walk_4dir')" class="px-2 py-1 rounded text-[11px] border" title="4 lignes × 4 colonnes (16 poses) : Marche Bas, Gauche, Droite, Haut">🧩 Marche 4×4 (16)</button>
          <button type="button" data-sae-prompt-layout="active_cycle" onclick="saeSetPromptLayout('active_cycle')" class="px-2 py-1 rounded text-[11px] border">🎞 Cycle actif (${spriteAnimUi.sheetCols}×1)</button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] text-[var(--muted-foreground)] font-semibold uppercase tracking-wider">Fond :</span>
          <button type="button" data-sae-bg-mode="transparent" onclick="saeSetPromptBgMode('transparent')" class="px-2 py-0.5 rounded text-[11px] border">🏁 Transparent PNG</button>
          <button type="button" data-sae-bg-mode="chroma_green" onclick="saeSetPromptBgMode('chroma_green')" class="px-2 py-0.5 rounded text-[11px] border">🟩 Chroma #00FF00</button>
          <button type="button" data-sae-bg-mode="chroma_magenta" onclick="saeSetPromptBgMode('chroma_magenta')" class="px-2 py-0.5 rounded text-[11px] border">🟪 Chroma #FF00FF</button>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="sae-prompt-exclude" class="text-[10px] text-[var(--muted-foreground)] font-semibold whitespace-nowrap" title="Objets du décor à exclure absolument du sprite (le personnage doit mimer l'action seul dans le vide)">🚫 Sans décor/objet :</label>
          <input id="sae-prompt-exclude" type="text" value="${escHtml(spriteAnimUi.promptExcludeProps || '')}" oninput="saeSetPromptExcludeProps(this.value)" placeholder="Ex : échelle, porte, coffre, corde (mime seul dans le vide)..." class="flex-1 px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] text-[11px]" />
        </div>

        <textarea id="sae-spritesheet-prompt-preview" rows="3" readonly class="w-full px-2 py-1.5 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-mono text-[11px] leading-snug"></textarea>

        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="btn-copy-sae-prompt" onclick="copySaeSpritesheetPrompt()" class="flex-1 px-2.5 py-1.5 rounded font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90">
            📋 Copier le prompt Spritesheet
          </button>
          <button type="button" onclick="saeSyncGridToPromptLayout()" class="px-2.5 py-1.5 rounded font-medium bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]" title="Régler automatiquement les colonnes/lignes du découpeur ci-dessous pour correspondre à ce format">
            ⚙ Régler grille
          </button>
        </div>
      </div>

      <!-- SPRITESHEET SLICER + CHROMA KEY PIPETTE -->
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-bold text-[var(--foreground)]">🧩 Découpeur de Feuille de Sprites (Spritesheet)</div>
            <div class="text-[11px] text-[var(--muted-foreground)]">Importez une grille PNG/WebP, détourage Chroma Key à la pipette, puis découpez en 1 clic.</div>
          </div>
          <label class="px-2.5 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] font-semibold cursor-pointer hover:border-[var(--primary)]">
            📂 Charger spritesheet
            <input id="sae-sheet-input" type="file" accept="image/*" class="hidden" onchange="saeLoadSpritesheet(event)" />
          </label>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <label class="flex flex-col gap-0.5">
            <span class="text-[11px] text-[var(--muted-foreground)]">Colonnes</span>
            <input id="sae-sheet-cols" type="number" min="1" max="24" value="${spriteAnimUi.sheetCols}" onchange="saeSetSheetGrid('sheetCols', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
          </label>
          <label class="flex flex-col gap-0.5">
            <span class="text-[11px] text-[var(--muted-foreground)]">Lignes</span>
            <input id="sae-sheet-rows" type="number" min="1" max="24" value="${spriteAnimUi.sheetRows}" onchange="saeSetSheetGrid('sheetRows', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
          </label>
          <label class="flex flex-col gap-0.5">
            <span class="text-[11px] text-[var(--muted-foreground)]">Ligne cible (0..)</span>
            <input id="sae-sheet-rowidx" type="number" min="0" max="23" value="${spriteAnimUi.sheetRowIdx}" onchange="saeSetSheetGrid('sheetRowIdx', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
          </label>
        </div>

        <!-- CHROMA KEY & PIPETTE BAR -->
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-md p-2 space-y-2" id="sae-chromakey-bar">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="flex items-center gap-1.5 cursor-pointer font-semibold text-[var(--foreground)]">
              <input id="sae-chroma-enabled" type="checkbox" ${spriteAnimUi.chromaKey.enabled ? 'checked' : ''} onchange="saeSetChromaProp('enabled', this.checked)" class="accent-[#10b981]" />
              <span>🪄 Détourage Chroma Key</span>
            </label>
            <div class="flex flex-wrap items-center gap-1.5">
              <input id="sae-chroma-color" type="color" value="${spriteAnimUi.chromaKey.color}" oninput="saeSetChromaProp('color', this.value)" class="w-6 h-6 rounded border border-[var(--border)] cursor-pointer" title="Couleur de fond à rendre transparente" />
              <span id="sae-chroma-hex" class="font-mono text-[10px] text-[var(--muted-foreground)]">${spriteAnimUi.chromaKey.color.toUpperCase()}</span>
              <button type="button" id="sae-btn-pipette" onclick="saeTogglePipette()" class="px-2 py-0.5 rounded text-[11px] font-semibold border ${spriteAnimUi.chromaKey.pipetteActive ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]'}" title="Cliquer puis cliquer sur la couleur du fond dans la spritesheet">
                🧪 Pipette${spriteAnimUi.chromaKey.pipetteActive ? ' (active)' : ''}
              </button>
              <button type="button" onclick="saeAutoPickChromaCorner()" class="px-2 py-0.5 rounded text-[11px] bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]" title="Échantillonner automatiquement la couleur du coin haut-gauche">
                🎯 Auto (coin)
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <label class="sm:col-span-7 flex flex-col gap-0.5">
              <span class="text-[10px] text-[var(--muted-foreground)]">Tolérance Chroma : <strong id="sae-chroma-tol-val">${spriteAnimUi.chromaKey.tolerance}</strong></span>
              <input id="sae-chroma-tol" type="range" min="0" max="140" step="2" value="${spriteAnimUi.chromaKey.tolerance}" oninput="saeSetChromaProp('tolerance', parseInt(this.value, 10))" class="accent-[#10b981]" />
            </label>
            <div class="sm:col-span-5 flex justify-end">
              <button type="button" onclick="saeApplyChromaKeyToActiveCycle()" class="w-full px-2 py-1 rounded text-[11px] font-medium bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]" title="Applique ce Chroma Key aux images déjà présentes dans le cycle actif">
                🪄 Détourer cycle actif
              </button>
            </div>
          </div>
        </div>

        ${spriteAnimUi.sheetDataUrl ? `
          <div class="rounded border ${spriteAnimUi.chromaKey.pipetteActive ? 'border-[var(--primary)]' : 'border-[var(--border)]'} bg-[#0c111d] p-1.5 flex flex-col items-center gap-1">
            <canvas id="sae-sheet-canvas" width="280" height="220" onclick="saePickChromaFromSheetCanvas(event)" class="max-w-full h-auto block pixelated ${spriteAnimUi.chromaKey.pipetteActive ? 'cursor-crosshair' : 'cursor-pointer'}" title="Cliquez sur le fond de la spritesheet pour pipeter la couleur Chroma Key"></canvas>
            <span class="text-[10px] text-[#94a3b8]">${spriteAnimUi.chromaKey.pipetteActive ? '🧪 Mode pipette actif : cliquez sur le fond à effacer' : 'Astuce : cliquez directement sur le fond de l\'aperçu pour pipeter la couleur'}</span>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" onclick="saeSliceRowToActiveCycle()" class="flex-1 px-2.5 py-1.5 rounded font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90">
              ✂ Ligne ${spriteAnimUi.sheetRowIdx} → ${escHtml(activeDef.short || activeDef.label.split(' ')[0])}
            </button>
            <button type="button" onclick="saeAutoSlice4Directions()" class="flex-1 px-2.5 py-1.5 rounded font-semibold bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--primary)] hover:opacity-90" title="Découpe les 4 premières lignes en Bas / Gauche / Droite / Haut (4×4)">
              ✂ Auto 4 dir (4×4)
            </button>
            ${spriteAnimUi.sheetRows >= 10 ? `
              <button type="button" onclick="saeAutoSliceMaster12x10()" class="w-full px-2.5 py-1.5 rounded font-semibold bg-[#4c1d95] text-[#ede9fe] border border-[#a78bfa] hover:opacity-90" title="Découpe les 10 lignes sur 12 colonnes (120 poses) style Monkey Island 3">
                ✨ Auto-découper LucasArts 12×10 (les 10 cycles × 12 frames)
              </button>
              <button type="button" onclick="saeAutoSliceMaster8x10()" class="w-full px-2.5 py-1.5 rounded font-semibold bg-[#0f4c5c] text-[#e0f2fe] border border-[#38bdf8] hover:opacity-90" title="Découpe les 10 lignes sur 8 colonnes (80 poses) dans les 10 cycles Point & Click">
                🌊 Auto-découper Fluide 8×10 (les 10 cycles × 8 frames)
              </button>
              <button type="button" onclick="saeAutoSliceMasterSheet()" class="w-full px-2.5 py-1.5 rounded font-semibold bg-[#065f46] text-[#ecfdf5] border border-[#10b981] hover:opacity-90" title="Découpe les 10 lignes dans les 10 cycles Point & Click (Attente, 4 dir, Parole, Action, Ramasser, Observer, Réaction)">
                🏆 Auto-découper Master 4×10 (les 10 cycles complets)
              </button>
            ` : (spriteAnimUi.sheetRows >= 6 ? `
              <button type="button" onclick="saeAutoSliceFullSheet()" class="w-full px-2.5 py-1.5 rounded font-semibold bg-[#065f46] text-[#ecfdf5] border border-[#10b981] hover:opacity-90" title="Découpe automatiquement Attente + 4 directions + Parole + Action (+ Ramasser si 8 lignes)">
                ✂ Auto-découper feuille complète (${spriteAnimUi.sheetCols}×${spriteAnimUi.sheetRows})
              </button>
            ` : '')}
          </div>
        ` : ''}
      </div>
    </div>
  `;

  updateSaeSpritesheetPromptPreview();
  drawSaeSpritesheetGrid();
  drawSaePreviewFrame();
}

function saeSelectCycle(cycleId) {
  spriteAnimUi.activeCycle = cycleId;
  if (String(cycleId || '').startsWith('custom_')) {
    spriteAnimUi.promptLayout = 'active_cycle';
    const target = getSpriteAnimTargetObject();
    const sa = target ? ensureSpriteAnim(target) : null;
    const allDefs = typeof getAllSpriteCycleDefs === 'function' ? getAllSpriteCycleDefs(sa) : SPRITE_CYCLE_DEFS;
    const def = allDefs.find(d => d.id === cycleId);
    const inferred = inferExcludePropsFromLabel(def?.label || '');
    if (inferred) spriteAnimUi.promptExcludeProps = inferred;
  }
  if (typeof charGen !== 'undefined') {
    charGen.anim = cycleId;
    if (typeof renderCharGenAnimBar === 'function') renderCharGenAnimBar();
    if (typeof renderCharGenPreview === 'function') renderCharGenPreview();
  }
  renderSpriteAnimEditor();
}

function saeOpenAddCycleForm() {
  spriteAnimUi.addingCycle = true;
  renderSpriteAnimEditor();
  setTimeout(() => document.getElementById('sae-new-cycle-label')?.focus(), 20);
}

function saeCancelAddCycleForm() {
  spriteAnimUi.addingCycle = false;
  renderSpriteAnimEditor();
}

function saeCreateCustomCycle(directOpts) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const label = directOpts?.label ?? (document.getElementById('sae-new-cycle-label')?.value || '').trim();
  if (!label) {
    showToast('Saisissez un nom pour le cycle (ex : Grimper, Danser, Crocheter).');
    document.getElementById('sae-new-cycle-label')?.focus();
    return null;
  }
  const icon = directOpts?.icon ?? (document.getElementById('sae-new-cycle-icon')?.value || '⚡');
  const fps = directOpts?.fps ?? (parseInt(document.getElementById('sae-new-cycle-fps')?.value, 10) || 8);
  const loop = directOpts?.loop ?? Boolean(document.getElementById('sae-new-cycle-loop')?.checked);

  const def = addCustomSpriteCycle(sa, { label, icon, fps, loop });
  if (!def) return null;
  spriteAnimUi.addingCycle = false;
  spriteAnimUi.activeCycle = def.id;
  spriteAnimUi.promptLayout = 'active_cycle';
  const inferred = inferExcludePropsFromLabel(def.label);
  if (inferred) spriteAnimUi.promptExcludeProps = inferred;
  if (typeof charGen !== 'undefined') charGen.anim = def.id;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(`${def.icon} Cycle personnalisé « ${def.label} » créé !`);
  return def;
}

function saeDeleteActiveCustomCycle() {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const curId = spriteAnimUi.activeCycle;
  if (!deleteCustomSpriteCycle(sa, curId)) return;
  spriteAnimUi.activeCycle = 'idle';
  if (typeof charGen !== 'undefined') charGen.anim = 'idle';
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast('Cycle personnalisé supprimé.');
}

function saeTogglePlay() {
  spriteAnimUi.playing = !spriteAnimUi.playing;
  renderSpriteAnimEditor();
}

function saeSetEnabled(val) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  sa.enabled = Boolean(val);
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(sa.enabled ? '🎞 Cycles de sprites personnalisés activés' : '🎨 Repli sur les 5 moteurs graphiques activé');
}

function saeUpdateRootProp(prop, val) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  sa[prop] = val;
  const scLbl = document.getElementById('sae-scale-val');
  if (prop === 'scale' && scLbl) scLbl.textContent = `${Number(val).toFixed(2)}×`;
  persistSpriteAnimChanges();
  if (prop !== 'scale') renderSpriteAnimEditor();
}

function saeUpdateCycleProp(prop, val) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const cyc = sa.cycles[spriteAnimUi.activeCycle];
  if (!cyc) return;
  cyc[prop] = val;
  const fpsLbl = document.getElementById('sae-fps-val');
  if (prop === 'fps' && fpsLbl) fpsLbl.textContent = `${val} FPS`;
  persistSpriteAnimChanges();
  if (prop !== 'fps') renderSpriteAnimEditor();
}

function saeMoveFrame(idx, delta) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const frames = sa.cycles[spriteAnimUi.activeCycle]?.frames;
  if (!frames) return;
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= frames.length) return;
  const tmp = frames[idx];
  frames[idx] = frames[targetIdx];
  frames[targetIdx] = tmp;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
}

function saeDuplicateFrame(idx) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const frames = sa.cycles[spriteAnimUi.activeCycle]?.frames;
  if (!frames || !frames[idx]) return;
  frames.splice(idx + 1, 0, frames[idx]);
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
}

function saeDeleteFrame(idx) {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const frames = sa.cycles[spriteAnimUi.activeCycle]?.frames;
  if (!frames) return;
  frames.splice(idx, 1);
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
}

function saeClearCycle() {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const cyc = sa.cycles[spriteAnimUi.activeCycle];
  if (!cyc) return;
  cyc.frames = [];
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
}

function saeImportSequentialImages(evt) {
  const files = Array.from(evt?.target?.files || []);
  if (!files.length) return;
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const cyc = sa.cycles[spriteAnimUi.activeCycle];
  if (!cyc) return;

  Promise.all(files.map(file => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  }))).then(urls => {
    const valid = urls.filter(Boolean);
    if (valid.length) {
      cyc.frames.push(...valid);
      sa.enabled = true;
      persistSpriteAnimChanges();
      renderSpriteAnimEditor();
      showToast(`🎞 ${valid.length} image(s) ajoutée(s) au cycle ${spriteAnimUi.activeCycle}`);
    }
  });
  evt.target.value = '';
}

function saeLoadSpritesheet(evt) {
  const file = evt?.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    spriteAnimUi.sheetDataUrl = reader.result;
    const img = new Image();
    img.onload = () => {
      spriteAnimUi.sheetImg = img;
      renderSpriteAnimEditor();
      showToast(`🧩 Feuille de sprites chargée (${img.naturalWidth}×${img.naturalHeight} px)`);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function saeSetSheetGrid(field, val) {
  const n = parseInt(val, 10);
  if (field === 'sheetRowIdx') {
    spriteAnimUi.sheetRowIdx = Math.max(0, Math.min(spriteAnimUi.sheetRows - 1, Number.isNaN(n) ? 0 : n));
  } else {
    spriteAnimUi[field] = Math.max(1, Math.min(24, Number.isNaN(n) ? 4 : n));
    if (spriteAnimUi.sheetRowIdx >= spriteAnimUi.sheetRows) {
      spriteAnimUi.sheetRowIdx = Math.max(0, spriteAnimUi.sheetRows - 1);
    }
  }
  renderSpriteAnimEditor();
}

function saeSetChromaProp(prop, val) {
  spriteAnimUi.chromaKey[prop] = val;
  if (prop === 'color') {
    spriteAnimUi.chromaKey.enabled = true;
    const chk = document.getElementById('sae-chroma-enabled');
    if (chk) chk.checked = true;
    const hexLbl = document.getElementById('sae-chroma-hex');
    if (hexLbl) hexLbl.textContent = String(val).toUpperCase();
  } else if (prop === 'tolerance') {
    const tLbl = document.getElementById('sae-chroma-tol-val');
    if (tLbl) tLbl.textContent = String(val);
  }
  drawSaeSpritesheetGrid();
}

function saeTogglePipette() {
  spriteAnimUi.chromaKey.pipetteActive = !spriteAnimUi.chromaKey.pipetteActive;
  renderSpriteAnimEditor();
  if (spriteAnimUi.chromaKey.pipetteActive) {
    showToast('🧪 Pipette active : cliquez sur la couleur du fond dans la spritesheet.');
  }
}

function saeAutoPickChromaCorner() {
  const img = spriteAnimUi.sheetImg;
  if (!img || !img.complete || !img.naturalWidth) {
    // Fallback: sample corner of first frame of active cycle if no spritesheet loaded
    const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
    const firstUrl = sa.cycles[spriteAnimUi.activeCycle]?.frames?.[0];
    if (!firstUrl) {
      showToast('Chargez d\'abord une spritesheet ou une image dans le cycle actif.');
      return;
    }
    const tmp = new Image();
    tmp.onload = () => {
      const hex = sampleImagePixelHex(tmp, 0, 0);
      spriteAnimUi.chromaKey.color = hex;
      spriteAnimUi.chromaKey.enabled = true;
      spriteAnimUi.chromaKey.pipetteActive = false;
      renderSpriteAnimEditor();
      showToast(`🎯 Couleur coin haut-gauche détectée : ${hex.toUpperCase()}`);
    };
    tmp.src = firstUrl;
    return;
  }
  const hex = sampleImagePixelHex(img, 0, 0);
  spriteAnimUi.chromaKey.color = hex;
  spriteAnimUi.chromaKey.enabled = true;
  spriteAnimUi.chromaKey.pipetteActive = false;
  renderSpriteAnimEditor();
  showToast(`🎯 Couleur coin haut-gauche détectée : ${hex.toUpperCase()}`);
}

function saePickChromaFromSheetCanvas(evt) {
  const cv = document.getElementById('sae-sheet-canvas');
  const img = spriteAnimUi.sheetImg;
  if (!cv || !img || !img.complete || !img.naturalWidth) return;
  const rect = cv.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const rx = (evt.clientX - rect.left) / rect.width;
  const ry = (evt.clientY - rect.top) / rect.height;
  const px = Math.floor(rx * img.naturalWidth);
  const py = Math.floor(ry * img.naturalHeight);
  const hex = sampleImagePixelHex(img, px, py);
  spriteAnimUi.chromaKey.color = hex;
  spriteAnimUi.chromaKey.enabled = true;
  spriteAnimUi.chromaKey.pipetteActive = false;
  renderSpriteAnimEditor();
  showToast(`🧪 Couleur pipetée : ${hex.toUpperCase()} — Chroma Key activé !`);
}

function saeApplyChromaKeyToActiveCycle() {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const cyc = sa.cycles[spriteAnimUi.activeCycle];
  if (!cyc || !cyc.frames.length) {
    showToast('Aucune image dans le cycle actif à détourer.');
    return;
  }
  const opts = Object.assign({}, spriteAnimUi.chromaKey, { enabled: true });
  Promise.all(cyc.frames.map(url => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 64;
      c.height = img.naturalHeight || 64;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      applyChromaKeyToCanvas(ctx, c.width, c.height, opts);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve(url);
    img.src = url;
  }))).then(cleaned => {
    cyc.frames = cleaned;
    spriteAnimUi.chromaKey.enabled = true;
    persistSpriteAnimChanges();
    renderSpriteAnimEditor();
    showToast(`🪄 Chroma Key (${opts.color.toUpperCase()}) appliqué aux ${cleaned.length} frames du cycle !`);
  });
}

function getSaeSheetRowLabels(rows) {
  if (rows >= 10) return ['0:Attente', '1:Bas', '2:Gauche', '3:Droite', '4:Haut', '5:Parole', '6:Action', '7:Ramasser', '8:Observer', '9:Réaction'];
  if (rows >= 8) return ['0:Attente', '1:Bas', '2:Gauche', '3:Droite', '4:Haut', '5:Parole', '6:Action', '7:Ramasser'];
  if (rows >= 6) return ['0:Attente', '1:Bas', '2:Gauche', '3:Droite', '4:Haut', '5:Parole+Act'];
  if (rows === 4) return ['0:Bas', '1:Gauche', '2:Droite', '3:Haut'];
  return [];
}

function drawSaeSpritesheetGrid() {
  const cv = document.getElementById('sae-sheet-canvas');
  const img = spriteAnimUi.sheetImg;
  if (!cv || !img || !img.complete || !img.naturalWidth) return;
  const maxW = 320;
  const maxH = 260;
  const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
  const w = Math.max(80, Math.round(img.naturalWidth * ratio));
  const h = Math.max(60, Math.round(img.naturalHeight * ratio));
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Checkerboard backdrop so transparent / chroma-keyed pixels are immediately visible
  const sq = 8;
  for (let y = 0; y < h; y += sq) {
    for (let x = 0; x < w; x += sq) {
      ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#1e293b' : '#0f172a';
      ctx.fillRect(x, y, sq, sq);
    }
  }

  // Draw spritesheet onto offscreen buffer first so Chroma Key preview doesn't alter checkerboard
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  octx.imageSmoothingEnabled = false;
  octx.drawImage(img, 0, 0, w, h);
  if (spriteAnimUi.chromaKey?.enabled && typeof applyChromaKeyToCanvas === 'function') {
    applyChromaKeyToCanvas(octx, w, h, spriteAnimUi.chromaKey);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, 0, 0);

  const cols = spriteAnimUi.sheetCols;
  const rows = spriteAnimUi.sheetRows;
  const cw = w / cols;
  const ch = h / rows;

  // Highlight selected row
  ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.fillRect(0, spriteAnimUi.sheetRowIdx * ch, w, ch);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, spriteAnimUi.sheetRowIdx * ch + 1, w - 2, ch - 2);

  // Grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 1;
  for (let c = 1; c < cols; c++) {
    ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h); ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * ch); ctx.lineTo(w, r * ch); ctx.stroke();
  }

  // Subtle row mapping tags on the left edge
  const rowLabels = getSaeSheetRowLabels(rows);
  if (rowLabels.length && ch >= 12) {
    ctx.font = 'bold 8px monospace';
    rowLabels.forEach((lbl, rIdx) => {
      if (rIdx >= rows) return;
      const tw = ctx.measureText(lbl).width + 6;
      ctx.fillStyle = rIdx === spriteAnimUi.sheetRowIdx ? 'rgba(217, 119, 6, 0.92)' : 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(2, rIdx * ch + 2, tw, 11);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(lbl, 5, rIdx * ch + 10);
    });
  }
}

function saeSliceRowToActiveCycle() {
  if (!spriteAnimUi.sheetImg) return;
  const frames = sliceSpritesheetToFrames(
    spriteAnimUi.sheetImg,
    spriteAnimUi.sheetCols,
    spriteAnimUi.sheetRows,
    spriteAnimUi.sheetRowIdx,
    spriteAnimUi.sheetCols,
    spriteAnimUi.chromaKey
  );
  if (!frames.length) {
    showToast('Impossible de découper cette spritesheet.');
    return;
  }
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  sa.cycles[spriteAnimUi.activeCycle].frames = frames;
  sa.enabled = true;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(`✂ ${frames.length} frames découpées${spriteAnimUi.chromaKey.enabled ? ' (avec Chroma Key)' : ''} dans « ${spriteAnimUi.activeCycle} » !`);
}

function saeAutoSlice4Directions() {
  if (!spriteAnimUi.sheetImg) return;
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const rowOrder = ['walk_down', 'walk_left', 'walk_right', 'walk_up'];
  let total = 0;
  rowOrder.forEach((cycId, rIdx) => {
    if (rIdx >= spriteAnimUi.sheetRows) return;
    const frames = sliceSpritesheetToFrames(spriteAnimUi.sheetImg, spriteAnimUi.sheetCols, spriteAnimUi.sheetRows, rIdx, spriteAnimUi.sheetCols, spriteAnimUi.chromaKey);
    if (frames.length) {
      sa.cycles[cycId].frames = frames;
      total += frames.length;
    }
  });
  if (sa.cycles.walk_down.frames.length && !sa.cycles.idle.frames.length) {
    sa.cycles.idle.frames = [sa.cycles.walk_down.frames[0]];
  }
  sa.enabled = true;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(`✂ ${total} frames découpées automatiquement sur 4 directions${spriteAnimUi.chromaKey.enabled ? ' (Chroma Key actif)' : ''} !`);
}

function saeAutoSliceFullSheet() {
  if (!spriteAnimUi.sheetImg) return;
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  let total = 0;
  if (spriteAnimUi.sheetRows >= 8) {
    const rows8 = ['idle', 'walk_down', 'walk_left', 'walk_right', 'walk_up', 'talk', 'action', 'pickup_low'];
    rows8.forEach((cycId, rIdx) => {
      if (rIdx >= spriteAnimUi.sheetRows) return;
      const frames = sliceSpritesheetToFrames(spriteAnimUi.sheetImg, spriteAnimUi.sheetCols, spriteAnimUi.sheetRows, rIdx, spriteAnimUi.sheetCols, spriteAnimUi.chromaKey);
      if (frames.length) {
        sa.cycles[cycId].frames = frames;
        total += frames.length;
      }
    });
  } else {
    const rowsMap = ['idle', 'walk_down', 'walk_left', 'walk_right', 'walk_up'];
    rowsMap.forEach((cycId, rIdx) => {
      if (rIdx >= spriteAnimUi.sheetRows) return;
      const frames = sliceSpritesheetToFrames(spriteAnimUi.sheetImg, spriteAnimUi.sheetCols, spriteAnimUi.sheetRows, rIdx, spriteAnimUi.sheetCols, spriteAnimUi.chromaKey);
      if (frames.length) {
        sa.cycles[cycId].frames = frames;
        total += frames.length;
      }
    });
    if (spriteAnimUi.sheetRows >= 6) {
      const row6 = sliceSpritesheetToFrames(spriteAnimUi.sheetImg, spriteAnimUi.sheetCols, spriteAnimUi.sheetRows, 5, spriteAnimUi.sheetCols, spriteAnimUi.chromaKey);
      if (row6.length >= 2) {
        const half = Math.ceil(row6.length / 2);
        sa.cycles.talk.frames = row6.slice(0, half);
        sa.cycles.action.frames = row6.slice(half);
        total += row6.length;
      }
    }
  }
  sa.enabled = true;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(`✂ ${total} frames découpées (feuille complète ${spriteAnimUi.sheetCols}×${spriteAnimUi.sheetRows}${spriteAnimUi.chromaKey.enabled ? ' + Chroma Key' : ''}) !`);
}

function saeAutoSliceMaster12x10() {
  spriteAnimUi.sheetCols = 12;
  spriteAnimUi.sheetRows = 10;
  return saeAutoSliceMasterSheet();
}

function saeAutoSliceMaster8x10() {
  spriteAnimUi.sheetCols = 8;
  spriteAnimUi.sheetRows = 10;
  return saeAutoSliceMasterSheet();
}

function saeAutoSliceMasterSheet() {
  if (!spriteAnimUi.sheetImg) return;
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const rows10 = ['idle', 'walk_down', 'walk_left', 'walk_right', 'walk_up', 'talk', 'action', 'pickup_low', 'look', 'react'];
  let total = 0;
  rows10.forEach((cycId, rIdx) => {
    if (rIdx >= spriteAnimUi.sheetRows) return;
    const frames = sliceSpritesheetToFrames(spriteAnimUi.sheetImg, spriteAnimUi.sheetCols, spriteAnimUi.sheetRows, rIdx, spriteAnimUi.sheetCols, spriteAnimUi.chromaKey);
    if (frames.length) {
      sa.cycles[cycId].frames = frames;
      total += frames.length;
    }
  });
  sa.enabled = true;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(`🏆 ${total} frames découpées dans les 10 cycles Point & Click${spriteAnimUi.chromaKey.enabled ? ' (Chroma Key actif)' : ''} !`);
}

/**
 * Generates 4 authentic animated PNG frames from the currently active graphic engine
 * into the selected cycle so the author can preview, edit, or export a custom cycle immediately.
 */
function saeCaptureFromActiveEngine() {
  const sa = ensureSpriteAnim(getSpriteAnimTargetObject());
  const cycId = spriteAnimUi.activeCycle || 'walk_right';
  const cfg = charGen?.config || resolveHeroCharCfg(project.hero);
  const style = getArtStyle();
  const frames = [];

  for (let i = 0; i < 4; i++) {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 84;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 64, 84);
    ctx.imageSmoothingEnabled = style !== 'retro_pixel' && style !== 'thimbleweed_neo';

    const facing = cycId === 'walk_left' ? -1 : 1;
    const yaw = cycId === 'walk_up' ? Math.PI : (cycId === 'walk_down' ? 0 : (facing >= 0 ? 0.52 : -0.52));
    const walkFrame = cycId.startsWith('walk_') ? i : (cycId === 'action' ? (i % 2) : 0);
    const talking = cycId === 'talk' && (i % 2 === 1);
    const tMs = i * 220;

    if (style === 'mi3_hd') {
      drawMi3HdCharacter(ctx, 32, 76, 1.85, facing, walkFrame, talking, cfg, tMs);
    } else if (style === 'thimbleweed_neo') {
      drawThimbleweedCharacter(ctx, 32, 76, 1.85, facing, walkFrame, talking, cfg, tMs, 'dock');
    } else if (style === 'grim_25d' || style === 'webgl_pbr') {
      drawGrim3dCharacter(ctx, 32, 76, 1.85, yaw, walkFrame, talking, cfg, tMs, 'dock');
    } else {
      drawCustomCharacterSprite(ctx, 32, 76, 1.85, facing, walkFrame, talking, cfg, tMs);
    }
    frames.push(cv.toDataURL('image/png'));
  }

  sa.cycles[cycId].frames = frames;
  sa.enabled = true;
  persistSpriteAnimChanges();
  renderSpriteAnimEditor();
  showToast(`✨ 4 frames capturées dans le cycle « ${cycId} » !`);
}

function drawSaePreviewFrame() {
  const cv = document.getElementById('sae-preview-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle checkerboard
  const sz = 10;
  for (let y = 0; y < h; y += sz) {
    for (let x = 0; x < w; x += sz) {
      ctx.fillStyle = ((x / sz + y / sz) % 2 === 0) ? '#111827' : '#182235';
      ctx.fillRect(x, y, sz, sz);
    }
  }
  // Baseline
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.beginPath(); ctx.moveTo(16, 102); ctx.lineTo(w - 16, 102); ctx.stroke();

  const target = getSpriteAnimTargetObject();
  const sa = ensureSpriteAnim(target);
  const cycId = spriteAnimUi.activeCycle || 'idle';
  const t = spriteAnimUi.playing ? Date.now() : 0;

  if (sa.enabled && countTotalSpriteFrames(sa) > 0) {
    const dir = cycId.startsWith('walk_') ? cycId.replace('walk_', '') : 'right';
    const stateName = cycId.startsWith('walk_') ? 'walk' : cycId;
    const facing = dir === 'left' ? -1 : 1;
    const res = resolveSpriteAnimFrame(sa, stateName, dir, facing, t);
    drawAnimatedSpriteCycle(ctx, w / 2, 102, 2.2, sa, stateName, dir, facing, t);
    if (res) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(4, 4, w - 8, 15);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(`${res.cycleKey} · frame ${res.frameIdx + 1}${res.flipX ? ' (miroir)' : ''}`, 8, 14);
    }
  } else {
    // Fallback preview showing the active procedural engine
    const cfg = charGen?.config || resolveHeroCharCfg(project.hero);
    const wf = cycId.startsWith('walk_') ? Math.floor(t / 150) % 4 : 0;
    const talking = cycId === 'talk';
    const facing = cycId === 'walk_left' ? -1 : 1;
    drawCustomCharacterSprite(ctx, w / 2, 102, 2.2, facing, wf, talking, cfg, t);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(4, 4, w - 8, 15);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    ctx.fillText('Repli moteur intégré (aucun cycle actif)', 8, 14);
  }
}

function startSpriteAnimPreviewLoop() {
  stopSpriteAnimPreviewLoop();
  const tick = () => {
    if (spriteAnimUi.subTab !== 'sprites' || editorTab !== 'characters' || appMode !== 'editor') {
      spriteAnimUi.previewRaf = null;
      return;
    }
    drawSaePreviewFrame();
    spriteAnimUi.previewRaf = requestAnimationFrame(tick);
  };
  spriteAnimUi.previewRaf = requestAnimationFrame(tick);
}

function stopSpriteAnimPreviewLoop() {
  if (spriteAnimUi.previewRaf) {
    cancelAnimationFrame(spriteAnimUi.previewRaf);
    spriteAnimUi.previewRaf = null;
  }
}
