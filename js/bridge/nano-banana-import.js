/**
 * HappyMonkey - Import visuel des images Nano Banana.
 * Fichier : js/bridge/nano-banana-import.js
 *
 * Les noms Gemini_Generated_Image (n).png, .jpg ou .jpeg ne sont jamais utilisés
 * pour déduire la destination. L'utilisateur associe chaque vignette à une cible.
 * Les noms explicites l301.png, i401.jpg, c201_portrait.jpeg et c201_8x11.png
 * sont reconnus automatiquement lorsqu'ils sont présents.
 */

const NANO_BANANA_SHEET_CYCLES = [
  'idle', 'walk_down', 'walk_left', 'walk_right', 'walk_up', 'talk',
  'action', 'pickup_low', 'look', 'react', 'boredom'
];

const NANO_BANANA_TYPE_LABELS = {
  scene: 'Décor de scène',
  item: 'Icône d’objet',
  portrait: 'Portrait de personnage',
  sprite: 'Sprite simple de PNJ (désactive l’animation)',
  sheet8x11: 'Spritesheet 8×11 (11 cycles)'
};

let nanoBananaImportState = {
  items: [],
  nextId: 1,
  busy: false,
  storageMode: typeof window.showDirectoryPicker === 'function' ? 'files' : 'data',
  directoryHandle: null,
  directoryName: '',
  report: '',
  reportIsError: false
};

let nanoBananaPreviewState = {
  itemId: null,
  scale: 1,
  fitScale: 1
};

function nbClearItems() {
  closeNbPreview();
  nanoBananaImportState.items.forEach(item => {
    if (item.url) URL.revokeObjectURL(item.url);
  });
  nanoBananaImportState.items = [];
  nanoBananaImportState.nextId = 1;
}

function openNanoBananaImportModal() {
  nbClearItems();
  nanoBananaImportState.report = '';
  nanoBananaImportState.reportIsError = false;
  closeHappySuiteModal();
  nbRenderImportModal();
  document.getElementById('nano-banana-import-modal')?.classList.remove('hidden');
}

function closeNanoBananaImportModal() {
  if (nanoBananaImportState.busy) {
    showToast('Import en cours, veuillez patienter.');
    return;
  }
  document.getElementById('nano-banana-import-modal')?.classList.add('hidden');
  nbClearItems();
  nanoBananaImportState.report = '';
}

function nbPreviewItem(id) {
  const item = nanoBananaImportState.items.find(entry => entry.id === id);
  const modal = document.getElementById('nb-preview-modal');
  const image = document.getElementById('nb-preview-image');
  if (!item || !modal || !image) return;

  nanoBananaPreviewState.itemId = id;
  nanoBananaPreviewState.scale = 1;
  nanoBananaPreviewState.fitScale = 1;

  const title = document.getElementById('nb-preview-title');
  const meta = document.getElementById('nb-preview-meta');
  const selectedTarget = nbTargetsForType(item.type).find(target => target.value === item.target);
  const typeLabel = NANO_BANANA_TYPE_LABELS[item.type] || 'Type à choisir';
  const dimensions = item.width && item.height ? `${item.width}×${item.height} px` : 'Dimensions en cours de lecture';
  if (title) title.textContent = item.name;
  if (meta) meta.textContent = `${dimensions} · ${typeLabel}${selectedTarget ? ` · Cible : ${selectedTarget.label}` : ''}`;

  modal.classList.remove('hidden');
  image.onload = () => nbFitPreview();
  image.src = item.url;
  if (image.complete && image.naturalWidth) nbFitPreview();
}

function closeNbPreview() {
  document.getElementById('nb-preview-modal')?.classList.add('hidden');
  const image = document.getElementById('nb-preview-image');
  if (image) {
    image.onload = null;
    image.removeAttribute('src');
    image.removeAttribute('style');
  }
  nanoBananaPreviewState.itemId = null;
}

function nbFitPreview() {
  const image = document.getElementById('nb-preview-image');
  const viewport = document.getElementById('nb-preview-viewport');
  if (!image?.naturalWidth || !image.naturalHeight || !viewport) return;
  const availableWidth = Math.max(160, viewport.clientWidth - 32);
  const availableHeight = Math.max(160, viewport.clientHeight - 32);
  const fitScale = Math.min(availableWidth / image.naturalWidth, availableHeight / image.naturalHeight, 4);
  nanoBananaPreviewState.fitScale = fitScale;
  nanoBananaPreviewState.scale = fitScale;
  nbApplyPreviewZoom();
}

function nbZoomPreview(delta) {
  if (!nanoBananaPreviewState.itemId) return;
  nanoBananaPreviewState.scale = Math.min(8, Math.max(0.05, nanoBananaPreviewState.scale + delta));
  nbApplyPreviewZoom();
}

