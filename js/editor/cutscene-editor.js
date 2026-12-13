/**
 * HappyMonkey — Onglet Cinématiques : éditeur visuel de cinématiques chorégraphiées (Cutscenes moteur).
 * Fichier : js/editor/cutscene-editor.js
 */

const cutsceneEditorUi = {
  pickingStepIdx: null, // index of a 'move' step currently picking (x, y) on #cutscene-stage-canvas
  hoverCoords: null
};

function getActiveCutscene() {
  const list = ensureProjectCutscenes();
  if (!list.length) {
    activeCutsceneId = null;
    return null;
  }
  let cut = list.find(c => c.id === activeCutsceneId);
  if (!cut) {
    cut = list[0];
    activeCutsceneId = cut.id;
  }
  return cut;
}

function getCutsceneScene(cut) {
  if (!cut) return project.scenes[0] || null;
  return project.scenes.find(s => s.id === cut.sceneId) || project.scenes[0] || null;
}

function openCutsceneEditorForId(cutId) {
  if (cutId) activeCutsceneId = cutId;
  cutsceneEditorUi.pickingStepIdx = null;
  setEditorTab('cutscenes');
}

function createCutsceneForActiveScene(useIntroTemplate) {
  const sc = getActiveScene() || project.scenes[0];
  const list = ensureProjectCutscenes();
  const cut = useIntroTemplate
    ? createIntroTemplateCutscene(sc)
    : createDefaultChoreoCutscene(sc?.id, `Cinématique — ${sc?.name || 'Scène'}`);
  list.push(cut);
  activeCutsceneId = cut.id;
  cutsceneEditorUi.pickingStepIdx = null;
  saveProject();
  setEditorTab('cutscenes');
  showToast(`🎭 Cinématique « ${cut.name} » créée !`);
  return cut;
}

function addNewChoreoCutscene(useTemplate) {
  const list = ensureProjectCutscenes();
  const cur = getActiveCutscene();
  const sc = getCutsceneScene(cur) || getActiveScene() || project.scenes[0];
  const cut = useTemplate
    ? createIntroTemplateCutscene(sc)
    : createDefaultChoreoCutscene(sc?.id);
  list.push(cut);
  activeCutsceneId = cut.id;
  cutsceneEditorUi.pickingStepIdx = null;
  saveProject();
  renderCutsceneEditorTab();
  showToast(`🎭 Cinématique « ${cut.name} » ajoutée !`);
  return cut;
}

function duplicateActiveCutscene() {
  const cut = getActiveCutscene();
  if (!cut) return;
  const copy = JSON.parse(JSON.stringify(cut));
  copy.id = uid('cut');
  copy.name = cut.name + ' (copie)';
  copy.triggerOnSceneEnter = false;
  (copy.steps || []).forEach(st => { st.id = uid('st'); });
  ensureProjectCutscenes().push(copy);
  activeCutsceneId = copy.id;
  cutsceneEditorUi.pickingStepIdx = null;
  saveProject();
  renderCutsceneEditorTab();
  showToast('Cinématique dupliquée');
}

function deleteActiveCutscene() {
  const cut = getActiveCutscene();
  if (!cut) return;
  project.cutscenes = ensureProjectCutscenes().filter(c => c.id !== cut.id);
  activeCutsceneId = project.cutscenes[0]?.id || null;
  cutsceneEditorUi.pickingStepIdx = null;
  saveProject();
  renderCutsceneEditorTab();
  showToast('Cinématique supprimée');
}

function selectCutscene(id) {
  activeCutsceneId = id;
  cutsceneEditorUi.pickingStepIdx = null;
  renderCutsceneEditorTab();
}

function updateCutsceneField(field, val) {
  const cut = getActiveCutscene();
  if (!cut) return;
  cut[field] = val;
  saveProject();
  renderCutsceneList();
  if (field === 'sceneId' || field === 'triggerOnSceneEnter') {
    renderCutsceneMain();
    renderCutsceneStageCanvas();
  }
}

