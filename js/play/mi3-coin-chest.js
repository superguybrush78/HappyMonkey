/**
 * HappyMonkey — Playtest : pièce MI3 et coffre d’inventaire.
 * Fichier : js/play/mi3-coin-chest.js
 */

// --- MONKEY ISLAND 3 SMART CONTEXT VERB RESOLUTION ---
function resolveMi3HandVerb(hs) {
  const handVerbs = ['open', 'pick', 'use', 'push', 'pull', 'close'];
  const rules = hs.interactions || [];
  for (const vid of handVerbs) {
    if (rules.some(r => r.verb === vid && !r.itemId && checkFlagCond(r.condFlag))) {
      return vid;
    }
  }
  if (hs.type === 'exit') return 'open';
  return 'use';
}

function resolveMi3ItemVerb(hs, itemId) {
  const rules = hs.interactions || [];
  if (rules.some(r => r.verb === 'give' && r.itemId === itemId && checkFlagCond(r.condFlag))) return 'give';
  if (rules.some(r => r.verb === 'use' && r.itemId === itemId && checkFlagCond(r.condFlag))) return 'use';
  return hs.type === 'npc' ? 'give' : 'use';
}

function getVerbLabel(verbId) {
  return project.verbs.find(v => v.id === verbId)?.label || verbId;
}

function getMi3CoinActionLabel(coinAction) {
  if (!playState?.coin) return '';
  const { kind, target } = playState.coin;
  if (kind === 'item') {
    if (coinAction === 'look') return `Examiner ${target.name}`;
    if (coinAction === 'talk') return `Goûter / Parler à ${target.name}`;
    if (coinAction === 'hand') return `Prendre en main ${target.name}`;
    return target.name;
  }
  if (coinAction === 'look') return `${getVerbLabel('look')} ${target.name}`;
  if (coinAction === 'talk') return `${target.type === 'npc' ? getVerbLabel('talk') : 'Goûter / Parler à'} ${target.name}`;
  if (coinAction === 'hand') {
    const hv = resolveMi3HandVerb(target);
    return `${getVerbLabel(hv)} ${target.name}`;
  }
  return target.name;
}

function openMi3Coin(kind, target, clientX, clientY) {
  if (!playState) return;
  SoundEngine.playSfx('coin');
  const stage = document.getElementById('play-stage');
  const rect = stage.getBoundingClientRect();
  const rawX = clientX - rect.left;
  const rawY = clientY - rect.top;
  const padX = 82;
  const padTop = 78;
  const padBot = 96;
  const cx = Math.max(padX, Math.min(rect.width - padX, rawX));
  const cy = Math.max(padTop, Math.min(rect.height - padBot, rawY));

  playState.coin = { kind, target, openedAt: Date.now(), hoverAction: null };
  const menu = document.getElementById('mi3-coin-menu');
  const backdrop = document.getElementById('mi3-coin-backdrop');
  menu.style.left = `${cx}px`;
  menu.style.top = `${cy}px`;
  menu.classList.remove('hidden');
  backdrop.classList.remove('hidden');
  // Retrigger pop animation cleanly
  menu.style.animation = 'none';
  void menu.offsetWidth;
  menu.style.animation = '';
  document.getElementById('mi3-coin-label').textContent = target.name;
}

function hoverMi3CoinAction(action) {
  if (!playState?.coin) return;
  playState.coin.hoverAction = action;
  document.getElementById('mi3-coin-label').textContent = getMi3CoinActionLabel(action);
}

function closeMi3Coin() {
  if (playState) playState.coin = null;
  document.getElementById('mi3-coin-menu')?.classList.add('hidden');
  document.getElementById('mi3-coin-backdrop')?.classList.add('hidden');
}

function pickMi3CoinAction(action, evt) {
  if (evt) evt.stopPropagation();
  if (!playState?.coin) return;
  const { kind, target } = playState.coin;
  closeMi3Coin();

  if (kind === 'item') {
    if (action === 'look') {
      closeMi3Chest();
      sayLine(target.description || `C'est : ${target.name}.`, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true);
    } else if (action === 'talk') {
      closeMi3Chest();
      const funny = target.icon === 'grog'
        ? "Boire ça cul sec ? Je tiens encore à mon estomac !"
        : target.icon === 'chicken'
          ? "Cot-cot... Il ne répond pas, c'est du caoutchouc."
          : `Je ne vais pas mâcher ${target.name} !`;
      sayLine(funny, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true);
    } else if (action === 'hand') {
      playState.selectedItem = target.id;
      playState.selectedVerb = 'use';
      closeMi3Chest();
      updateMi3HeldItemUI();
      updatePlaySentence();
    }
    return;
  }

  // Hotspot / NPC coin action
  if (action === 'look') {
    executeInteraction(target, 'look', '');
  } else if (action === 'talk') {
    executeInteraction(target, 'talk', '');
  } else if (action === 'hand') {
    const hv = resolveMi3HandVerb(target);
    executeInteraction(target, hv, '');
  }
}

// --- MONKEY ISLAND 3 PIRATE TREASURE CHEST INVENTORY ---
function toggleMi3Chest() {
  if (!playState || playState.dialogue || playState.busy) return;
  if (playState.chestOpen) closeMi3Chest();
  else openMi3Chest();
}

