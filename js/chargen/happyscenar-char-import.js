/**
 * HappyMonkey — Import de personnages depuis HappyScenar.
 * Fichier : js/chargen/happyscenar-char-import.js
 */

// --- HAPPYSCENAR INDIVIDUAL CHARACTER IMPORTER (spStudioConfig -> 3D GRIM / MI3 HD) ---
let hsCharPickerState = { chars: [], genre: 'fantasy', linesById: {} };

function openHsCharImportModal() {
  const m = document.getElementById('hs-char-import-modal');
  if (!m) return;
  const scSel = document.getElementById('hs-char-target-scene');
  if (scSel) {
    scSel.innerHTML = project.scenes.map(s => `<option value="${s.id}">${escHtml(s.name)}</option>`).join('');
    scSel.value = activeSceneId || project.scenes[0]?.id || '';
  }
  m.classList.remove('hidden');
  if (hsCharPickerState.chars.length > 0) renderHsCharPickerGrid();
}

function closeHsCharImportModal() {
  document.getElementById('hs-char-import-modal')?.classList.add('hidden');
}

function handleHsCharImportFile(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      loadHsCharPickerPayload(parsed);
    } catch (err) {
      showToast('Erreur : fichier JSON HappyScenar invalide.');
    }
  };
  reader.readAsText(file, 'UTF-8');
  evt.target.value = '';
}

function parseHsCharPasteInput() {
  const ta = document.getElementById('hs-char-paste-input');
  const raw = (ta?.value || '').trim();
  if (!raw) { showToast('Collez d\'abord un JSON HappyScenar.'); return; }
  try {
    const parsed = JSON.parse(raw);
    loadHsCharPickerPayload(parsed);
  } catch (err) {
    showToast('Erreur : JSON invalide (vérifiez la copie).');
  }
}

function loadHsCharPickerPayload(parsed) {
  let list = [];
  let genre = 'fantasy';
  let linesById = {};
  if (Array.isArray(parsed)) {
    list = parsed.filter(c => c && typeof c === 'object' && c.name);
  } else if (parsed && Array.isArray(parsed.characters)) {
    list = parsed.characters;
    genre = parsed.genre || 'fantasy';
    if (parsed.scenes) {
      try { linesById = extractScreenplayLinesByChar(parsed.scenes, list).byCharId || {}; } catch (e) {}
    }
  } else if (parsed && typeof parsed === 'object' && parsed.name) {
    list = [parsed];
  }
  if (!list.length) {
    showToast('Aucun personnage HappyScenar trouvé dans ce JSON.');
    return;
  }
  hsCharPickerState = { chars: list, genre, linesById };
  renderHsCharPickerGrid();
  showToast(`${list.length} personnage(s) HappyScenar prêt(s) à importer !`);
}

function buildHappyMonkeyCharFromHs(ch, idx) {
  const colors = ['#ffcf6b', '#8ef5c8', '#7dd3fc', '#f0a6ff', '#fca5a5', '#fde047'];
  const cfg = generateCharConfigFromHappyChar(ch, hsCharPickerState.genre, idx);
  const lines = hsCharPickerState.linesById[ch.id] || [];
  const greeting = lines[0]
    ? lines[0].slice(0, 150)
    : (ch.want ? ch.want.slice(0, 145) : `Bonjour, je suis ${ch.name}.`);
  const lookText = `${ch.name}${ch.archetype ? ' (' + ch.archetype + ')' : ''}. ${(ch.appearance || ch.psychProfile || '').slice(0, 130)}`;
  const validImg = (typeof isValidMediaRef === 'function')
    ? (isValidMediaRef(ch.image) ? ch.image : '')
    : ((typeof ch.image === 'string' && (ch.image.startsWith('data:') || ch.image.startsWith('http'))) ? ch.image : '');
  const voiceFields = (typeof extractHappyVoiceFields === 'function') ? extractHappyVoiceFields(ch) : {};
  return {
    name: ch.name || `Personnage ${idx + 1}`,
    archetype: ch.archetype || ch.role || 'Allié',
    goal: (ch.want || ch.goal || ch.arcStart || '').slice(0, 165),
    secret: (ch.secret || ch.fear || ch.wound || '').slice(0, 165),
    speechColor: colors[idx % colors.length],
    lookText,
    greeting,
    extraLine: lines[1] ? lines[1].slice(0, 160) : '',
    imagePrompt: ch.imagePrompt || '',
    videoPrompt: ch.videoPrompt || '',
    videoUrl: ch.videoUrl || '',
    portraitUrl: validImg,
    voiceFields,
    config: cfg,
    hasSpStudio: !!(ch.spStudioConfig && typeof ch.spStudioConfig === 'object')
  };
}