function nbApplyPreviewZoom() {
  const image = document.getElementById('nb-preview-image');
  const label = document.getElementById('nb-preview-zoom');
  if (!image?.naturalWidth) return;
  const scale = nanoBananaPreviewState.scale;
  image.style.width = `${Math.max(1, Math.round(image.naturalWidth * scale))}px`;
  image.style.height = 'auto';
  if (label) label.textContent = `${Math.round(scale * 100)} %`;
}

function nbSetStorageMode(mode) {
  if (nanoBananaImportState.busy) return;
  if (mode === 'files' && typeof window.showDirectoryPicker !== 'function') {
    showToast('Le mode fichiers nécessite Chrome ou Edge avec File System Access API.');
    mode = 'data';
  }
  nanoBananaImportState.storageMode = mode === 'files' ? 'files' : 'data';
  nbRenderImportModal();
}

async function nbChooseDirectory(internalCall) {
  if (nanoBananaImportState.busy && !internalCall) return null;
  if (typeof window.showDirectoryPicker !== 'function') {
    nbSetReport('Le sélecteur de dossier n’est pas disponible dans ce navigateur. Utilisez le mode « Images intégrées » ou ouvrez HappyMonkey dans Chrome / Edge.', true);
    nbRenderImportModal();
    return null;
  }
  try {
    const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
    // Le dossier racine doit être HappyMonkey, pas seulement assets ou Downloads.
    await handle.getFileHandle('index.html', { create: false });
    if (typeof handle.queryPermission === 'function') {
      let permission = await handle.queryPermission({ mode: 'readwrite' });
      if (permission !== 'granted' && typeof handle.requestPermission === 'function') {
        permission = await handle.requestPermission({ mode: 'readwrite' });
      }
      if (permission !== 'granted') throw new Error('Permission d’écriture refusée.');
    }
    nanoBananaImportState.directoryHandle = handle;
    nanoBananaImportState.directoryName = handle.name;
    nbSetReport(`Dossier sélectionné : ${handle.name}. Les images seront écrites dans assets/generated.`, false);
    nbRenderImportModal();
    return handle;
  } catch (err) {
    if (err?.name !== 'AbortError') {
      nanoBananaImportState.directoryHandle = null;
      nanoBananaImportState.directoryName = '';
    }
    const message = err?.name === 'AbortError'
      ? 'Sélection du dossier annulée.'
      : `Dossier invalide ou inaccessible : ${err.message || err}. Choisissez la racine HappyMonkey contenant index.html.`;
    nbSetReport(message, true);
    nbRenderImportModal();
    return null;
  }
}

function nbSetReport(message, isError) {
  nanoBananaImportState.report = String(message || '');
  nanoBananaImportState.reportIsError = Boolean(isError);
}

function nbInferMapping(item) {
  const name = item.name.toLowerCase();
  const findChar = id => nbCharacterTargets(true).find(target => String(target.charId) === String(id));

  let match = name.match(/c(\d{3})[_ .-]*(?:8x11|8×11|sheet)/i);
  if (match) {
    const target = findChar(match[1]);
    if (target && target.hotspots.length + (target.hero ? 1 : 0) > 0) {
      item.type = 'sheet8x11';
      item.target = target.key;
      return;
    }
  }

  match = name.match(/c(\d{3})[_ .-]*(?:portrait|avatar)/i) || name.match(/(?:^|[^a-z0-9])c(\d{3})(?:[^0-9]|$)/i);
  if (match) {
    const target = findChar(match[1]);
    if (target) {
      item.type = 'portrait';
      item.target = target.key;
      return;
    }
  }

  match = name.match(/(?:^|[^a-z0-9])l(\d{3})(?:[^0-9]|$)/i);
  if (match) {
    const scene = (project.scenes || []).find(sc => String(sc.happyLocId) === String(match[1]));
    if (scene) {
      item.type = 'scene';
      item.target = scene.id;
      return;
    }
  }

  match = name.match(/(?:^|[^a-z0-9])i(\d{3})(?:[^0-9]|$)/i);
  if (match) {
    const itemTarget = (project.items || []).find(it => String(it.happyItemId) === String(match[1]));
    if (itemTarget) {
      item.type = 'item';
      item.target = itemTarget.id;
    }
  }
}

function nbImageExtension(file) {
  const name = String(file?.name || '');
  const mime = String(file?.type || '').toLowerCase();
  if (/\.png$/i.test(name)) return 'png';
  if (/\.jpeg$/i.test(name)) return 'jpeg';
  if (/\.jpg$/i.test(name)) return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg';
  return '';
}

function nbImageMimeType(file) {
  const extension = nbImageExtension(file);
  return extension === 'png' ? 'image/png' : extension ? 'image/jpeg' : '';
}