function openMi3Chest() {
  if (!playState) return;
  closeMi3Coin();
  SoundEngine.playSfx('door');
  playState.chestOpen = true;
  document.getElementById('mi3-chest-overlay').classList.remove('hidden');
  renderMi3Chest();
}

function closeMi3Chest() {
  if (playState) playState.chestOpen = false;
  closeMi3Coin();
  document.getElementById('mi3-chest-overlay')?.classList.add('hidden');
  updatePlaySentence();
}

function clearHeldItem() {
  if (!playState) return;
  playState.selectedItem = null;
  playState.selectedVerb = null;
  updateMi3HeldItemUI();
  renderPlayInventory();
  updatePlaySentence();
}

function updateMi3HeldItemUI() {
  const badge = document.getElementById('mi3-held-badge');
  const cursorItem = document.getElementById('mi3-cursor-item');
  const chestHeldBar = document.getElementById('mi3-chest-held-bar');
  const chestHeldMsg = document.getElementById('mi3-chest-held-msg');
  const item = playState?.selectedItem ? project.items.find(i => i.id === playState.selectedItem) : null;

  if (!item || getUiStyle() !== 'mi3') {
    badge?.classList.add('hidden');
    cursorItem?.classList.add('hidden');
    chestHeldBar?.classList.add('hidden');
    return;
  }
  const url = renderItemIconDataUrl(item.icon, item.customIcon);
  document.getElementById('mi3-held-img').src = url;
  document.getElementById('mi3-held-text').textContent = `En main : ${item.name}`;
  badge.classList.remove('hidden');
  document.getElementById('mi3-cursor-item-img').src = url;
  if (!playState.chestOpen) cursorItem.classList.remove('hidden');
  else cursorItem.classList.add('hidden');

  if (chestHeldBar && chestHeldMsg) {
    chestHeldMsg.textContent = `✋ En main : ${item.name} — cliquez un autre objet pour combiner`;
    chestHeldBar.classList.remove('hidden');
  }
}

function renderMi3Chest() {
  if (!playState) return;
  const countBadge = document.getElementById('mi3-chest-count');
  if (countBadge) countBadge.textContent = String(playState.inventory.length);
  updateMi3HeldItemUI();

  const grid = document.getElementById('mi3-chest-grid');
  if (!grid) return;
  if (playState.inventory.length === 0) {
    grid.innerHTML = '<div class="col-span-full flex flex-col items-center justify-center py-8 text-xs font-mono text-[#a3835c] border border-dashed border-[#6b4420] rounded-lg">Votre coffre de pirate est vide pour le moment.</div>';
    return;
  }
  grid.innerHTML = playState.inventory.map(itemId => {
    const it = project.items.find(i => i.id === itemId);
    if (!it) return '';
    const sel = playState.selectedItem === itemId;
    const url = renderItemIconDataUrl(it.icon, it.customIcon);
    return `
      <div
        onclick="clickMi3ChestItem('${itemId}', event)"
        ondblclick="grabMi3ChestItemAndClose('${itemId}', event)"
        oncontextmenu="event.preventDefault(); event.stopPropagation(); openMi3ItemCoin('${itemId}', event)"
        class="relative group cursor-pointer flex flex-col items-center justify-center p-2 rounded-lg border-2 text-center transition-all ${sel ? 'bg-[#5c3614] border-[#ffe27a] shadow-lg' : 'bg-[#1f120a] border-[#6b431e] hover:bg-[#331d10] hover:border-[#d9a23b]'}"
        title="${escHtml(it.name)} — Clic: saisir/combiner · Clic droit: Pièce d'or">
        <button type="button" onclick="event.stopPropagation(); openMi3ItemCoin('${itemId}', event)"
          class="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#3d230e] hover:bg-[#d9a23b] hover:text-[#170c04] border border-[#9e6a26] text-[10px] flex items-center justify-center opacity-80 group-hover:opacity-100"
          title="Ouvrir la Pièce d'or sur cet objet">🪙</button>
        <img src="${url}" alt="${escHtml(it.name)}" class="w-9 h-9 pixelated mb-1.5" />
        <span class="text-xs font-mono leading-tight text-[#ffefc2] truncate w-full">${escHtml(it.name)}</span>
      </div>`;
  }).join('');
}

function openMi3ItemCoin(itemId, evt) {
  const it = project.items.find(i => i.id === itemId);
  if (!it) return;
  openMi3Coin('item', it, evt.clientX, evt.clientY);
}

function clickMi3ChestItem(itemId, evt) {
  if (!playState || playState.busy) return;
  if (playState.selectedItem && playState.selectedItem !== itemId) {
    const other = playState.selectedItem;
    closeMi3Chest();
    tryCombineItems(other, itemId);
    return;
  }
  if (playState.selectedItem === itemId) {
    closeMi3Chest();
    return;
  }
  SoundEngine.playSfx('click');
  playState.selectedItem = itemId;
  playState.selectedVerb = 'use';
  renderMi3Chest();
  renderPlayInventory();
  updatePlaySentence();
}

function grabMi3ChestItemAndClose(itemId, evt) {
  if (evt) evt.stopPropagation();
  if (!playState || playState.busy) return;
  SoundEngine.playSfx('click');
  playState.selectedItem = itemId;
  playState.selectedVerb = 'use';
  closeMi3Chest();
  updateMi3HeldItemUI();
  updatePlaySentence();
}
