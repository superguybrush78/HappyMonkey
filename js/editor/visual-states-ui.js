/**
 * HappyMonkey — Éditeur d'états visuels conditionnels par flags (décors & hotspots).
 * Fichier : js/editor/visual-states-ui.js
 */

const SCENE_BG_PRESET_OPTIONS = [
  { id: 'custom', label: '🖼 Image personnalisée' },
  { id: 'dock', label: 'Le Quai de Mêlée (Nuit)' },
  { id: 'tavern', label: 'Le Scumm Bar (Taverne)' },
  { id: 'desert', label: "Dunes d'Arrakis (Désert SF)" },
  { id: 'cliff', label: 'La Falaise du Guet' },
  { id: 'beach', label: 'Plage des Naufragés' },
  { id: 'jungle', label: 'Jungle Vaudou' },
  { id: 'ship', label: 'Pont du Navire Pirate' }
];

function renderVisualFlagOptions(selected) {
  const keys = Object.keys(project?.flags || {});
  let html = `<option value="" ${!selected ? 'selected' : ''}>(Choisir un flag...)</option>`;
  keys.forEach(k => {
    html += `<option value="${escHtml(k)}" ${selected === k ? 'selected' : ''}>Si ${escHtml(k)} = VRAI</option>`;
    html += `<option value="!${escHtml(k)}" ${selected === '!' + k ? 'selected' : ''}>Si ${escHtml(k)} = FAUX</option>`;
  });
  return html;
}

function renderSceneVisualStatesPanel() {
  const scene = getActiveScene();
  const listEl = document.getElementById('scene-bg-states-list');
  const flagsBar = document.getElementById('editor-flag-preview-bar');
  const countEl = document.getElementById('scene-bg-states-count');
  if (!scene) return;

  const states = Array.isArray(scene.bgVisualStates) ? scene.bgVisualStates : [];
  if (countEl) {
    countEl.textContent = states.length > 0 ? `(${states.length} état${states.length > 1 ? 's' : ''})` : '(0)';
  }

  // Live flag preview toggle chips
  if (flagsBar) {
    const pFlags = Object.keys(project?.flags || {});
    const previewFlags = getEditorPreviewFlags();
    if (pFlags.length === 0) {
      flagsBar.innerHTML = '<span class="text-[11px] text-[var(--muted-foreground)] italic">Aucun flag défini (créez-en dans ⚙ Jeu &amp; Verbes).</span>';
    } else {
      flagsBar.innerHTML = pFlags.map(fk => {
        const on = !!previewFlags[fk];
        return `
          <button type="button" onclick="toggleEditorPreviewFlag('${escHtml(fk)}')"
            class="px-2 py-0.5 rounded-full text-[11px] font-mono border transition-colors ${on ? 'bg-[#065f46] text-[#ecfdf5] border-[#10b981] font-semibold' : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)]'}"
            title="Cliquer pour simuler l'état de ce flag sur le canevas d'édition">
            ${on ? '✓' : '○'} ${escHtml(fk)}
          </button>`;
      }).join('') + `
        <button type="button" onclick="resetEditorPreviewFlags()" class="px-1.5 py-0.5 rounded text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]" title="Réinitialiser l'aperçu aux valeurs de départ">↺</button>
      `;
    }
  }

  if (!listEl) return;
  if (states.length === 0) {
    listEl.innerHTML = '<p class="text-[11px] text-[var(--muted-foreground)] italic">Aucun état conditionnel sur ce décor. Ajoutez-en un (ex. « Porte ouverte » ou « Nuit tombée » selon un flag).</p>';
    return;
  }

  const previewFlags = getEditorPreviewFlags();
  const activeResolved = resolveSceneVisual(scene, previewFlags);

  listEl.innerHTML = states.map((st, idx) => {
    const isActive = activeResolved.activeState && activeResolved.activeState.id === st.id;
    const presetOpts = SCENE_BG_PRESET_OPTIONS.map(o =>
      `<option value="${o.id}" ${(st.bgPreset || 'custom') === o.id ? 'selected' : ''}>${escHtml(o.label)}</option>`
    ).join('');
    return `
      <div class="p-2 rounded-lg border ${isActive ? 'border-[#10b981] bg-[var(--secondary)]' : 'border-[var(--border)] bg-[var(--background)]'} space-y-1.5 text-xs" data-bg-state-idx="${idx}">
        <div class="flex items-center justify-between gap-1.5">
          <div class="flex items-center gap-1.5 flex-1 min-w-0">
            ${isActive ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#065f46] text-[#ecfdf5] shrink-0">ACTIF</span>' : ''}
            <input type="text" value="${escHtml(st.label || '')}" placeholder="Nom de l'état (ex. Porte ouverte)" oninput="updateSceneBgVisualState(${idx}, 'label', this.value)" class="flex-1 min-w-0 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-medium" />
          </div>
          <button type="button" onclick="deleteSceneBgVisualState(${idx})" class="px-1.5 py-0.5 rounded text-[var(--error)] hover:bg-[var(--card)]" title="Supprimer cet état">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
          <select onchange="updateSceneBgVisualState(${idx}, 'condFlag', this.value)" class="sm:col-span-5 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
            ${renderVisualFlagOptions(st.condFlag)}
          </select>
          <select onchange="updateSceneBgVisualState(${idx}, 'bgPreset', this.value)" class="sm:col-span-4 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
            ${presetOpts}
          </select>
          <label class="sm:col-span-3 text-center px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)] truncate">
            ${st.bgDataUrl ? '🖼 Changer' : '🖼 Image'}
            <input type="file" accept="image/*" class="hidden" onchange="uploadSceneBgVisualStateImage(${idx}, event)" />
          </label>
        </div>
        ${st.bgDataUrl ? `
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <img src="${st.bgDataUrl}" alt="" class="h-10 rounded border border-[var(--border)] object-cover" />
            <button type="button" onclick="updateSceneBgVisualState(${idx}, 'bgDataUrl', null)" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--error)]">Retirer l'image</button>
          </div>` : ''}
      </div>
    `;
  }).join('');
}

