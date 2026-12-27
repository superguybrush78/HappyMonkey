/**
 * HappyMonkey — Import / export JSON du projet.
 * Fichier : js/bridge/project-io.js
 */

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

function exportProjectJson() {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const slug = (project.meta.title || 'projet_happymonkey').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  a.download = `${slug}.happymonkey.json`;
  a.click();
  showToast('Projet .happymonkey.json téléchargé !');
}

function exportHappyScenarJson() {
  const hsObj = convertHappyMonkeyToHappyScenar(project);
  const blob = new Blob([JSON.stringify(hsObj, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const slug = (project.meta.title || 'aventure').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  a.download = `${slug}_happyscenar.json`;
  a.click();
  showToast('JSON compatible HappyScenar téléchargé !');
}

async function copyHappyScenarJson() {
  const hsObj = convertHappyMonkeyToHappyScenar(project);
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
