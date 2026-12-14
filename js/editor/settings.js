/**
 * HappyMonkey — Onglet Réglages : méta, verbes, drapeaux, nouveau projet.
 * Fichier : js/editor/settings.js
 */

function renderSettingsTab() {
  document.getElementById('set-title').value = project.meta.title || '';
  document.getElementById('set-intro').value = project.meta.introLine || '';
  const tsChk = document.getElementById('set-title-screen-enabled');
  if (tsChk) tsChk.checked = !!project.meta.titleScreenEnabled;
  const subInp = document.getElementById('set-subtitle');
  if (subInp) subInp.value = project.meta.subtitle || '';
  const credInp = document.getElementById('set-credits');
  if (credInp) credInp.value = project.meta.credits || '';
  const uiSel = document.getElementById('set-ui-style');
  if (uiSel) uiSel.value = project.meta.uiStyle || 'mi3';
  const sfSel = document.getElementById('set-speech-font');
  if (sfSel) sfSel.value = project.meta.speechFont || 'auto';
  const spSel = document.getElementById('set-speech-position');
  if (spSel) spSel.value = project.meta.speechPosition || 'above';
  const wsInp = document.getElementById('set-walk-speed');
  const wsVal = document.getElementById('set-walk-speed-val');
  const wsNum = Number(project.meta.walkSpeed) || 0.85;
  if (wsInp) wsInp.value = wsNum;
  if (wsVal) wsVal.textContent = wsNum.toFixed(2);
  syncArtStyleSelectors();
  document.getElementById('set-hero-name').value = project.hero.name || '';
  document.getElementById('set-hero-speech').value = project.hero.speechColor || '#ffffff';
  document.getElementById('set-hero-hair').value = project.hero.hairColor || '#f2c94c';
  document.getElementById('set-hero-coat').value = project.hero.coatColor || '#2b5ea8';
  document.getElementById('set-hero-pants').value = project.hero.pantsColor || '#262038';
  if (typeof renderSecondaryHeroesList === 'function') renderSecondaryHeroesList();

  document.getElementById('verbs-editor-list').innerHTML = project.verbs.map((v, idx) => `
    <div class="grid grid-cols-12 gap-1.5 text-xs items-center">
      <span class="col-span-1 text-center select-none" title="Icône Pièce MI3">${getCoinIconForVerb(v.id)}</span>
      <input type="text" value="${escHtml(v.label)}" oninput="updateVerb(${idx},'label',this.value)" class="col-span-4 px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-semibold" />
      <input type="text" value="${escHtml(v.defaultReply)}" oninput="updateVerb(${idx},'defaultReply',this.value)" class="col-span-7 px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)]" />
    </div>
  `).join('');

  document.getElementById('flags-editor-list').innerHTML = Object.entries(project.flags).map(([k, val]) => `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded px-2.5 py-1.5 flex items-center justify-between text-xs gap-2">
      <span class="font-mono truncate">${escHtml(k)}</span>
      <div class="flex items-center gap-2 shrink-0">
        <label class="flex items-center gap-1 cursor-pointer">
          <input type="checkbox" ${val ? 'checked' : ''} onchange="toggleFlagDefault('${escHtml(k)}', this.checked)" class="accent-[var(--primary)]" />
          <span class="text-[var(--muted-foreground)]">${val ? 'VRAI' : 'FAUX'}</span>
        </label>
        <button type="button" onclick="deleteGlobalFlag('${escHtml(k)}')" class="text-[var(--error)]">✕</button>
      </div>
    </div>
  `).join('');
}

function updateGameMeta(field, val) { project.meta[field] = val; saveProject(); }
function updateHeroConfig(field, val) { project.hero[field] = val; saveProject(); }
function updateVerb(idx, field, val) { project.verbs[idx][field] = val; saveProject(); }
function toggleFlagDefault(k, v) { project.flags[k] = v; saveProject(); renderSettingsTab(); }
function deleteGlobalFlag(k) { delete project.flags[k]; saveProject(); renderSettingsTab(); }
function addGlobalFlag() {
  const name = prompt('Nom de la nouvelle variable (ex: porte_ouverte) :');
  if (!name) return;
  const clean = name.trim().replace(/[^a-zA-Z0-9_]/g, '_');
  if (!clean) return;
  project.flags[clean] = false;
  saveProject();
  renderSettingsTab();
}

