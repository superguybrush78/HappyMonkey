/**
 * HappyMonkey — Onglet Inventaire et combinaisons.
 * Fichier : js/editor/inventory.js
 */

function buildItemIconPrompt(idx) {
  const it = project.items[idx];
  if (!it) return '';
  const lang = typeof getPromptLang === 'function' ? getPromptLang() : 'en';
  const imported = (it.imagePrompt || '').trim();
  let base = imported;
  if (!base) {
    const parts = [it.name || (lang === 'fr' ? 'Objet d\'aventure' : 'Adventure item')];
    if (it.happyCategory) parts.push(`(${it.happyCategory})`);
    if (it.description && it.description.trim()) parts.push(it.description.trim());
    base = parts.join(' — ');
  }
  return buildAdaptedPointClickPrompt('item_icon', base, it.name || 'Item', { lang });
}

function copyItemIconPrompt(idx) {
  const it = project.items[idx];
  if (!it) return;
  const txt = buildItemIconPrompt(idx);
  const prev = document.getElementById(`item-prompt-preview-${idx}`);
  if (prev) prev.value = txt;
  const langTag = (typeof getPromptLang === 'function' ? getPromptLang() : 'en').toUpperCase();
  const engNames = { nanobanana: 'Nano Banana', midjourney: 'Midjourney', flux: 'Flux' };
  const engTag = engNames[typeof getPromptEngine === 'function' ? getPromptEngine() : 'nanobanana'] || 'Nano Banana';
  copyTextWithFeedback(txt, `📋 Prompt Icône Inventaire « ${it.name} » (${engTag} · ${langTag}) copié !`);
}

function refreshItemPromptPreviews() {
  (project.items || []).forEach((it, idx) => {
    const prev = document.getElementById(`item-prompt-preview-${idx}`);
    if (prev && typeof buildItemIconPrompt === 'function') {
      prev.value = buildItemIconPrompt(idx);
    }
    const badge = document.getElementById(`item-prompt-badge-${idx}`);
    if (badge) {
      const hasHs = !!(it.imagePrompt && it.imagePrompt.trim());
      badge.textContent = hasHs ? '✨ HappyScenar' : 'Auto';
      badge.className = hasHs
        ? 'text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--primary)] border border-[var(--primary)]'
        : 'text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)]';
    }
  });
}