function nbHandleFiles(evt) {
  if (nanoBananaImportState.busy) {
    evt.target.value = '';
    showToast('Import en cours, sélection de fichiers verrouillée.');
    return;
  }
  const selected = Array.from(evt?.target?.files || []);
  const files = selected.filter(file => Boolean(nbImageExtension(file)));
  const rejected = selected.length - files.length;
  files.forEach(file => {
    const item = {
      id: nanoBananaImportState.nextId++,
      file,
      name: file.name,
      url: URL.createObjectURL(file),
      width: 0,
      height: 0,
      type: '',
      target: '',
      replace: false
    };
    nbInferMapping(item);
    nanoBananaImportState.items.push(item);

    const img = new Image();
    img.onload = () => {
      item.width = img.naturalWidth;
      item.height = img.naturalHeight;
      nbRenderImportRows();
    };
    img.onerror = () => {
      item.width = 0;
      item.height = 0;
      nbRenderImportRows();
    };
    img.src = item.url;
  });
  evt.target.value = '';
  nbSetReport(files.length
    ? `${files.length} image(s) PNG ou JPEG chargée(s). Associez chaque vignette à une destination. Les fichiers non associés seront ignorés.${rejected ? ` ${rejected} fichier(s) non pris en charge écarté(s).` : ''}`
    : `Aucune image PNG ou JPEG sélectionnée.${rejected ? ` ${rejected} fichier(s) non pris en charge écarté(s).` : ''}`, false);
  nbRenderImportModal();
}

function nbRemoveItem(id) {
  if (nanoBananaImportState.busy) return;
  const index = nanoBananaImportState.items.findIndex(item => item.id === id);
  if (index < 0) return;
  if (nanoBananaPreviewState.itemId === id) closeNbPreview();
  const item = nanoBananaImportState.items[index];
  if (item.url) URL.revokeObjectURL(item.url);
  nanoBananaImportState.items.splice(index, 1);
  nbRenderImportModal();
}

function nbSetItemType(id, type) {
  if (nanoBananaImportState.busy) return;
  const item = nanoBananaImportState.items.find(entry => entry.id === id);
  if (!item) return;
  item.type = type;
  item.target = '';
  item.replace = false;
  nbRenderImportModal();
}

function nbSetItemTarget(id, target) {
  if (nanoBananaImportState.busy) return;
  const item = nanoBananaImportState.items.find(entry => entry.id === id);
  if (!item) return;
  item.target = target;
  item.replace = false;
  nbRenderImportModal();
}

function nbSetItemReplace(id, checked) {
  if (nanoBananaImportState.busy) return;
  const item = nanoBananaImportState.items.find(entry => entry.id === id);
  if (!item) return;
  item.replace = Boolean(checked);
  nbRenderImportRows();
}