function openNewProjectModal() {
  const m = document.getElementById('new-project-modal');
  if (!m) return;
  const artSel = document.getElementById('np-art-style');
  if (artSel) artSel.value = getArtStyle();
  m.classList.remove('hidden');
  const titleInput = document.getElementById('np-title');
  if (titleInput) { titleInput.focus(); titleInput.select(); }
}

function closeNewProjectModal() {
  document.getElementById('new-project-modal')?.classList.add('hidden');
}

function confirmCreateBlankProject() {
  const title = (document.getElementById('np-title')?.value || 'Mon Nouveau Jeu').trim() || 'Mon Nouveau Jeu';
  const heroName = (document.getElementById('np-hero')?.value || 'Héros').trim() || 'Héros';
  const bgPreset = document.getElementById('np-backdrop')?.value || 'dock';
  const artStyle = document.getElementById('np-art-style')?.value || getArtStyle();
  const bgNames = { dock: 'Scène 1 — Le Quai', tavern: 'Scène 1 — Le Club', beach: 'Scène 1 — La Plage', cliff: 'Scène 1 — La Falaise', ship: 'Scène 1 — Le Navire' };
  const sid = uid('scene');
  project = {
    meta: { title, introLine: '', startSceneId: sid, uiStyle: 'mi3', artStyle },
    hero: { name: heroName, speechColor: '#ffffff', hairColor: '#f2c94c', coatColor: '#2b5ea8', pantsColor: '#262038' },
    verbs: createDemoProject().verbs,
    flags: {},
    items: [],
    combinations: [],
    dialogues: [],
    scenes: [{
      id: sid, name: bgNames[bgPreset] || 'Scène 1', bgPreset, bgDataUrl: '',
      spawn: { x: 160, y: 124 }, walkScale: { min: 0.7, max: 1.15 },
      walkbox: [{ x: 18, y: 104 }, { x: 302, y: 104 }, { x: 308, y: 144 }, { x: 12, y: 144 }],
      hotspots: []
    }]
  };
  activeSceneId = sid;
  selectedHotspotId = null;
  activeDialogueId = null;
  saveProject();
  closeNewProjectModal();
  setAppMode('editor');
  setEditorTab('scenes');
  syncArtStyleSelectors();
  refreshEditorUI();
  showToast(`Nouveau projet vierge « ${title} » prêt !`);
}

function renderSecondaryHeroesList() {
  const el = document.getElementById('settings-heroes-list');
  if (!el) return;
  const list = Array.isArray(project.heroes) ? project.heroes : [];
  if (!list.length) {
    el.innerHTML = '<div class="text-[11px] text-[var(--muted-foreground)] font-mono">Aucun personnage secondaire (mode solo).</div>';
    return;
  }
  const scOpts = (project.scenes || []).map(s => `<option value="${escHtml(s.id)}">${escHtml(s.name)}</option>`).join('');
  el.innerHTML = list.map((h, i) => `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded p-2 grid grid-cols-12 gap-1.5 items-center text-[11px]">
      <input type="text" value="${escHtml(h.name || 'Compagnon')}" oninput="updateSecondaryHero(${i}, 'name', this.value)" class="col-span-4 px-1.5 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-semibold" />
      <select onchange="updateSecondaryHero(${i}, 'startSceneId', this.value)" class="col-span-4 px-1 py-0.5 rounded bg-[var(--card)] border border-[var(--border)]">${scOpts.replace(`value="${escHtml(h.startSceneId)}"`, `value="${escHtml(h.startSceneId)}" selected`)}</select>
      <input type="color" value="${escHtml(h.coatColor || '#b91c1c')}" onchange="updateSecondaryHero(${i}, 'coatColor', this.value)" class="col-span-1 w-full h-5 rounded border border-[var(--border)] cursor-pointer" title="Veste" />
      <input type="color" value="${escHtml(h.speechColor || '#a7f3d0')}" onchange="updateSecondaryHero(${i}, 'speechColor', this.value)" class="col-span-2 w-full h-5 rounded border border-[var(--border)] cursor-pointer" title="Couleur parole" />
      <button type="button" onclick="deleteSecondaryHero(${i})" class="col-span-1 text-rose-400 font-bold text-center" title="Supprimer">✕</button>
    </div>
  `).join('');
}

