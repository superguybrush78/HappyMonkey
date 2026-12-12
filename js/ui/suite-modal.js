/**
 * HappyMonkey — Thème et fenêtre modale « Suite Happy ».
 * Fichier : js/ui/suite-modal.js
 */

function toggleStandaloneTheme() {
  const root = document.documentElement;
  const isLight = root.getAttribute('data-theme') === 'light';
  root.setAttribute('data-theme', isLight ? 'dark' : 'light');
  try { localStorage.setItem('happymonkey_theme', isLight ? 'dark' : 'light'); } catch (e) {}
}

function openHappySuiteModal() {
  const modal = document.getElementById('happy-suite-modal');
  const status = document.getElementById('happy-source-status');
  if (status) {
    if (project.happySource) {
      const hs = project.happySource;
      status.innerHTML = `✨ <strong>Projet lié à HappyScenar / HappyForge</strong> — Genre : <code class="font-mono">${escHtml(hs.genre || 'aventure')}</code> · ${project.scenes.length} scènes · ${project.items.length} objets · ${project.dialogues.length} dialogues.`;
      status.classList.remove('hidden');
    } else {
      status.classList.add('hidden');
    }
  }
  modal?.classList.remove('hidden');
}

function closeHappySuiteModal() {
  document.getElementById('happy-suite-modal')?.classList.add('hidden');
}