function addCutsceneStep(type) {
  const cut = getActiveCutscene();
  if (!cut) return;
  const step = createDefaultChoreoStep(type || 'move', cut.sceneId);
  cut.steps.push(step);
  if (step.type === 'move') {
    cutsceneEditorUi.pickingStepIdx = cut.steps.length - 1;
  }
  saveProject();
  renderCutsceneList();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function changeCutsceneStepType(idx, newType) {
  const cut = getActiveCutscene();
  if (!cut || !cut.steps[idx]) return;
  cut.steps[idx] = createDefaultChoreoStep(newType, cut.sceneId);
  if (cutsceneEditorUi.pickingStepIdx === idx && newType !== 'move') {
    cutsceneEditorUi.pickingStepIdx = null;
  }
  saveProject();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function updateCutsceneStepField(idx, field, val, rerenderAll) {
  const cut = getActiveCutscene();
  if (!cut || !cut.steps[idx]) return;
  cut.steps[idx][field] = val;
  saveProject();
  if (rerenderAll) {
    renderCutsceneMain();
  }
  renderCutsceneStageCanvas();
}

function moveCutsceneStep(idx, delta) {
  const cut = getActiveCutscene();
  if (!cut) return;
  const next = idx + delta;
  if (next < 0 || next >= cut.steps.length) return;
  const tmp = cut.steps[idx];
  cut.steps[idx] = cut.steps[next];
  cut.steps[next] = tmp;
  if (cutsceneEditorUi.pickingStepIdx === idx) cutsceneEditorUi.pickingStepIdx = next;
  else if (cutsceneEditorUi.pickingStepIdx === next) cutsceneEditorUi.pickingStepIdx = idx;
  saveProject();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function duplicateCutsceneStep(idx) {
  const cut = getActiveCutscene();
  if (!cut || !cut.steps[idx]) return;
  const clone = JSON.parse(JSON.stringify(cut.steps[idx]));
  clone.id = uid('st');
  cut.steps.splice(idx + 1, 0, clone);
  saveProject();
  renderCutsceneList();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function deleteCutsceneStep(idx) {
  const cut = getActiveCutscene();
  if (!cut || !cut.steps[idx]) return;
  cut.steps.splice(idx, 1);
  if (cutsceneEditorUi.pickingStepIdx === idx) cutsceneEditorUi.pickingStepIdx = null;
  else if (cutsceneEditorUi.pickingStepIdx !== null && cutsceneEditorUi.pickingStepIdx > idx) {
    cutsceneEditorUi.pickingStepIdx--;
  }
  saveProject();
  renderCutsceneList();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function toggleCutscenePickCoords(idx) {
  cutsceneEditorUi.pickingStepIdx = cutsceneEditorUi.pickingStepIdx === idx ? null : idx;
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function previewActiveChoreoCutscene() {
  const cut = getActiveCutscene();
  if (!cut) return;
  if (!cut.steps || cut.steps.length === 0) {
    showToast('Ajoutez au moins une étape avant de tester la cinématique.');
    return;
  }
  setAppMode('play');
  setTimeout(() => {
    if (!playState) return;
    if (cut.sceneId && playState.sceneId !== cut.sceneId) {
      playJumpToScene(cut.sceneId);
    } else {
      skipActiveCutscene(true);
    }
    playChoreoCutscene(cut);
  }, 120);
}

function renderCutsceneEditorTab() {
  ensureProjectCutscenes();
  renderCutsceneList();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
}

function renderCutsceneList() {
  const el = document.getElementById('cutscene-list');
  if (!el) return;
  const list = ensureProjectCutscenes();
  const active = getActiveCutscene();
  if (!list.length) {
    el.innerHTML = `<div class="p-3 rounded-lg border border-dashed border-[var(--border)] text-center text-xs text-[var(--muted-foreground)]">
      Aucune cinématique moteur.<br/>Cliquez sur <strong>+ Cinématique</strong> ou <strong>✨ Modèle Intro</strong>.
    </div>`;
    return;
  }
  el.innerHTML = list.map(c => {
    const isSel = active && c.id === active.id;
    const scName = (project.scenes.find(s => s.id === c.sceneId)?.name) || 'Scène';
    const badge = c.triggerOnSceneEnter
      ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#065f46] text-[#ecfdf5]">🚪 Entrée</span>`
      : `<span class="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[var(--secondary)] text-[var(--muted-foreground)]">⚙ Règle</span>`;
    return `
      <button type="button" data-cutscene-id="${escHtml(c.id)}" onclick="selectCutscene('${escHtml(c.id)}')"
        class="w-full text-left px-2.5 py-2 rounded-lg border transition-colors ${isSel ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]'}">
        <div class="flex items-center justify-between gap-1.5">
          <span class="font-semibold text-xs truncate">🎭 ${escHtml(c.name)}</span>
          <span class="text-[10px] font-mono opacity-80 shrink-0">${(c.steps || []).length} ét.</span>
        </div>
        <div class="mt-1 flex items-center justify-between gap-1.5 text-[10px] ${isSel ? 'opacity-90' : 'text-[var(--muted-foreground)]'}">
          <span class="truncate">🗺 ${escHtml(scName)}</span>
          ${badge}
        </div>
      </button>`;
  }).join('');
}

function buildActorSelectOptions(sc, selected, includeNarrator) {
  const npcs = (sc?.hotspots || []).filter(h => h.type === 'npc');
  let html = `<option value="__hero__" ${(!selected || selected === '__hero__') ? 'selected' : ''}>🦸 Héros (${escHtml(project.hero?.name || 'Héros')})</option>`;
  if (includeNarrator) {
    html += `<option value="__narrator__" ${selected === '__narrator__' ? 'selected' : ''}>📜 Narrateur (sous-titre haut)</option>`;
  }
  npcs.forEach(n => {
    html += `<option value="${escHtml(n.id)}" ${selected === n.id ? 'selected' : ''}>🧑 ${escHtml(n.name)}</option>`;
  });
  return html;
}

function renderCutsceneStepCard(st, idx, total, cut, sc) {
  const meta = CHOREO_STEP_TYPES.find(t => t.id === st.type) || { icon: '⚙', label: st.type };
  const typeOpts = CHOREO_STEP_TYPES.map(t =>
    `<option value="${t.id}" ${st.type === t.id ? 'selected' : ''}>${t.icon} ${t.label}</option>`
  ).join('');
  const isPicking = cutsceneEditorUi.pickingStepIdx === idx;
  let body = '';

  if (st.type === 'move') {
    body = `
      <div class="grid grid-cols-12 gap-1.5 items-end">
        <label class="col-span-5 flex flex-col gap-0.5">
          <span class="text-[10px] text-[var(--muted-foreground)]">Personnage</span>
          <select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${buildActorSelectOptions(sc, st.target, false)}</select>
        </label>
        <label class="col-span-2 flex flex-col gap-0.5">
          <span class="text-[10px] text-[var(--muted-foreground)]">X</span>
          <input type="number" min="0" max="320" value="${Math.round(st.x ?? 160)}" onchange="updateCutsceneStepField(${idx},'x',parseInt(this.value,10)||0,false)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        </label>
        <label class="col-span-2 flex flex-col gap-0.5">
          <span class="text-[10px] text-[var(--muted-foreground)]">Y</span>
          <input type="number" min="0" max="148" value="${Math.round(st.y ?? 124)}" onchange="updateCutsceneStepField(${idx},'y',parseInt(this.value,10)||0,false)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        </label>
        <div class="col-span-3 flex gap-1">
          <button type="button" onclick="toggleCutscenePickCoords(${idx})" class="flex-1 px-2 py-1 rounded text-[11px] font-semibold border ${isPicking ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]' : 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]'}" title="Cliquer puis cliquer sur la scène à droite pour définir (X, Y)">
            🎯 ${isPicking ? 'Cliquer...' : 'Pointer'}
          </button>
        </div>
      </div>
      <div class="flex items-center gap-2 text-[11px]">
        <span class="text-[var(--muted-foreground)]">Vitesse :</span>
        <select onchange="updateCutsceneStepField(${idx},'speed',parseFloat(this.value)||1.65,false)" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] text-[11px]">
          <option value="0.95" ${Number(st.speed) < 1.2 ? 'selected' : ''}>🐢 Lent (solennel)</option>
          <option value="1.65" ${(!st.speed || (Number(st.speed) >= 1.2 && Number(st.speed) <= 2.1)) ? 'selected' : ''}>🚶 Normal</option>
          <option value="2.8" ${Number(st.speed) > 2.1 ? 'selected' : ''}>🏃 Rapide (course)</option>
        </select>
      </div>`;
  } else if (st.type === 'face') {
    body = `
      <div class="grid grid-cols-12 gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="col-span-7 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${buildActorSelectOptions(sc, st.target, false)}</select>
        <select onchange="updateCutsceneStepField(${idx},'dir',this.value,false)" class="col-span-5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="left" ${st.dir === 'left' ? 'selected' : ''}>← Gauche</option>
          <option value="right" ${(!st.dir || st.dir === 'right') ? 'selected' : ''}>→ Droite</option>
          <option value="down" ${st.dir === 'down' ? 'selected' : ''}>↓ Face caméra</option>
          <option value="up" ${st.dir === 'up' ? 'selected' : ''}>↑ Dos</option>
        </select>
      </div>`;
  } else if (st.type === 'say') {
    const hasVoice = !!st.voiceUrl;
    body = `
      <div class="space-y-1.5">
        <select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${buildActorSelectOptions(sc, st.target, true)}</select>
        <input type="text" value="${escHtml(st.text || '')}" placeholder="Réplique prononcée pendant la cinématique..." oninput="updateCutsceneStepField(${idx},'text',this.value,false)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)]" />
        <div class="flex items-center gap-1">
          <label class="px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)] text-[10px] font-medium">
            🎙 ${hasVoice ? 'Changer piste vocale ✓' : 'Piste vocale (.wav/.mp3)'}
            <input type="file" accept="audio/*" class="hidden" onchange="uploadCutsceneStepVoice(${idx},event)" />
          </label>
          ${hasVoice ? `
            <button type="button" onclick="SoundEngine.playVoiceTrack(getActiveCutscene()?.steps?.[${idx}]?.voiceUrl)" class="px-1.5 py-0.5 rounded bg-[#065f46] text-[#ecfdf5] text-[10px]" title="Écouter">▶</button>
            <button type="button" onclick="updateCutsceneStepField(${idx},'voiceUrl','',true)" class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--error)] text-[10px]" title="Retirer">✕</button>
          ` : ''}
        </div>
      </div>`;
  } else if (st.type === 'anim') {
    const targetVal = st.target || '__hero__';
    const npcs = (sc?.hotspots || []).filter(h => h.type === 'npc');
    const targetObj = targetVal === '__hero__' ? project.hero : npcs.find(n => n.id === targetVal);
    const cycleDefs = typeof getAllSpriteCycleDefs === 'function' ? getAllSpriteCycleDefs(targetObj?.spriteAnim) : [];
    const cycOpts = cycleDefs.map(d =>
      `<option value="${escHtml(d.id)}" ${(st.cycleId || 'action') === d.id ? 'selected' : ''}>${d.icon} ${escHtml(d.label)}${d.custom ? ' (perso)' : ''}</option>`
    ).join('');
    body = `
      <div class="grid grid-cols-12 gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'target',this.value,true)" class="col-span-5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${buildActorSelectOptions(sc, targetVal, false)}</select>
        <select onchange="updateCutsceneStepField(${idx},'cycleId',this.value,false)" class="col-span-5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${cycOpts}</select>
        <input type="number" min="150" max="5000" step="50" value="${st.durationMs || 700}" title="Durée (ms)" onchange="updateCutsceneStepField(${idx},'durationMs',Math.max(150,parseInt(this.value,10)||700),false)" class="col-span-2 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
      </div>`;
  } else if (st.type === 'sfx') {
    const sfxOpts = SFX_TYPES.map(s => `<option value="${s.id}" ${st.value === s.id ? 'selected' : ''}>${s.label}</option>`).join('');
    body = `
      <div class="flex gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'value',this.value,false)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${sfxOpts}</select>
        <button type="button" onclick="SoundEngine.playSfx('${escHtml(st.value || 'click')}')" class="px-2.5 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold" title="Écouter cet effet sonore">▶</button>
      </div>`;
  } else if (st.type === 'fade') {
    body = `
      <div class="grid grid-cols-12 gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'dir',this.value,false)" class="col-span-5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="in" ${st.dir !== 'out' ? 'selected' : ''}>☀ Ouverture (→ Visible)</option>
          <option value="out" ${st.dir === 'out' ? 'selected' : ''}>🌑 Fermeture (→ Opaque)</option>
        </select>
        <select onchange="updateCutsceneStepField(${idx},'color',this.value,false)" class="col-span-4 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="black" ${st.color !== 'white' ? 'selected' : ''}>⬛ Noir</option>
          <option value="white" ${st.color === 'white' ? 'selected' : ''}>⬜ Blanc (flash)</option>
        </select>
        <input type="number" min="100" max="4000" step="50" value="${st.durationMs || 650}" title="Durée (ms)" onchange="updateCutsceneStepField(${idx},'durationMs',Math.max(100,parseInt(this.value,10)||650),false)" class="col-span-3 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
      </div>`;
  } else if (st.type === 'wait') {
    body = `
      <label class="flex items-center gap-2">
        <span class="text-[var(--muted-foreground)]">Durée de la pause (ms) :</span>
        <input type="number" min="50" max="10000" step="100" value="${st.durationMs || 600}" onchange="updateCutsceneStepField(${idx},'durationMs',Math.max(50,parseInt(this.value,10)||600),false)" class="w-24 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
      </label>`;
  } else if (st.type === 'set_flag') {
    const flagKeys = Object.keys(project.flags || {});
    const opts = flagKeys.length
      ? flagKeys.map(k => `<option value="${escHtml(k)}" ${st.target === k ? 'selected' : ''}>${escHtml(k)}</option>`).join('')
      : `<option value="">(Aucun flag déclaré)</option>`;
    body = `
      <div class="flex gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <select onchange="updateCutsceneStepField(${idx},'value',this.value==='true',false)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="true" ${st.value !== false ? 'selected' : ''}>= VRAI</option>
          <option value="false" ${st.value === false ? 'selected' : ''}>= FAUX</option>
        </select>
      </div>`;
  } else if (st.type === 'give_item') {
    const opts = (project.items || []).map(it => `<option value="${escHtml(it.id)}" ${st.target === it.id ? 'selected' : ''}>🎒 ${escHtml(it.name)}</option>`).join('')
      || `<option value="">(Aucun objet)</option>`;
    body = `<select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>`;
  } else if (st.type === 'set_visible') {
    const opts = (sc?.hotspots || []).map(h => `<option value="${escHtml(h.id)}" ${st.target === h.id ? 'selected' : ''}>${escHtml(h.name)}</option>`).join('')
      || `<option value="">(Aucun hotspot dans cette scène)</option>`;
    body = `
      <div class="flex gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <select onchange="updateCutsceneStepField(${idx},'value',this.value==='true',false)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="true" ${st.value !== false ? 'selected' : ''}>Afficher</option>
          <option value="false" ${st.value === false ? 'selected' : ''}>Cacher</option>
        </select>
      </div>`;
  } else if (st.type === 'change_scene') {
    const opts = project.scenes.map(s => `<option value="${escHtml(s.id)}" ${st.target === s.id ? 'selected' : ''}>🗺 ${escHtml(s.name)}</option>`).join('');
    body = `
      <div class="grid grid-cols-12 gap-1.5">
        <select onchange="updateCutsceneStepField(${idx},'target',this.value,false)" class="col-span-6 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <input type="number" value="${st.x ?? 160}" placeholder="X" title="Arrivée X" onchange="updateCutsceneStepField(${idx},'x',parseInt(this.value,10)||160,false)" class="col-span-3 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        <input type="number" value="${st.y ?? 124}" placeholder="Y" title="Arrivée Y" onchange="updateCutsceneStepField(${idx},'y',parseInt(this.value,10)||124,false)" class="col-span-3 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
      </div>`;
  }

  return `
    <div data-cutscene-step="${idx}" class="bg-[var(--background)] border ${isPicking ? 'border-[var(--primary)]' : 'border-[var(--border)]'} rounded-lg p-2.5 space-y-2 text-xs">
      <div class="flex items-center justify-between gap-1.5">
        <div class="flex items-center gap-1.5 flex-1 min-w-0">
          <span class="px-1.5 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] font-mono text-[10px] font-bold shrink-0">#${idx + 1}</span>
          <select onchange="changeCutsceneStepType(${idx}, this.value)" class="flex-1 min-w-0 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-semibold">${typeOpts}</select>
        </div>
        <div class="flex items-center gap-0.5 shrink-0">
          <button type="button" onclick="moveCutsceneStep(${idx},-1)" ${idx === 0 ? 'disabled' : ''} class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[10px] hover:opacity-80 disabled:opacity-30" title="Monter">▲</button>
          <button type="button" onclick="moveCutsceneStep(${idx},1)" ${idx === total - 1 ? 'disabled' : ''} class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[10px] hover:opacity-80 disabled:opacity-30" title="Descendre">▼</button>
          <button type="button" onclick="duplicateCutsceneStep(${idx})" class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[10px] hover:opacity-80" title="Dupliquer">⧉</button>
          <button type="button" onclick="deleteCutsceneStep(${idx})" class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--error)] text-[10px] hover:opacity-80" title="Supprimer">✕</button>
        </div>
      </div>
      ${body}
    </div>`;
}

function renderCutsceneMain() {
  const el = document.getElementById('cutscene-editor-main');
  if (!el) return;
  const cut = getActiveCutscene();
  if (!cut) {
    el.innerHTML = `
      <div class="py-16 text-center space-y-3">
        <div class="text-2xl">🎭</div>
        <h3 class="text-sm font-bold">Aucune cinématique chorégraphiée</h3>
        <p class="text-xs text-[var(--muted-foreground)] max-w-md mx-auto">
          Chorégraphiez des séquences moteur SCUMM / AGS (déplacements de personnages, répliques, effets sonores, fondus noir/blanc, flags, changements de scène), déclenchables à l'entrée d'une scène ou dans une règle d'interaction.
        </p>
        <div class="flex justify-center gap-2">
          <button type="button" onclick="addNewChoreoCutscene(true)" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90">✨ Créer un modèle d'intro</button>
          <button type="button" onclick="addNewChoreoCutscene(false)" class="px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--secondary)] border border-[var(--border)] hover:opacity-90">+ Cinématique vierge</button>
        </div>
      </div>`;
    return;
  }

  const sc = getCutsceneScene(cut);
  const sceneOpts = project.scenes.map(s => `<option value="${escHtml(s.id)}" ${cut.sceneId === s.id ? 'selected' : ''}>🗺 ${escHtml(s.name)}</option>`).join('');
  const flagOpts = typeof renderFlagConditionOptions === 'function'
    ? renderFlagConditionOptions(cut.condFlag)
    : `<option value="">(Toujours)</option>`;

  const quickButtons = [
    { type: 'move', label: '🚶 Déplacer' },
    { type: 'say', label: '💬 Réplique' },
    { type: 'fade', label: '🌗 Fondu' },
    { type: 'sfx', label: '🔊 Son' },
    { type: 'anim', label: '🎞 Anim' },
    { type: 'face', label: '🧭 Orienter' },
    { type: 'wait', label: '⏱ Pause' },
    { type: 'set_flag', label: '⚑ Flag' },
    { type: 'give_item', label: '🎒 Objet' },
    { type: 'set_visible', label: '👁 Hotspot' },
    { type: 'change_scene', label: '🚪 Scène' }
  ];

  el.innerHTML = `
    <div class="space-y-3">
      <!-- HEADER & PLAYTEST CTA -->
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-lg p-3 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <input id="inp-cutscene-name" type="text" value="${escHtml(cut.name)}" oninput="updateCutsceneField('name', this.value)"
            class="flex-1 min-w-[180px] px-2.5 py-1.5 rounded bg-[var(--background)] border border-[var(--border)] text-sm font-bold text-[var(--foreground)]" />
          <div class="flex items-center gap-1.5">
            <button type="button" id="btn-test-choreo" onclick="previewActiveChoreoCutscene()" class="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#065f46] text-[#ecfdf5] border border-[#10b981] hover:opacity-90">
              ▶ Tester la cinématique
            </button>
            <button type="button" onclick="duplicateActiveCutscene()" class="px-2 py-1.5 rounded-md text-xs bg-[var(--secondary)] border border-[var(--border)] hover:opacity-90" title="Dupliquer">⧉</button>
            <button type="button" onclick="deleteActiveCutscene()" class="px-2 py-1.5 rounded-md text-xs bg-[var(--secondary)] border border-[var(--border)] text-[var(--error)] hover:opacity-90" title="Supprimer">🗑</button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <label class="flex flex-col gap-1">
            <span class="text-[var(--muted-foreground)]">Scène de référence</span>
            <select id="sel-cutscene-scene" onchange="updateCutsceneField('sceneId', this.value)" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]">${sceneOpts}</select>
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-[var(--muted-foreground)]">Condition flag (si déclenchement auto)</span>
            <select id="sel-cutscene-flag" onchange="updateCutsceneField('condFlag', this.value)" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]">${flagOpts}</select>
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <label class="flex items-center gap-1.5 cursor-pointer font-medium">
            <input id="chk-cutscene-enter" type="checkbox" ${cut.triggerOnSceneEnter ? 'checked' : ''} onchange="updateCutsceneField('triggerOnSceneEnter', this.checked)" class="accent-[var(--primary)]" />
            <span>🚪 Déclencher à l'entrée de la scène</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input id="chk-cutscene-once" type="checkbox" ${cut.once !== false ? 'checked' : ''} onchange="updateCutsceneField('once', this.checked)" class="accent-[var(--primary)]" />
            <span>1× Une seule fois</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input id="chk-cutscene-letterbox" type="checkbox" ${cut.letterbox !== false ? 'checked' : ''} onchange="updateCutsceneField('letterbox', this.checked)" class="accent-[var(--primary)]" />
            <span>🎬 Bandes cinéma</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input id="chk-cutscene-skip" type="checkbox" ${cut.skippable !== false ? 'checked' : ''} onchange="updateCutsceneField('skippable', this.checked)" class="accent-[var(--primary)]" />
            <span>⏭ Passable (Échap)</span>
          </label>
        </div>
      </div>

      <!-- QUICK ADD STEP PALETTE -->
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-lg p-2.5 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Séquence chorégraphiée (${cut.steps.length} étape${cut.steps.length > 1 ? 's' : ''})</span>
          <span class="text-[11px] text-[var(--muted-foreground)]">Exécution de haut en bas</span>
        </div>
        <div class="flex flex-wrap gap-1">
          ${quickButtons.map(b => `
            <button type="button" data-add-choreo-step="${b.type}" onclick="addCutsceneStep('${b.type}')"
              class="px-2 py-1 rounded text-[11px] font-medium bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]">
              + ${b.label}
            </button>`).join('')}
        </div>
      </div>

      <!-- STEPS TIMELINE -->
      <div id="cutscene-steps-list" class="space-y-2">
        ${cut.steps.length
          ? cut.steps.map((st, idx) => renderCutsceneStepCard(st, idx, cut.steps.length, cut, sc)).join('')
          : `<div class="p-6 text-center text-xs text-[var(--muted-foreground)] border border-dashed border-[var(--border)] rounded-lg">
               Aucune étape. Ajoutez des déplacements, répliques, fondus ou effets sonores ci-dessus !
             </div>`}
      </div>
    </div>`;
}

function renderCutsceneStageCanvas() {
  const canvas = document.getElementById('cutscene-stage-canvas');
  const hint = document.getElementById('cutscene-stage-hint');
  if (!canvas) return;
  const cut = getActiveCutscene();
  const sc = getCutsceneScene(cut);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, GAME_W, GAME_H);

  if (!sc) {
    ctx.fillStyle = '#0c111d';
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    return;
  }

  const artStyle = getArtStyle();
  const renderStyle = artStyle === 'webgl_pbr' ? 'grim_25d' : artStyle;
  const now = Date.now();
  drawSceneBackground(ctx, sc, now, renderStyle, project.flags || {});

  // Draw walkbox outline
  if (Array.isArray(sc.walkbox) && sc.walkbox.length >= 3) {
    ctx.save();
    ctx.beginPath();
    sc.walkbox.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.setLineDash([3, 2]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Draw NPCs & Hero spawn
  (sc.hotspots || []).forEach(h => {
    if (h.type === 'npc') {
      const fx = h.x + h.w / 2;
      const fy = h.y + h.h;
      drawNpcSprite(ctx, fx, fy, calcScaleForY(fy, sc), h.npcPreset || 'captain', h.facing || -1, now, false, h.spriteDataUrl, h.charConfig, renderStyle, undefined, sc.bgPreset, h.spriteAnim);
    }
  });
  if (sc.spawn) {
    drawHeroSprite(ctx, sc.spawn.x, sc.spawn.y, calcScaleForY(sc.spawn.y, sc), 1, 0, false, project.hero, renderStyle, undefined, sc.bgPreset, 'right', false);
  }

  // Draw choreographed movement paths & numbered waypoints
  if (cut && Array.isArray(cut.steps)) {
    const lastPos = {
      __hero__: { x: sc.spawn?.x ?? 160, y: sc.spawn?.y ?? 124 }
    };
    (sc.hotspots || []).filter(h => h.type === 'npc').forEach(n => {
      lastPos[n.id] = { x: n.x + n.w / 2, y: n.y + n.h };
    });

    cut.steps.forEach((st, idx) => {
      if (st.type !== 'move') return;
      const actor = st.target || '__hero__';
      const from = lastPos[actor] || lastPos.__hero__;
      const to = { x: Math.round(st.x ?? 160), y: Math.round(st.y ?? 124) };
      const isHero = actor === '__hero__';
      const color = isHero ? '#f59e0b' : '#38bdf8';
      const isActivePick = cutsceneEditorUi.pickingStepIdx === idx;

      ctx.save();
      ctx.strokeStyle = isActivePick ? '#fde047' : color;
      ctx.lineWidth = isActivePick ? 2 : 1.4;
      ctx.setLineDash([4, 2]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead
      const ang = Math.atan2(to.y - from.y, to.x - from.x);
      ctx.fillStyle = isActivePick ? '#fde047' : color;
      ctx.beginPath();
      ctx.moveTo(to.x, to.y);
      ctx.lineTo(to.x - Math.cos(ang - 0.45) * 6, to.y - Math.sin(ang - 0.45) * 6);
      ctx.lineTo(to.x - Math.cos(ang + 0.45) * 6, to.y - Math.sin(ang + 0.45) * 6);
      ctx.closePath();
      ctx.fill();

      // Waypoint badge
      ctx.beginPath();
      ctx.arc(to.x, to.y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = isActivePick ? '#fef08a' : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = isActivePick ? '#f59e0b' : color;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = isActivePick ? '#0f172a' : '#ffffff';
      ctx.font = 'bold 6.5px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), to.x, to.y + 0.5);
      ctx.restore();

      lastPos[actor] = to;
    });
  }

  if (hint) {
    if (cutsceneEditorUi.pickingStepIdx !== null && cut?.steps?.[cutsceneEditorUi.pickingStepIdx]) {
      hint.innerHTML = `<span class="text-[#f59e0b] font-semibold">🎯 Mode pointage actif (étape #${cutsceneEditorUi.pickingStepIdx + 1}) : cliquez sur la scène pour fixer (X, Y).</span>`;
    } else {
      hint.textContent = 'Trajectoires numérotées en direct (Orange = Héros, Bleu = PNJ). Cliquez sur « 🎯 Pointer » dans une étape Déplacer.';
    }
  }
}

function handleCutsceneStageClick(evt) {
  const canvas = document.getElementById('cutscene-stage-canvas');
  const cut = getActiveCutscene();
  if (!canvas || !cut) return;
  const p = getCanvasCoords(canvas, evt);

  let idx = cutsceneEditorUi.pickingStepIdx;
  if (idx === null || !cut.steps[idx] || cut.steps[idx].type !== 'move') {
    // If user clicks canvas without pick mode, pick the last move step if any
    for (let i = cut.steps.length - 1; i >= 0; i--) {
      if (cut.steps[i].type === 'move') { idx = i; break; }
    }
  }
  if (idx === null || !cut.steps[idx]) {
    showToast('Ajoutez une étape « 🚶 Déplacer » puis cliquez sur la scène pour définir ses coordonnées.');
    return;
  }
  cut.steps[idx].x = p.x;
  cut.steps[idx].y = p.y;
  cutsceneEditorUi.pickingStepIdx = null;
  saveProject();
  renderCutsceneMain();
  renderCutsceneStageCanvas();
  showToast(`🎯 Étape #${idx + 1} positionnée en (${p.x}, ${p.y})`);
}

function handleCutsceneStageMove(evt) {
  const canvas = document.getElementById('cutscene-stage-canvas');
  const lbl = document.getElementById('cutscene-stage-coords');
  if (!canvas || !lbl) return;
  const p = getCanvasCoords(canvas, evt);
  lbl.textContent = `X: ${p.x} Y: ${p.y}`;
}

function renderSceneCutsceneLinkBox() {
  const box = document.getElementById('scene-choreo-link-box');
  if (!box) return;
  const sc = getActiveScene();
  if (!sc) { box.innerHTML = ''; return; }
  const entryCuts = getSceneEntryChoreoCutscenes(sc.id);
  const allCuts = ensureProjectCutscenes();
  const badges = entryCuts.length
    ? entryCuts.map(c => `
        <button type="button" onclick="openCutsceneEditorForId('${escHtml(c.id)}')"
          class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#065f46] text-[#ecfdf5] border border-[#10b981] hover:opacity-90">
          🎭 ${escHtml(c.name)} (${c.steps.length} ét.) ✎
        </button>`).join('')
    : `<span class="text-[11px] text-[var(--muted-foreground)] italic">Aucune chorégraphie moteur liée à l'entrée de cette scène.</span>`;

  box.innerHTML = `
    <div class="pt-2 border-t border-[var(--border)] space-y-1.5">
      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <span class="font-semibold text-[var(--foreground)]">🎭 Cinématiques chorégraphiées (moteur)</span>
        <div class="flex items-center gap-1.5">
          ${allCuts.length ? `<button type="button" onclick="openCutsceneEditorForId('${escHtml(entryCuts[0]?.id || allCuts[0].id)}')" class="px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] text-[11px] font-medium">Gérer (${allCuts.length})</button>` : ''}
          <button type="button" onclick="createCutsceneForActiveScene(true)" class="px-2 py-0.5 rounded bg-[var(--primary)] text-[var(--primary-foreground)] text-[11px] font-semibold hover:opacity-90">+ Chorégraphie d'entrée</button>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">${badges}</div>
    </div>`;
}

function uploadCutsceneStepVoice(idx, evt) {
  const file = evt.target.files?.[0];
  const cut = getActiveCutscene();
  if (!file || !cut || !cut.steps[idx]) return;
  if (file.size > 12 * 1024 * 1024) {
    cut.steps[idx].voiceUrl = URL.createObjectURL(file);
    saveProject();
    renderCutsceneMain();
    showToast(`🎙 Piste vocale « ${file.name} » chargée pour la session.`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    cut.steps[idx].voiceUrl = reader.result;
    saveProject();
    renderCutsceneMain();
    showToast(`🎙 Piste vocale « ${file.name} » attachée !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}