function renderItemsTab() {
  const list = document.getElementById('items-editor-list');
  list.innerHTML = project.items.map((it, idx) => {
    const iconUrl = renderItemIconDataUrl(it.icon, it.customIcon);
    const iconOpts = Object.entries(ITEM_ICONS).map(([k, v]) =>
      `<option value="${k}" ${it.icon === k ? 'selected' : ''}>${v}</option>`).join('');
    const hasHsPrompt = !!(it.imagePrompt && it.imagePrompt.trim());
    const compiledPrompt = typeof buildItemIconPrompt === 'function' ? buildItemIconPrompt(idx) : '';
    return `
      <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-3 flex flex-col sm:flex-row gap-3 items-start text-xs">
        <div class="w-12 h-12 rounded bg-[#0c0a17] border border-[var(--border)] flex items-center justify-center shrink-0">
          <img src="${iconUrl}" alt="${escHtml(it.name)}" class="w-9 h-9 pixelated" />
        </div>
        <div class="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
          <input type="text" value="${escHtml(it.name)}" placeholder="Nom de l'objet" oninput="updateItem(${idx},'name',this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-semibold" />
          <div class="flex gap-1">
            <select onchange="updateItem(${idx},'icon',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${iconOpts}</select>
            <label class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer" title="Importer icône">
              🖼
              <input type="file" accept="image/*" class="hidden" onchange="uploadItemIcon(${idx}, event)" />
            </label>
          </div>
          <input type="text" value="${escHtml(it.description || '')}" placeholder="Description (quand on regarde l'objet)" oninput="updateItem(${idx},'description',this.value)" class="sm:col-span-2 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
          <div class="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
            <label class="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" ${it.startOwned ? 'checked' : ''} onchange="updateItem(${idx},'startOwned',this.checked)" class="accent-[var(--primary)]" />
              <span class="text-[var(--muted-foreground)]">Dans l'inventaire dès le début</span>
            </label>
            <div class="flex items-center gap-2">
              <button type="button" onclick="copyItemIconPrompt(${idx})" class="item-copy-prompt-btn px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--primary)] text-[var(--foreground)] font-semibold text-[11px] hover:opacity-90" title="Copie le prompt IA d'icône d'inventaire (objet isolé sur fond uni/transparent)">
                📋 Prompt Icône Inventaire
              </button>
              <button type="button" onclick="deleteItem(${idx})" class="text-[var(--error)] hover:underline">Supprimer</button>
            </div>
          </div>
          <details class="sm:col-span-2 border-t border-[var(--border)] pt-1.5 text-[11px]">
            <summary class="cursor-pointer select-none flex items-center justify-between gap-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
              <span>✨ Prompt IA Icône (base HappyScenar &amp; aperçu calibré)</span>
              <span id="item-prompt-badge-${idx}" class="${hasHsPrompt ? 'text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--primary)] border border-[var(--primary)]' : 'text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)]'}">${hasHsPrompt ? '✨ HappyScenar' : 'Auto'}</span>
            </summary>
            <div class="mt-1.5 space-y-1.5">
              <textarea rows="2" placeholder="Prompt HappyScenar de l'objet (réutilisé automatiquement si présent, sinon généré depuis le nom et la description)..." oninput="updateItem(${idx},'imagePrompt',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-mono text-[11px]">${escHtml(it.imagePrompt || '')}</textarea>
              <textarea id="item-prompt-preview-${idx}" rows="2" readonly class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] font-mono text-[11px] select-all">${escHtml(compiledPrompt)}</textarea>
            </div>
          </details>
        </div>
      </div>`;
  }).join('');

  const cList = document.getElementById('combos-editor-list');
  const itemOpts = (sel, allowEmpty) =>
    (allowEmpty ? `<option value="">(Aucun nouvel objet)</option>` : '') +
    project.items.map(it => `<option value="${it.id}" ${sel === it.id ? 'selected' : ''}>${escHtml(it.name)}</option>`).join('');

  cList.innerHTML = (project.combinations || []).map((cb, idx) => `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-3 space-y-2 text-xs">
      <div class="flex items-center gap-1.5">
        <select onchange="updateCombo(${idx},'itemA',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts(cb.itemA, false)}</select>
        <span class="font-bold">+</span>
        <select onchange="updateCombo(${idx},'itemB',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts(cb.itemB, false)}</select>
        <button type="button" onclick="deleteCombo(${idx})" class="px-1.5 text-[var(--error)]">✕</button>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label class="flex flex-col gap-0.5">
          <span class="text-[var(--muted-foreground)]">Crée l'objet</span>
          <select onchange="updateCombo(${idx},'resultItem',this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts(cb.resultItem, true)}</select>
        </label>
        <label class="flex items-center gap-1.5 pt-4 cursor-pointer">
          <input type="checkbox" ${cb.consume ? 'checked' : ''} onchange="updateCombo(${idx},'consume',this.checked)" class="accent-[var(--primary)]" />
          <span>Consommer A &amp; B</span>
        </label>
      </div>
      <input type="text" value="${escHtml(cb.reply || '')}" placeholder="Réplique du héros..." oninput="updateCombo(${idx},'reply',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
    </div>
  `).join('') || '<p class="text-xs text-[var(--muted-foreground)] italic">Aucune recette de combinaison.</p>';

  if (typeof syncPromptControlBars === 'function') syncPromptControlBars();
}

function addNewItem() {
  project.items.push({
    id: uid('item'),
    name: 'Nouvel Objet',
    icon: 'gem',
    description: "Un objet mystérieux.",
    startOwned: false,
    imagePrompt: '',
    videoPrompt: ''
  });
  saveProject();
  renderItemsTab();
}

function updateItem(idx, field, val) {
  project.items[idx][field] = val;
  if (field === 'icon') project.items[idx].customIcon = '';
  saveProject();
  if (field === 'icon') {
    renderItemsTab();
  } else if (field === 'name' || field === 'description' || field === 'imagePrompt') {
    refreshItemPromptPreviews();
  }
}

function uploadItemIcon(idx, evt) {
  const f = evt.target.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    project.items[idx].customIcon = r.result;
    saveProject();
    renderItemsTab();
  };
  r.readAsDataURL(f);
}

function deleteItem(idx) {
  project.items.splice(idx, 1);
  saveProject();
  renderItemsTab();
}

function addNewCombination() {
  if (project.items.length < 2) {
    showToast('Créez au moins 2 objets pour faire une combinaison.');
    return;
  }
  project.combinations.push({
    id: uid('combo'),
    itemA: project.items[0].id,
    itemB: project.items[1].id,
    resultItem: '',
    consume: false,
    flag: '',
    reply: 'Génial, ça fonctionne ensemble !'
  });
  saveProject();
  renderItemsTab();
}

function updateCombo(idx, field, val) {
  project.combinations[idx][field] = val;
  saveProject();
}

function deleteCombo(idx) {
  project.combinations.splice(idx, 1);
  saveProject();
  renderItemsTab();
}