function renderHsCharPickerGrid() {
  const grid = document.getElementById('hs-char-picker-grid');
  const bar = document.getElementById('hs-char-picker-bar');
  const cnt = document.getElementById('hs-char-picker-count');
  if (!grid) return;
  const list = hsCharPickerState.chars;
  if (bar) bar.classList.toggle('hidden', list.length === 0);
  if (cnt) cnt.textContent = `${list.length} personnage(s) HappyScenar détecté(s)`;

  const previewStyle = getArtStyle();
  grid.innerHTML = list.map((ch, idx) => {
    const built = buildHappyMonkeyCharFromHs(ch, idx);
    const thumb = renderCharacterToDataUrl(built.config, previewStyle);
    return `
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5 flex gap-2.5 items-start">
        <img src="${thumb}" alt="" class="w-12 h-16 shrink-0 rounded bg-black/35 border border-[var(--border)] object-contain" />
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center justify-between gap-1">
            <strong class="text-xs truncate">${escHtml(built.name)}</strong>
            ${built.hasSpStudio ? '<span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--primary)] border border-[var(--border)] font-mono">spStudio ✓</span>' : ''}
          </div>
          <div class="text-[11px] text-[var(--muted-foreground)] truncate">${escHtml(built.archetype)} · ${escHtml(built.config.outfitStyle)}${built.imagePrompt ? ' · ✨ Prompt' : ''}</div>
          ${built.goal ? `<p class="text-[11px] text-[var(--muted-foreground)] line-clamp-2">${escHtml(built.goal)}</p>` : ''}
          <div class="flex flex-wrap gap-1 pt-1">
            <button type="button" onclick="importHsCharToEditor(${idx})" class="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)]">✏️ Éditer</button>
            <button type="button" onclick="importHsCharAsHero(${idx})" class="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--secondary)] border border-[var(--primary)] hover:opacity-90">🦸 Héros</button>
            <button type="button" onclick="importHsCharAsNpc(${idx})" class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90">🧑 + PNJ</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function importHsCharToEditor(idx) {
  const ch = hsCharPickerState.chars[idx];
  if (!ch) return;
  const built = buildHappyMonkeyCharFromHs(ch, idx);
  charGen.mode = 'new';
  charGen.targetHotspotId = null;
  charGen.targetSceneId = document.getElementById('hs-char-target-scene')?.value || activeSceneId || project.scenes[0]?.id;
  charGen.meta = {
    name: built.name,
    archetype: built.archetype,
    goal: built.goal,
    speechColor: built.speechColor,
    lookText: built.lookText,
    greeting: built.greeting,
    imagePrompt: built.imagePrompt,
    videoPrompt: built.videoPrompt
  };
  charGen.config = JSON.parse(JSON.stringify(built.config));
  closeHsCharImportModal();
  setEditorTab('characters');
  showToast(`« ${built.name} » chargé dans le Générateur 3D/HD !`);
}

function importHsCharAsHero(idx) {
  const ch = hsCharPickerState.chars[idx];
  if (!ch) return;
  const built = buildHappyMonkeyCharFromHs(ch, idx);
  project.hero = {
    ...project.hero,
    name: built.name,
    speechColor: '#ffffff',
    hairColor: built.config.hairColor,
    coatColor: built.config.primaryColor,
    pantsColor: built.config.pantsColor,
    imagePrompt: built.imagePrompt || project.hero?.imagePrompt || '',
    videoPrompt: built.videoPrompt || project.hero?.videoPrompt || '',
    videoUrl: built.videoUrl || project.hero?.videoUrl || '',
    portraitUrl: built.portraitUrl || project.hero?.portraitUrl || '',
    ...(built.voiceFields || {}),
    happyCharId: ch.id || project.hero?.happyCharId || null,
    charConfig: JSON.parse(JSON.stringify(built.config))
  };
  saveProject();
  renderCharGenCastList();
  if (editorTab === 'scenes') renderEditorCanvas();
  showToast(`🦸 « ${built.name} » importé depuis HappyScenar comme Héros jouable !`);
}

function importHsCharAsNpc(idx, silent) {
  const ch = hsCharPickerState.chars[idx];
  if (!ch) return;
  const targetScId = document.getElementById('hs-char-target-scene')?.value || activeSceneId || project.scenes[0]?.id;
  const targetSc = project.scenes.find(s => s.id === targetScId);
  if (!targetSc) return;

  const built = buildHappyMonkeyCharFromHs(ch, idx);
  const dlgId = uid('dlg_hs');
  const choices = [];
  if (built.goal) {
    choices.push({ id: uid('c'), text: "Qu'attendez-vous de cette situation ?", npcReply: built.goal, nextNodeId: 'n_root', condFlag: '', condItem: '', setFlag: '', giveItem: '' });
  }
  if (built.extraLine) {
    choices.push({ id: uid('c'), text: 'Que pouvez-vous me dire de plus ?', npcReply: built.extraLine, nextNodeId: 'n_root', condFlag: '', condItem: '', setFlag: '', giveItem: '' });
  }
  if (built.secret) {
    choices.push({ id: uid('c'), text: 'Vous semblez cacher un secret...', npcReply: built.secret, nextNodeId: 'n_root', condFlag: '', condItem: '', setFlag: '', giveItem: '' });
  }
  choices.push({ id: uid('c'), text: `À plus tard, ${built.name.split(' ')[0]}.`, npcReply: 'À bientôt.', nextNodeId: 'END', condFlag: '', condItem: '', setFlag: '', giveItem: '' });

  project.dialogues.push({
    id: dlgId,
    name: built.name,
    speakerName: built.name,
    speakerColor: built.speechColor,
    portraitUrl: built.portraitUrl || '',
    videoUrl: built.videoUrl || '',
    imagePrompt: built.imagePrompt || '',
    videoPrompt: built.videoPrompt || '',
    ...(built.voiceFields || {}),
    startNodeId: 'n_root',
    nodes: [{ id: 'n_root', npcText: built.greeting, choices }]
  });

  const npcCount = (targetSc.hotspots || []).filter(h => h.type === 'npc').length;
  const nx = 78 + ((npcCount * 54) % 184);
  const ny = 80 + ((npcCount % 2) * 8);
  targetSc.hotspots.push({
    id: uid('hs_npc'),
    name: built.name,
    type: 'npc',
    npcPreset: 'captain',
    charConfig: JSON.parse(JSON.stringify(built.config)),
    facing: nx > 160 ? -1 : 1,
    speechColor: built.speechColor,
    spriteDataUrl: '',
    happyPortraitUrl: built.portraitUrl || '',
    videoUrl: built.videoUrl || '',
    imagePrompt: built.imagePrompt || '',
    videoPrompt: built.videoPrompt || '',
    ...(built.voiceFields || {}),
    dialogueId: dlgId,
    happyCharId: ch.id || null,
    happyArchetype: built.archetype,
    happyGoal: built.goal,
    x: nx, y: ny, w: 22, h: 38,
    walkTo: { x: Math.max(24, nx - 22), y: Math.min(138, ny + 36) },
    visible: true,
    interactions: [
      { id: uid('r'), verb: 'talk', itemId: '', condFlag: '', actions: [{ type: 'dialogue', target: dlgId }] },
      { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: built.lookText }] }
    ]
  });

  if (!silent) {
    saveProject();
    renderCharGenCastList();
    if (editorTab === 'scenes') refreshSceneEditor();
    showToast(`🧑 « ${built.name} » ajouté dans « ${targetSc.name} » !`);
  }
}

function importAllHsPickedChars() {
  if (!hsCharPickerState.chars.length) return;
  hsCharPickerState.chars.forEach((_, i) => importHsCharAsNpc(i, true));
  saveProject();
  renderCharGenCastList();
  if (editorTab === 'scenes') refreshSceneEditor();
  closeHsCharImportModal();
  showToast(`⚡ ${hsCharPickerState.chars.length} personnages HappyScenar importés dans la scène !`);
}
