/**
 * HappyMonkey — Import / export JSON du projet.
 * Fichier : js/bridge/project-io.js
 */

function happyMonkeyBlobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Convertit les références relatives assets/... en data URLs dans une copie
 * du projet. Le projet éditorial reste léger ; les exports restent portables.
 */
async function inlineLocalAssetsForExport(sourceProject) {
  const cloned = JSON.parse(JSON.stringify(sourceProject));
  const paths = new Set();
  const collect = value => {
    if (Array.isArray(value)) {
      value.forEach(collect);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(collect);
    } else if (typeof value === 'string' && /^assets\/.+\.(?:png|jpe?g|webp|gif)$/i.test(value)) {
      paths.add(value);
    }
  };
  collect(cloned);
  if (!paths.size) return cloned;

  const replacements = new Map();
  for (const path of paths) {
    try {
      const response = await fetch(path, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      replacements.set(path, await happyMonkeyBlobToDataUrl(await response.blob()));
    } catch (err) {
      showToast(`Export impossible : lecture de ${path} échouée (${err.message || err}). Servez HappyMonkey en HTTP ou utilisez le mode d’import intégré.`);
      return null;
    }
  }

  const replace = value => {
    if (Array.isArray(value)) return value.map(replace);
    if (value && typeof value === 'object') {
      Object.keys(value).forEach(key => { value[key] = replace(value[key]); });
      return value;
    }
    return typeof value === 'string' && replacements.has(value) ? replacements.get(value) : value;
  };
  return replace(cloned);
}

function loadAnyJsonObject(parsed) {
  if (isHappyScenarJson(parsed)) {
    project = convertHappyScenarToHappyMonkey(parsed);
    // Ceinture de sécurité : le moteur graphique piloté par le JSON HappyScenar
    // (happyMonkeyArtStyle en tête du fichier) doit toujours gagner, quel que soit
    // le chemin d'import (fichier, synchronisation, collage).
    const hsArtStyle = (typeof parsed.happyMonkeyArtStyle === 'string' && parsed.happyMonkeyArtStyle.trim()) || '';
    if (hsArtStyle && project.meta) {
      project.meta.artStyle = hsArtStyle;
      project.meta.artStyleLocked = true;
    }
    activeSceneId = project.scenes[0]?.id || null;
    selectedHotspotId = null;
    activeDialogueId = project.dialogues?.[0]?.id || null;
    saveProject();
    syncArtStyleSelectors();
    refreshEditorUI();
    showToast(`HappyScenar importé : ${project.scenes.length} scènes, ${project.dialogues.length} PNJ/dialogues, ${project.items.length} objets ! Moteur graphique : ${getArtStyle()}`);
    return true;
  }
  if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
    if (!parsed.meta) parsed.meta = {};
    if (!parsed.meta.uiStyle) parsed.meta.uiStyle = 'mi3';
    if (!parsed.meta.artStyle) parsed.meta.artStyle = getArtStyle();
    project = parsed;
    activeSceneId = project.scenes[0]?.id || null;
    selectedHotspotId = null;
    activeDialogueId = project.dialogues?.[0]?.id || null;
    saveProject();
    syncArtStyleSelectors();
    refreshEditorUI();
    showToast('Projet HappyMonkey importé avec succès !');
    return true;
  }
  return false;
}

async function exportProjectJson() {
  const exportProject = await inlineLocalAssetsForExport(project);
  if (!exportProject) return;
  const blob = new Blob([JSON.stringify(exportProject, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const slug = (project.meta.title || 'projet_happymonkey').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  a.download = `${slug}.happymonkey.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast('Projet .happymonkey.json téléchargé avec les assets incorporés !');
}

async function exportHappyScenarJson() {
  const exportProject = await inlineLocalAssetsForExport(project);
  if (!exportProject) return;
  const hsObj = convertHappyMonkeyToHappyScenar(exportProject);
  const blob = new Blob([JSON.stringify(hsObj, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const slug = (project.meta.title || 'aventure').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  a.download = `${slug}_happyscenar.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast('JSON compatible HappyScenar téléchargé avec les assets incorporés !');
}

async function copyHappyScenarJson() {
  const exportProject = await inlineLocalAssetsForExport(project);
  if (!exportProject) return;
  const hsObj = convertHappyMonkeyToHappyScenar(exportProject);
  const str = JSON.stringify(hsObj, null, 2);
  try {
    await navigator.clipboard.writeText(str);
    showToast('JSON HappyScenar copié dans le presse-papiers !');
  } catch (e) {
    const ta = document.getElementById('happy-paste-json');
    if (ta) { ta.value = str; ta.select(); }
    showToast('JSON HappyScenar placé dans la zone texte ci-dessus.');
  }
}


function importProjectJson(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!loadAnyJsonObject(parsed)) throw new Error('Format invalide');
    } catch (err) {
      showToast('Erreur : fichier JSON invalide.');
    }
  };
  reader.readAsText(file, 'UTF-8');
  evt.target.value = '';
}