function nbCharacterTargets(includeDialogueOnly) {
  const targets = [];
  const coveredDialogueIds = new Set();

  if (project.hero) {
    targets.push({
      key: 'hero',
      charId: project.hero.happyCharId ?? null,
      label: `Héros - ${project.hero.name || 'Sans nom'}${project.hero.happyCharId != null ? ` (c${project.hero.happyCharId})` : ''}`,
      hero: true,
      hotspots: [],
      dialogueIds: []
    });
  }

  const groups = new Map();
  (project.scenes || []).forEach(scene => {
    (scene.hotspots || []).filter(hotspot => hotspot.type === 'npc').forEach(npc => {
      const key = npc.happyCharId != null
        ? `char:${npc.happyCharId}`
        : `npc:${scene.id}:${npc.id}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          charId: npc.happyCharId ?? null,
          label: `${npc.name || 'PNJ'}${npc.happyCharId != null ? ` (c${npc.happyCharId})` : ''}`,
          hero: false,
          hotspots: [],
          dialogueIds: []
        });
      }
      const group = groups.get(key);
      group.hotspots.push({ sceneId: scene.id, hotspotId: npc.id });
      if (npc.dialogueId && !group.dialogueIds.includes(npc.dialogueId)) {
        group.dialogueIds.push(npc.dialogueId);
        coveredDialogueIds.add(npc.dialogueId);
      }
    });
  });
  targets.push(...groups.values());

  if (includeDialogueOnly) {
    (project.dialogues || []).forEach(dialogue => {
      if (coveredDialogueIds.has(dialogue.id)) return;
      targets.push({
        key: `dialogue:${dialogue.id}`,
        charId: null,
        label: `Dialogue seul - ${dialogue.speakerName || dialogue.name || dialogue.id}`,
        hero: false,
        hotspots: [],
        dialogueIds: [dialogue.id]
      });
    });
  }
  return targets;
}

function nbSceneTargetLabel(scene) {
  const ids = [];
  if (scene.happyLocId != null) ids.push(`l${scene.happyLocId}`);
  if (scene.happySceneId != null) ids.push(`s${scene.happySceneId}`);
  return `${scene.name || scene.id}${ids.length ? ` (${ids.join(' · ')})` : ''}`;
}

function nbTargetsForType(type) {
  if (type === 'scene') {
    return (project.scenes || []).map(scene => ({
      value: scene.id,
      label: nbSceneTargetLabel(scene)
    }));
  }
  if (type === 'item') {
    return (project.items || []).map(item => ({
      value: item.id,
      label: `${item.name || item.id}${item.happyItemId != null ? ` (i${item.happyItemId})` : ''}`
    }));
  }
  if (type === 'portrait') {
    return nbCharacterTargets(true).map(target => ({ value: target.key, label: target.label }));
  }
  if (type === 'sprite') {
    return nbCharacterTargets(false)
      .filter(target => !target.hero && target.hotspots.length > 0)
      .map(target => ({ value: target.key, label: target.label }));
  }
  if (type === 'sheet8x11') {
    return nbCharacterTargets(false)
      .filter(target => target.hero || target.hotspots.length > 0)
      .map(target => ({ value: target.key, label: target.label }));
  }
  return [];
}

function nbResolveCharacterTarget(key, includeDialogueOnly) {
  return nbCharacterTargets(includeDialogueOnly).find(target => target.key === key) || null;
}

function nbForEachCharacterObject(target, callback) {
  if (!target) return;
  if (target.hero && project.hero) callback(project.hero);
  (target.hotspots || []).forEach(ref => {
    const scene = (project.scenes || []).find(sc => sc.id === ref.sceneId);
    const hotspot = (scene?.hotspots || []).find(h => h.id === ref.hotspotId);
    if (hotspot) callback(hotspot);
  });
}

function nbTargetHasMedia(item) {
  if (!item.type || !item.target) return false;
  if (item.type === 'scene') {
    const scene = (project.scenes || []).find(sc => sc.id === item.target);
    return Boolean(scene?.bgDataUrl);
  }
  if (item.type === 'item') {
    const target = (project.items || []).find(it => it.id === item.target);
    if (target?.customIcon) return true;
    return (project.scenes || []).some(scene => (scene.hotspots || []).some(hotspot =>
      (hotspot.interactions || []).some(rule => (rule.actions || []).some(action =>
        action.type === 'give_item' && action.target === item.target && hotspot.spriteDataUrl))
    ));
  }
  const target = nbResolveCharacterTarget(item.target, item.type === 'portrait');
  if (!target) return false;
  if (item.type === 'portrait') {
    if (target.hero && project.hero?.portraitUrl) return true;
    let found = false;
    nbForEachCharacterObject(target, npc => { if (npc.happyPortraitUrl || npc.spriteDataUrl) found = true; });
    return found || target.dialogueIds.some(id => Boolean((project.dialogues || []).find(d => d.id === id)?.portraitUrl));
  }
  if (item.type === 'sprite') {
    let found = false;
    nbForEachCharacterObject(target, npc => {
      if (npc.spriteDataUrl || (typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(npc))) found = true;
    });
    return found;
  }
  if (item.type === 'sheet8x11') {
    let found = false;
    nbForEachCharacterObject(target, character => {
      const cycles = character.spriteAnim?.cycles || {};
      if (NANO_BANANA_SHEET_CYCLES.some(id => (cycles[id]?.frames || []).length > 0)) found = true;
    });
    return found;
  }
  return false;
}

function nbRenderStorage() {
  const select = document.getElementById('nb-storage-mode');
  if (select) {
    select.value = nanoBananaImportState.storageMode;
    const fileOption = select.querySelector('option[value="files"]');
    if (fileOption) fileOption.disabled = typeof window.showDirectoryPicker !== 'function';
  }
  const status = document.getElementById('nb-directory-status');
  if (!status) return;
  if (nanoBananaImportState.storageMode === 'data') {
    status.textContent = 'Mode intégré : les images sont stockées dans le projet. Le quota localStorage peut être atteint avec plusieurs spritesheets.';
  } else if (nanoBananaImportState.directoryHandle) {
    status.textContent = `Dossier choisi : ${nanoBananaImportState.directoryName}. Destination : assets/generated.`;
  } else {
    status.textContent = 'Choisissez la racine HappyMonkey contenant index.html. Ce choix est demandé une fois par session.';
  }
}

function nbRenderImportRows() {
  const rows = document.getElementById('nb-import-rows');
  const summary = document.getElementById('nb-import-summary');
  const report = document.getElementById('nb-import-report');
  const importButton = document.getElementById('nb-import-button');
  if (!rows) return;

  const mapped = nanoBananaImportState.items.filter(item => item.type && item.target);
  const ignored = nanoBananaImportState.items.length - mapped.length;
  const replacing = mapped.filter(item => item.replace).length;
  if (summary) {
    summary.textContent = nanoBananaImportState.items.length
      ? `${mapped.length} associée(s) · ${ignored} ignorée(s) · ${replacing} remplacement(s) autorisé(s)`
      : 'Sélectionnez une ou plusieurs images PNG ou JPEG téléchargées depuis Nano Banana.';
  }
  if (importButton) {
    importButton.disabled = nanoBananaImportState.busy || mapped.length === 0;
    importButton.classList.toggle('opacity-50', importButton.disabled);
    importButton.textContent = nanoBananaImportState.busy
      ? '⏳ Import en cours...'
      : (mapped.length ? `✓ Importer ${mapped.length} image${mapped.length > 1 ? 's' : ''}` : '✓ Importer');
  }
  if (report) {
    report.textContent = nanoBananaImportState.report;
    report.className = `rounded-lg border px-3 py-2 text-xs leading-relaxed ${nanoBananaImportState.reportIsError ? 'border-[var(--error)] text-[var(--error)]' : 'border-[var(--border)] text-[var(--foreground)]'} ${nanoBananaImportState.report ? '' : 'hidden'}`;
  }

  if (!nanoBananaImportState.items.length) {
    rows.innerHTML = '<div class="text-center py-8 px-4 text-sm leading-relaxed text-[var(--foreground)] border border-dashed border-[var(--border)] rounded-lg">Les noms Gemini_Generated_Image (3).png, .jpg ou .jpeg sont acceptés.<br>Le numéro entre parenthèses ne sert jamais à identifier la cible.</div>';
    return;
  }

  rows.innerHTML = nanoBananaImportState.items.map(item => {
    const targets = nbTargetsForType(item.type);
    const selectedTarget = targets.find(target => target.value === item.target);
    const hasMedia = nbTargetHasMedia(item);
    const typeOptions = Object.entries(NANO_BANANA_TYPE_LABELS).map(([value, label]) =>
      `<option value="${value}" ${item.type === value ? 'selected' : ''}>${escHtml(label)}</option>`
    ).join('');
    const targetOptions = targets.map(target =>
      `<option value="${escHtml(target.value)}" ${item.target === target.value ? 'selected' : ''}>${escHtml(target.label)}</option>`
    ).join('');
    return `
      <div class="bg-[var(--background)] border ${hasMedia ? 'border-[var(--warning)]' : 'border-[var(--border)]'} rounded-xl p-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div class="lg:col-span-4 min-w-0">
          <button type="button" onclick="nbPreviewItem(${item.id})" class="group relative block w-full h-56 rounded-lg overflow-hidden bg-[#0c111d] border border-[var(--border)] cursor-zoom-in" title="Agrandir ${escHtml(item.name)}" aria-label="Agrandir ${escHtml(item.name)}">
            <img src="${escHtml(item.url)}" alt="Aperçu de ${escHtml(item.name)}" class="w-full h-full object-contain p-2" />
            <span class="pointer-events-none absolute bottom-2 right-2 px-2 py-1 rounded bg-black/80 text-white text-xs font-semibold">🔍 Agrandir</span>
          </button>
          <div class="mt-2 font-mono text-xs font-bold leading-relaxed break-all" title="${escHtml(item.name)}">${escHtml(item.name)}</div>
          <div class="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">${item.width && item.height ? `${item.width}×${item.height} px` : 'Lecture...'} · Cliquez sur le visuel pour zoomer</div>
        </div>
        <div class="lg:col-span-5 flex flex-col gap-3 min-w-0">
          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-bold uppercase tracking-wide text-[var(--foreground)]">1. Type d’image</span>
            <select onchange="nbSetItemType(${item.id}, this.value)" class="w-full px-3 py-2 text-sm rounded bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)]">
              <option value="">Ignorer cette image</option>
              ${typeOptions}
            </select>
          </label>
          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-bold uppercase tracking-wide text-[var(--foreground)]">2. Destination dans le projet</span>
            <select onchange="nbSetItemTarget(${item.id}, this.value)" ${item.type ? '' : 'disabled'} class="w-full px-3 py-2 text-sm rounded bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] disabled:opacity-50">
              <option value="">Choisir une cible...</option>
              ${targetOptions}
            </select>
            <span class="text-xs leading-relaxed break-words ${item.target ? 'text-[var(--foreground)] font-semibold' : 'text-[var(--muted-foreground)]'}">${selectedTarget ? `Cible : ${escHtml(selectedTarget.label)}` : 'Le titre complet de la cible apparaîtra ici.'}</span>
          </label>
        </div>
        <div class="lg:col-span-3 flex flex-col gap-3 text-sm min-w-0">
          <div class="text-xs font-bold uppercase tracking-wide text-[var(--foreground)]">Actions</div>
          <label class="flex items-start gap-2 cursor-pointer ${hasMedia ? 'text-[var(--warning)] font-semibold' : 'text-[var(--foreground)]'}" title="${hasMedia ? 'Cette cible contient déjà une image' : 'À cocher aussi si le fichier existe déjà dans assets'}">
            <input type="checkbox" ${item.replace ? 'checked' : ''} onchange="nbSetItemReplace(${item.id}, this.checked)" class="mt-1 accent-[var(--primary)] shrink-0" />
            <span class="leading-relaxed">Remplacer${hasMedia ? ' (déjà présent)' : ''}<span class="block text-xs font-normal text-[var(--muted-foreground)]">${hasMedia ? 'La cible contient déjà un visuel.' : 'À cocher si le fichier existe déjà.'}</span></span>
          </label>
          <button type="button" onclick="nbRemoveItem(${item.id})" class="px-3 py-2 rounded border border-[var(--error)] text-[var(--error)] text-sm font-semibold hover:opacity-80">Retirer de la liste</button>
        </div>
      </div>`;
  }).join('');
}

function nbRenderImportModal() {
  nbRenderStorage();
  nbRenderImportRows();
}

function nbClearImport() {
  if (nanoBananaImportState.busy) return;
  nbClearItems();
  nbSetReport('', false);
  nbRenderImportModal();
}

function nbReadFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const mime = nbImageMimeType(file);
      const comma = result.indexOf(',');
      resolve(mime && comma >= 0 ? `data:${mime};base64,${result.slice(comma + 1)}` : result);
    };
    reader.onerror = () => reject(new Error(`Lecture impossible : ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function nbLoadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image illisible ou format non pris en charge.'));
    img.src = url;
  });
}

function nbDataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const mime = parts[0].match(/data:([^;]+)/)?.[1] || 'image/png';
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function nbWriteAsset(path, blob, overwrite) {
  const root = nanoBananaImportState.directoryHandle;
  if (!root) throw new Error('Aucun dossier HappyMonkey sélectionné.');
  const parts = path.split('/');
  const filename = parts.pop();
  let directory = root;
  for (const part of parts) {
    directory = await directory.getDirectoryHandle(part, { create: true });
  }

  let exists = false;
  try {
    const existing = await directory.getFileHandle(filename, { create: false });
    await existing.getFile();
    exists = true;
  } catch (err) { /* fichier absent */ }
  if (exists && !overwrite) {
    throw new Error(`Le fichier ${path} existe déjà. Cochez « Remplacer » sur la ligne concernée ou choisissez une autre cible.`);
  }

  const handle = await directory.getFileHandle(filename, { create: true });
  const writable = await handle.createWritable();
  await writable.write(blob);
  await writable.close();
}

function nbSanitizeFilePart(value) {
  return String(value || 'asset')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'asset';
}

function nbAssetStem(item) {
  if (item.type === 'scene') {
    const scene = (project.scenes || []).find(sc => sc.id === item.target);
    return `l${scene?.happyLocId ?? nbSanitizeFilePart(scene?.id)}`;
  }
  if (item.type === 'item') {
    const target = (project.items || []).find(it => it.id === item.target);
    return `i${target?.happyItemId ?? nbSanitizeFilePart(target?.id)}`;
  }
  const target = nbResolveCharacterTarget(item.target, item.type === 'portrait');
  return `c${target?.charId ?? nbSanitizeFilePart(target?.key || item.target)}`;
}

function nbSingleAssetPath(item) {
  const stem = nbAssetStem(item);
  const extension = nbImageExtension(item.file);
  if (!extension) throw new Error(`Format non pris en charge : ${item.name}. Utilisez un PNG ou un JPEG.`);
  if (item.type === 'scene') return `assets/generated/scenes/${stem}.${extension}`;
  if (item.type === 'item') return `assets/generated/items/${stem}.${extension}`;
  if (item.type === 'portrait') return `assets/generated/portraits/${stem}.${extension}`;
  return `assets/generated/sprites/${stem}_static.${extension}`;
}

async function nbPrepareReference(item, path) {
  if (nanoBananaImportState.storageMode === 'files') {
    await nbWriteAsset(path, item.file, item.replace);
    return path;
  }
  return nbReadFileAsDataURL(item.file);
}

async function nbPrepareSingleItem(item) {
  const path = nbSingleAssetPath(item);
  let apply = null;

  if (item.type === 'scene') {
    const scene = (project.scenes || []).find(sc => sc.id === item.target);
    if (!scene) throw new Error(`Scène introuvable pour ${item.name}.`);
    const ref = await nbPrepareReference(item, path);
    apply = () => {
      scene.bgPreset = 'custom';
      scene.bgDataUrl = ref;
    };
  } else if (item.type === 'item') {
    const target = (project.items || []).find(it => it.id === item.target);
    if (!target) throw new Error(`Objet introuvable pour ${item.name}.`);
    const ref = await nbPrepareReference(item, path);
    apply = () => {
      target.customIcon = ref;
      (project.scenes || []).forEach(scene => (scene.hotspots || []).forEach(hotspot => {
        const givesItem = (hotspot.interactions || []).some(rule => (rule.actions || []).some(action =>
          action.type === 'give_item' && action.target === target.id));
        if (givesItem) hotspot.spriteDataUrl = ref;
      }));
    };
  } else if (item.type === 'portrait') {
    const target = nbResolveCharacterTarget(item.target, true);
    if (!target) throw new Error(`Personnage introuvable pour ${item.name}.`);
    const ref = await nbPrepareReference(item, path);
    apply = () => {
      if (target.hero && project.hero) project.hero.portraitUrl = ref;
      nbForEachCharacterObject(target, npc => { npc.happyPortraitUrl = ref; });
      target.dialogueIds.forEach(id => {
        const dialogue = (project.dialogues || []).find(d => d.id === id);
        if (dialogue) dialogue.portraitUrl = ref;
      });
    };
  } else if (item.type === 'sprite') {
    const target = nbResolveCharacterTarget(item.target, false);
    if (!target || target.hero || !target.hotspots.length) throw new Error(`PNJ introuvable pour ${item.name}.`);
    const ref = await nbPrepareReference(item, path);
    apply = () => nbForEachCharacterObject(target, npc => {
      npc.spriteDataUrl = ref;
      if (npc.spriteAnim) npc.spriteAnim.enabled = false;
    });
  } else {
    throw new Error(`Type d’image non pris en charge : ${item.type}`);
  }
  return { apply, frames: 0, warning: '' };
}

async function nbPrepareSheetItem(item) {
  const target = nbResolveCharacterTarget(item.target, false);
  if (!target || (!target.hero && !target.hotspots.length)) {
    throw new Error(`Personnage introuvable pour ${item.name}.`);
  }
  const img = await nbLoadImage(item.url);
  if (Math.floor(img.naturalWidth / 8) < 2 || Math.floor(img.naturalHeight / 11) < 2) {
    throw new Error(`${item.name} : dimensions insuffisantes pour une sheet 8×11 (${img.naturalWidth}×${img.naturalHeight}).`);
  }
  const dimensionWarning = (img.naturalWidth % 8 !== 0 || img.naturalHeight % 11 !== 0)
    ? `${item.name} : dimensions ${img.naturalWidth}×${img.naturalHeight} non divisibles par 8×11 ; le découpeur existant ignore les quelques pixels excédentaires.`
    : '';

  const stem = nbAssetStem(item);
  const sourceExtension = nbImageExtension(item.file);
  if (!sourceExtension) throw new Error(`Format non pris en charge : ${item.name}. Utilisez un PNG ou un JPEG.`);
  const filesMode = nanoBananaImportState.storageMode === 'files';
  let sourceSheetRef = '';
  if (filesMode) {
    sourceSheetRef = `assets/generated/sprites/${stem}_8x11.${sourceExtension}`;
    await nbWriteAsset(sourceSheetRef, item.file, item.replace);
  }

  const cycles = {};
  let frameCount = 0;
  for (let row = 0; row < NANO_BANANA_SHEET_CYCLES.length; row++) {
    const cycleId = NANO_BANANA_SHEET_CYCLES[row];
    const frames = sliceSpritesheetToFrames(img, 8, 11, row, 8, null);
    if (frames.length !== 8) throw new Error(`${item.name} : découpe impossible sur la ligne ${row} (${cycleId}).`);
    if (!filesMode) {
      cycles[cycleId] = frames;
    } else {
      cycles[cycleId] = [];
      for (let frame = 0; frame < frames.length; frame++) {
        const path = `assets/generated/sprites/${stem}/${cycleId}/${String(frame).padStart(2, '0')}.png`;
        await nbWriteAsset(path, nbDataUrlToBlob(frames[frame]), item.replace);
        cycles[cycleId].push(path);
      }
    }
    frameCount += frames.length;
  }

  return {
    frames: frameCount,
    warning: dimensionWarning,
    apply: () => {
      nbForEachCharacterObject(target, character => {
        const spriteAnim = ensureSpriteAnim(character);
        NANO_BANANA_SHEET_CYCLES.forEach(cycleId => {
          spriteAnim.cycles[cycleId].frames = cycles[cycleId].slice();
        });
        spriteAnim.enabled = true;
        spriteAnim.sourceLayout = '8x11';
        if (sourceSheetRef) spriteAnim.sourceSheet = sourceSheetRef;
      });
    }
  };
}

async function nbRunImport() {
  if (nanoBananaImportState.busy) return;
  const mapped = nanoBananaImportState.items.filter(item => item.type && item.target);
  if (!mapped.length) {
    nbSetReport('Associez au moins une image à un type et à une destination.', true);
    nbRenderImportModal();
    return;
  }

  const seen = new Set();
  for (const item of mapped) {
    const key = `${item.type}:${item.target}`;
    if (seen.has(key)) {
      nbSetReport(`Deux images ciblent ${NANO_BANANA_TYPE_LABELS[item.type]} / ${item.target}. Ignorez l’une des deux avant l’import.`, true);
      nbRenderImportModal();
      return;
    }
    seen.add(key);
  }

  const missingReplace = mapped.filter(item => nbTargetHasMedia(item) && !item.replace);
  if (missingReplace.length) {
    nbSetReport(`Remplacement à confirmer pour : ${missingReplace.map(item => item.name).join(', ')}. Cochez « Remplacer » ou ignorez ces images.`, true);
    nbRenderImportModal();
    return;
  }

  nanoBananaImportState.busy = true;
  nbRenderImportModal();
  let backup = null;
  let mayHaveChanges = false;

  try {
    if (nanoBananaImportState.storageMode === 'files' && !nanoBananaImportState.directoryHandle) {
      const handle = await nbChooseDirectory(true);
      if (!handle) return;
    }

    const replacing = mapped.filter(item => item.replace);
    if (replacing.length && !window.confirm(`Autoriser le remplacement de ${replacing.length} image(s) ou fichier(s) existant(s) ?`)) {
      return;
    }

    if (nanoBananaImportState.storageMode === 'data') {
      const currentSize = JSON.stringify(project).length;
      const addedSize = mapped.reduce((total, item) => total + Math.round(item.file.size * (item.type === 'sheet8x11' ? 2.5 : 1.4)), 0);
      if (currentSize + addedSize > 4000000 && !window.confirm('Ce lot risque de dépasser le quota localStorage. Continuer en mode intégré, ou annuler pour choisir le mode fichiers assets/generated ?')) {
        return;
      }
    }

    backup = JSON.stringify(project);
    const prepared = [];
    for (const item of mapped) {
      prepared.push(item.type === 'sheet8x11'
        ? await nbPrepareSheetItem(item)
        : await nbPrepareSingleItem(item));
    }

    mayHaveChanges = true;
    prepared.forEach(entry => entry.apply());
    if (!saveProject()) {
      throw new Error('Le quota localStorage est dépassé. Le projet a été restauré. Relancez l’import en mode fichiers assets/generated.');
    }

    const frameCount = prepared.reduce((total, entry) => total + entry.frames, 0);
    const ignored = nanoBananaImportState.items.length - mapped.length;
    const warnings = prepared.map(entry => entry.warning).filter(Boolean);
    const characterImageCount = mapped.filter(item => ['portrait', 'sprite', 'sheet8x11'].includes(item.type)).length;
    const characterHint = characterImageCount ? ' Visibles dans l’onglet Personnages, section « Visuels importés ».' : '';
    refreshEditorUI();
    nbClearItems();
    nbSetReport(`Import terminé : ${mapped.length} image(s), ${frameCount} frame(s) de sprite, ${ignored} fichier(s) ignoré(s).${nanoBananaImportState.storageMode === 'files' ? ' Fichiers écrits dans assets/generated.' : ''}${characterHint}${warnings.length ? ` Avertissement : ${warnings.join(' ')}` : ''}`, false);
    showToast(`🍌 ${mapped.length} image(s) importée(s)${frameCount ? ` et ${frameCount} frames découpées` : ''} !`);
  } catch (err) {
    if (backup && mayHaveChanges) {
      try {
        project = JSON.parse(backup);
        saveProject();
        refreshEditorUI();
      } catch (restoreError) {
        nbSetReport(`Erreur d’import puis erreur de restauration : ${restoreError.message || restoreError}. Exportez une sauvegarde du projet.`, true);
        return;
      }
    }
    nbSetReport(`Import annulé : ${err.message || err}${nanoBananaImportState.storageMode === 'files' ? ' Des fichiers ont pu être écrits avant l’erreur ; le projet, lui, est resté inchangé.' : ''}`, true);
  } finally {
    nanoBananaImportState.busy = false;
    nbRenderImportModal();
  }
}