function addSceneBgVisualState() {
  const sc = getActiveScene();
  if (!sc) return;
  if (!Array.isArray(sc.bgVisualStates)) sc.bgVisualStates = [];
  const firstFlag = Object.keys(project.flags || {})[0] || '';
  sc.bgVisualStates.push({
    id: uid('bgs'),
    label: `État décor #${sc.bgVisualStates.length + 1}`,
    condFlag: firstFlag,
    bgPreset: 'custom',
    bgDataUrl: null
  });
  saveProject();
  renderSceneVisualStatesPanel();
  renderEditorCanvas();
  showToast('🎭 État visuel conditionnel ajouté au décor');
}

function updateSceneBgVisualState(idx, field, value) {
  const sc = getActiveScene();
  if (!sc || !Array.isArray(sc.bgVisualStates) || !sc.bgVisualStates[idx]) return;
  sc.bgVisualStates[idx][field] = value;
  saveProject();
  renderSceneVisualStatesPanel();
  renderEditorCanvas();
}

function uploadSceneBgVisualStateImage(idx, evt) {
  const file = evt?.target?.files?.[0];
  const sc = getActiveScene();
  if (!file || !sc || !Array.isArray(sc.bgVisualStates) || !sc.bgVisualStates[idx]) return;
  const reader = new FileReader();
  reader.onload = () => {
    sc.bgVisualStates[idx].bgPreset = 'custom';
    sc.bgVisualStates[idx].bgDataUrl = reader.result;
    saveProject();
    renderSceneVisualStatesPanel();
    renderEditorCanvas();
    showToast('🖼 Image d\'état conditionnel importée !');
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function deleteSceneBgVisualState(idx) {
  const sc = getActiveScene();
  if (!sc || !Array.isArray(sc.bgVisualStates)) return;
  sc.bgVisualStates.splice(idx, 1);
  saveProject();
  renderSceneVisualStatesPanel();
  renderEditorCanvas();
}

// =========================================================================
// HOTSPOT CONDITIONAL VISUAL STATES (INSIDE RIGHT INSPECTOR)
// =========================================================================

function renderHotspotVisualStatesHtml(h) {
  const states = Array.isArray(h.visualStates) ? h.visualStates : [];
  const previewFlags = getEditorPreviewFlags();
  const resolved = resolveHotspotVisual(h, previewFlags);
  const iconOptionsFor = (sel) => `<option value="">(Aucune)</option>` + Object.entries(ITEM_ICONS).map(([k, v]) =>
    `<option value="${k}" ${sel === k ? 'selected' : ''}>${v}</option>`
  ).join('');

  const cardsHtml = states.map((st, idx) => {
    const isActive = resolved.activeState && resolved.activeState.id === st.id;
    const mode = st.mode || 'sprite';
    return `
      <div class="bg-[var(--background)] border ${isActive ? 'border-[#10b981]' : 'border-[var(--border)]'} rounded-lg p-2 space-y-1.5 text-xs" data-hs-vstate-idx="${idx}">
        <div class="flex items-center justify-between gap-1.5">
          <div class="flex items-center gap-1 flex-1 min-w-0">
            ${isActive ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#065f46] text-[#ecfdf5] shrink-0">ACTIF</span>' : ''}
            <select onchange="updateHotspotVisualState(${idx}, 'condFlag', this.value)" class="flex-1 min-w-0 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
              ${renderVisualFlagOptions(st.condFlag)}
            </select>
          </div>
          <button type="button" onclick="deleteHotspotVisualState(${idx})" class="px-1.5 py-0.5 rounded text-[var(--error)] hover:bg-[var(--card)]" title="Supprimer cet état">✕</button>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <select onchange="updateHotspotVisualState(${idx}, 'mode', this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
            <option value="sprite" ${mode === 'sprite' ? 'selected' : ''}>🖼 Image / Sprite</option>
            <option value="icon" ${mode === 'icon' ? 'selected' : ''}>🎨 Icône pixel</option>
            <option value="hidden" ${mode === 'hidden' ? 'selected' : ''}>🙈 Masquer</option>
          </select>
          <input type="text" value="${escHtml(st.nameOverride || '')}" placeholder="Nom alternatif (opt.)" oninput="updateHotspotVisualState(${idx}, 'nameOverride', this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
        </div>

        ${mode === 'sprite' ? `
          <div class="flex items-center justify-between gap-2">
            ${st.spriteDataUrl
              ? `<img src="${st.spriteDataUrl}" alt="" class="w-9 h-9 object-contain pixelated rounded border border-[var(--border)] bg-black/30" />`
              : '<span class="text-[11px] text-[var(--muted-foreground)] italic">Aucune image</span>'}
            <label class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)]">
              🖼 ${st.spriteDataUrl ? 'Remplacer' : 'Importer image'}
              <input type="file" accept="image/*" class="hidden" onchange="uploadHotspotVisualStateImage(${idx}, event)" />
            </label>
          </div>
        ` : (mode === 'icon' ? `
          <select onchange="updateHotspotVisualState(${idx}, 'iconSprite', this.value)" class="w-full px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
            ${iconOptionsFor(st.iconSprite)}
          </select>
        ` : '<p class="text-[11px] text-[var(--muted-foreground)] italic">Cet élément disparaît et devient non cliquable quand le flag est actif.</p>')}
      </div>
    `;
  }).join('');

  return `
    <div class="pt-3 border-t border-[var(--border)] space-y-2">
      <div class="flex items-center justify-between">
        <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">🎭 États visuels par flags (${states.length})</h4>
        <button type="button" onclick="addHotspotVisualState()" class="px-2 py-0.5 rounded text-xs font-semibold bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]">+ État</button>
      </div>
      <div id="inspector-visual-states" class="space-y-2">
        ${cardsHtml || '<p class="text-[11px] text-[var(--muted-foreground)] italic">Ex : porte fermée / ouverte ou coffre vide selon un flag.</p>'}
      </div>
    </div>
  `;
}

