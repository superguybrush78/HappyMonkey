/**
 * HappyMonkey — 4 Mini-interfaces interactives sans coder (Digicode, Téléphone, Terminal QCM, Machine multi-entrées).
 * Fichier : js/play/minigames.js
 */

let activeMinigameCfg = null;
let keypadBuffer = '';
let machineDeposited = [];

function openMinigameModal(cfg) {
  if (!playState || !cfg) return;
  activeMinigameCfg = cfg;
  keypadBuffer = '';
  machineDeposited = [];
  const m = document.getElementById('play-minigame-modal');
  const title = document.getElementById('play-minigame-title');
  if (!m) return;
  if (title) title.textContent = cfg.title || 'Mini-interface';
  renderMinigameBody();
  m.classList.remove('hidden');
}

function closeMinigameModal() {
  document.getElementById('play-minigame-modal')?.classList.add('hidden');
  activeMinigameCfg = null;
}

function completeMinigameWin(cfg) {
  if (!playState || !cfg) return;
  if (cfg.winFlag) playState.flags[cfg.winFlag] = true;
  if (cfg.winItem && !playState.inventory.includes(cfg.winItem)) {
    playState.inventory.push(cfg.winItem);
    if (typeof renderPlayInventory === 'function') renderPlayInventory();
  }
  if (typeof SoundEngine !== 'undefined') SoundEngine.playSfx('unlock');
  if (typeof renderPlayDebug === 'function') renderPlayDebug();
  showToast(cfg.winText || '✅ Mécanisme déverrouillé !');
  closeMinigameModal();
}

function renderMinigameBody() {
  const body = document.getElementById('play-minigame-body');
  const cfg = activeMinigameCfg;
  if (!body || !cfg) return;
  const kind = cfg.kind || 'keypad';

  if (kind === 'keypad') {
    const keys = ['1','2','3','4','5','6','7','8','9','C','0','OK'];
    body.innerHTML = `
      <div class="space-y-3 text-center">
        <div id="mg-keypad-display" class="px-3 py-2 rounded bg-black/70 border border-emerald-500/40 font-mono text-lg tracking-widest text-emerald-400">${escHtml(keypadBuffer || '----')}</div>
        <div class="grid grid-cols-3 gap-2 max-w-[220px] mx-auto">
          ${keys.map(k => `<button type="button" onclick="pressKeypadKey('${k}')" class="py-2 rounded bg-[var(--background)] border border-[var(--border)] font-mono font-bold text-sm hover:border-amber-400">${k}</button>`).join('')}
        </div>
      </div>`;
  } else if (kind === 'phone') {
    const entries = Array.isArray(cfg.entries) ? cfg.entries : [{ number: '555-0199', label: 'Standard', reply: 'Allô ? Personne ne répond.', flag: '' }];
    body.innerHTML = `
      <div class="space-y-2 text-xs">
        <div class="text-[var(--muted-foreground)]">Sélectionnez un numéro à composer :</div>
        ${entries.map((e, i) => `
          <button type="button" onclick="dialPhoneEntry(${i})" class="w-full p-2 rounded border border-[var(--border)] bg-[var(--background)] flex items-center justify-between hover:border-amber-400">
            <span class="font-semibold">📞 ${escHtml(e.label)}</span>
            <span class="font-mono text-amber-300">${escHtml(e.number)}</span>
          </button>
        `).join('')}
      </div>`;
  } else if (kind === 'terminal') {
    const choices = Array.isArray(cfg.choices) ? cfg.choices : [{ label: '42', correct: true }, { label: '0', correct: false }];
    body.innerHTML = `
      <div class="space-y-2.5 text-xs">
        <div class="p-2.5 rounded bg-black/70 border border-emerald-500/40 font-mono text-emerald-300">${escHtml(cfg.question || 'Mot de passe système ?')}</div>
        <div class="space-y-1.5">
          ${choices.map((c, i) => `<button type="button" onclick="answerTerminalChoice(${i})" class="w-full text-left px-3 py-2 rounded bg-[var(--background)] border border-[var(--border)] hover:border-emerald-400 font-mono">▸ ${escHtml(c.label)}</button>`).join('')}
        </div>
      </div>`;
  } else if (kind === 'machine') {
    const req = Array.isArray(cfg.requiredItems) ? cfg.requiredItems : [];
    const owned = (playState?.inventory || []).map(id => project.items.find(it => it.id === id)).filter(Boolean);
    body.innerHTML = `
      <div class="space-y-2.5 text-xs">
        <div class="text-[var(--muted-foreground)]">Objets insérés (${machineDeposited.length}/${req.length}) : <span class="font-mono text-amber-300">${machineDeposited.join(', ') || 'aucun'}</span></div>
        <div class="flex flex-wrap gap-1.5">
          ${owned.map(it => `<button type="button" onclick="depositMachineItem('${escHtml(it.id)}')" class="px-2.5 py-1 rounded bg-[var(--background)] border border-[var(--border)] hover:border-amber-400">+ ${escHtml(it.name)}</button>`).join('') || '<span class="text-[var(--muted-foreground)]">Inventaire vide</span>'}
        </div>
      </div>`;
  }
}

function pressKeypadKey(k) {
  if (!activeMinigameCfg) return;
  if (k === 'C') { keypadBuffer = ''; renderMinigameBody(); return; }
  if (k === 'OK') {
    if (keypadBuffer === String(activeMinigameCfg.code || '1234')) {
      completeMinigameWin(activeMinigameCfg);
    } else {
      if (typeof SoundEngine !== 'undefined') SoundEngine.playSfx('error');
      showToast('❌ Code incorrect');
      keypadBuffer = '';
      renderMinigameBody();
    }
    return;
  }
  if (keypadBuffer.length < 8) keypadBuffer += k;
  renderMinigameBody();
}

function dialPhoneEntry(idx) {
  const e = activeMinigameCfg?.entries?.[idx];
  if (!e) return;
  if (e.flag && playState) playState.flags[e.flag] = true;
  if (typeof renderPlayDebug === 'function') renderPlayDebug();
  showToast(`📞 ${e.reply || 'Appel terminé.'}`);
  closeMinigameModal();
}

function answerTerminalChoice(idx) {
  const c = activeMinigameCfg?.choices?.[idx];
  if (!c) return;
  if (c.correct) {
    completeMinigameWin(activeMinigameCfg);
  } else {
    if (typeof SoundEngine !== 'undefined') SoundEngine.playSfx('error');
    showToast('❌ Réponse incorrecte.');
  }
}

function depositMachineItem(itemId) {
  const cfg = activeMinigameCfg;
  if (!cfg || !playState) return;
  const req = Array.isArray(cfg.requiredItems) ? cfg.requiredItems : [];
  if (!machineDeposited.includes(itemId)) machineDeposited.push(itemId);
  if (req.length && req.every(r => machineDeposited.includes(r))) {
    completeMinigameWin(cfg);
  } else {
    renderMinigameBody();
  }
}