function addSecondaryHero() {
  if (!Array.isArray(project.heroes)) project.heroes = [];
  const sc = project.scenes?.[0];
  project.heroes.push({
    id: uid('hero'),
    name: `Compagnon ${project.heroes.length + 1}`,
    speechColor: '#a7f3d0',
    hairColor: '#374151',
    coatColor: '#b91c1c',
    pantsColor: '#1f2937',
    startSceneId: sc?.id || '',
    spawn: { x: sc?.spawn?.x ?? 180, y: sc?.spawn?.y ?? 124 }
  });
  saveProject();
  renderSecondaryHeroesList();
}

function updateSecondaryHero(idx, field, val) {
  if (!project.heroes?.[idx]) return;
  project.heroes[idx][field] = val;
  saveProject();
}

function deleteSecondaryHero(idx) {
  if (!project.heroes) return;
  project.heroes.splice(idx, 1);
  saveProject();
  renderSecondaryHeroesList();
}

function extractTranslationTable() {
  const rows = [];
  (project.verbs || []).forEach(v => rows.push([`verb.${v.id}.label`, v.label || '']));
  (project.items || []).forEach(it => rows.push([`item.${it.id}.name`, it.name || '']));
  (project.scenes || []).forEach(sc => {
    rows.push([`scene.${sc.id}.name`, sc.name || '']);
    (sc.hotspots || []).forEach(h => rows.push([`hotspot.${h.id}.name`, h.name || '']));
  });
  (project.dialogues || []).forEach(d => {
    (d.nodes || []).forEach(n => {
      if (n.npcText) rows.push([`dlg.${d.id}.${n.id}.npc`, n.npcText]);
      (n.choices || []).forEach((c, ci) => {
        if (c.text) rows.push([`dlg.${d.id}.${n.id}.c${ci}`, c.text]);
      });
    });
  });
  return rows;
}

function exportTranslationCsv() {
  const rows = extractTranslationTable();
  const esc = s => `"${String(s || '').replace(/"/g, '""')}"`;
  const csv = ['key,fr,en', ...rows.map(([k, v]) => `${esc(k)},${esc(v)},${esc(project.translations?.en?.[k] || '')}`)].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'traductions.csv';
  a.click();
  showToast(`🌐 Table de traduction exportée (${rows.length} entrées) !`);
}

function importTranslationCsv(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const lines = String(reader.result || '').split(/\r?\n/).slice(1);
    if (!project.translations) project.translations = {};
    if (!project.translations.en) project.translations.en = {};
    let count = 0;
    lines.forEach(line => {
      if (!line.trim()) return;
      const parts = line.match(/("(?:""|[^"])*"|[^,]*)/g);
      if (!parts || parts.length < 3) return;
      const unq = s => s.replace(/^"|"$/g, '').replace(/""/g, '"');
      const k = unq(parts[0]), en = unq(parts[2] || '');
      if (k && en) { project.translations.en[k] = en; count++; }
    });
    saveProject();
    showToast(`🌐 ${count} traductions importées !`);
  };
  reader.readAsText(file);
  evt.target.value = '';
}

function tText(key, fallback) {
  const lang = project?.meta?.language || 'fr';
  if (lang === 'fr') return fallback;
  return project?.translations?.[lang]?.[key] || fallback;
}