function addHotspotVisualState() {
  const h = getSelectedHotspot();
  if (!h) return;
  if (!Array.isArray(h.visualStates)) h.visualStates = [];
  const firstFlag = Object.keys(project.flags || {})[0] || '';
  h.visualStates.push({
    id: uid('hvs'),
    condFlag: firstFlag,
    mode: 'sprite',
    spriteDataUrl: null,
    iconSprite: '',
    nameOverride: ''
  });
  saveProject();
  renderInspector();
  renderEditorCanvas();
}

function updateHotspotVisualState(idx, field, value) {
  const h = getSelectedHotspot();
  if (!h || !Array.isArray(h.visualStates) || !h.visualStates[idx]) return;
  h.visualStates[idx][field] = value;
  saveProject();
  if (field !== 'nameOverride') renderInspector();
  renderEditorCanvas();
}

function uploadHotspotVisualStateImage(idx, evt) {
  const file = evt?.target?.files?.[0];
  const h = getSelectedHotspot();
  if (!file || !h || !Array.isArray(h.visualStates) || !h.visualStates[idx]) return;
  const reader = new FileReader();
  reader.onload = () => {
    h.visualStates[idx].mode = 'sprite';
    h.visualStates[idx].spriteDataUrl = reader.result;
    saveProject();
    renderInspector();
    renderEditorCanvas();
    showToast('🖼 Sprite conditionnel chargé !');
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function deleteHotspotVisualState(idx) {
  const h = getSelectedHotspot();
  if (!h || !Array.isArray(h.visualStates)) return;
  h.visualStates.splice(idx, 1);
  saveProject();
  renderInspector();
  renderEditorCanvas();
}