function createThimbleweedTemplateProject() {
  return {
    meta: {
      title: 'Meurtre à Thimbleweed',
      subtitle: 'Enquête néo-pixel à 2 agents',
      introLine: 'Un cadavre pixelisé gît près du pont…',
      startSceneId: 'scene_mainstreet',
      uiStyle: 'thimbleweed',
      artStyle: 'thimbleweed_neo',
      titleScreenEnabled: false
    },
    hero: { name: 'Agent Ray', speechColor: '#67f0ff', hairColor: '#4b2e1e', coatColor: '#1e3a5f', pantsColor: '#111827' },
    heroes: [{
      id: 'hero_reyes',
      name: 'Agent Reyes',
      speechColor: '#fde68a',
      hairColor: '#1f2937',
      coatColor: '#7c2d12',
      pantsColor: '#1f2937',
      startSceneId: 'scene_hotel',
      spawn: { x: 160, y: 124 }
    }],
    verbs: createDemoProject().verbs,
    flags: { indice_badge: false, flashback_pont: false, coffre_hotel_ouvert: false },
    items: [{ id: 'item_badge', name: 'Badge fédéral', iconSprite: 'gem', startOwned: true, desc: 'Badge du FBI.' }],
    combinations: [],
    dialogues: [],
    worldMap: {
      locations: [
        { id: 'loc_main', name: 'Main Street', sceneId: 'scene_mainstreet' },
        { id: 'loc_hotel', name: 'Hôtel Edmund', sceneId: 'scene_hotel' }
      ]
    },
    todos: [
      { id: 'td_1', text: 'Examiner le badge sur Main Street', doneFlag: 'indice_badge' },
      { id: 'td_2', text: 'Revivre le flashback du pont', doneFlag: 'flashback_pont' }
    ],
    scenes: [
      {
        id: 'scene_mainstreet', name: 'Main Street (Nuit)', bgPreset: 'dock', bgDataUrl: '',
        musicTrack: 'dock_night', footstepSurface: 'stone',
        spawn: { x: 140, y: 124 }, walkScale: { min: 0.72, max: 1.15 },
        walkbox: [{ x: 16, y: 102 }, { x: 304, y: 102 }, { x: 308, y: 144 }, { x: 12, y: 144 }],
        hotspots: [{
          id: 'hs_photo_indice', name: 'Photo du pont', type: 'object', x: 190, y: 92, w: 32, h: 32,
          interactions: [{ verb: 'look', actions: [{ type: 'set_flag', target: 'indice_badge', value: true }, { type: 'start_flashback', target: 'scene_hotel', returnFlag: 'flashback_pont' }] }]
        }]
      },
      {
        id: 'scene_hotel', name: 'Hôtel Edmund', bgPreset: 'tavern', bgDataUrl: '',
        musicTrack: 'cliff_wind', footstepSurface: 'wood',
        spawn: { x: 160, y: 124 }, walkScale: { min: 0.72, max: 1.15 },
        walkbox: [{ x: 16, y: 102 }, { x: 304, y: 102 }, { x: 308, y: 144 }, { x: 12, y: 144 }],
        hotspots: []
      }
    ]
  };
}

function createThimbleweedProjectFromModal() {
  project = createThimbleweedTemplateProject();
  activeSceneId = project.scenes[0].id;
  selectedHotspotId = null;
  activeDialogueId = null;
  saveProject();
  closeNewProjectModal();
  setAppMode('editor');
  setEditorTab('scenes');
  syncArtStyleSelectors();
  refreshEditorUI();
  showToast('🕵️ Gabarit « Enquête style Thimbleweed Park » créé !');
}

function confirmResetDemoProject() {
  project = createDemoProject();
  activeSceneId = project.scenes[0].id;
  selectedHotspotId = null;
  activeDialogueId = project.dialogues[0].id;
  saveProject();
  closeNewProjectModal();
  setAppMode('editor');
  setEditorTab('scenes');
  syncArtStyleSelectors();
  refreshEditorUI();
  showToast('Démo « Le Secret du Singe d\'Or » restaurée !');
}

function createBlankProject() {
  openNewProjectModal();
}

function resetDemoProject() {
  openNewProjectModal();
}
