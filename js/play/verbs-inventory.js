/**
 * HappyMonkey — Playtest : verbes, inventaire, combinaisons et phrase.
 * Fichier : js/play/verbs-inventory.js
 */

// --- CLASSIC & THIMBLEWEED PARK SCUMM RENDERERS ---
function renderPlayVerbs() {
  const grid = document.getElementById('play-verbs-grid');
  if (!grid) return;
  const isTwp = getUiStyle() === 'thimbleweed';
  const smartId = (isTwp && !playState.selectedVerb && playState.hoveredTarget)
    ? resolveTwpSmartVerb(playState.hoveredTarget)
    : null;
  const activeHero = (typeof getAllPlayableHeroes === 'function' && playState?.activeHeroId)
    ? getAllPlayableHeroes().find(h => h.id === playState.activeHeroId)
    : null;
  const verbsList = (Array.isArray(activeHero?.customVerbs) && activeHero.customVerbs.length)
    ? activeHero.customVerbs
    : project.verbs;
  grid.innerHTML = verbsList.map(v => {
    const active = playState.selectedVerb === v.id;
    const isSmart = !active && smartId === v.id;
    if (isTwp) {
      return `
        <button type="button" onclick="selectPlayVerb('${v.id}')"
          class="twp-verb-btn px-2 py-1.5 rounded text-xs font-bold ${active ? 'twp-active' : (isSmart ? 'twp-smart' : '')}">
          ${escHtml(v.label)}
        </button>`;
    }
    return `
      <button type="button" onclick="selectPlayVerb('${v.id}')"
        class="scumm-verb-btn px-2 py-1.5 rounded text-xs sm:text-sm font-bold border ${active ? 'bg-[#3b2966] text-[#ffe27a] border-[#ffe27a]' : 'bg-[#171329] text-[#5ce1a0] border-[#2c2447] hover:bg-[#231d3d] hover:text-[#a8ffcf]'}">
        ${escHtml(v.label)}
      </button>`;
  }).join('');
}

function renderPlayInventory() {
  renderMi3Chest();
  const grid = document.getElementById('play-inventory-grid');
  const countEl = document.getElementById('play-inv-count');
  if (!grid || !countEl) return;
  const isTwp = getUiStyle() === 'thimbleweed';
  countEl.textContent = `${playState.inventory.length} objet${playState.inventory.length > 1 ? 's' : ''}`;
  if (playState.inventory.length === 0) {
    grid.innerHTML = isTwp
      ? '<div class="col-span-full flex items-center justify-center text-xs font-mono text-[#3e6b80] border border-dashed border-[#173242] rounded min-h-[72px]">Aucun indice</div>'
      : '<div class="col-span-full flex items-center justify-center text-xs font-mono text-[#5e5682] border border-dashed border-[#272142] rounded min-h-[72px]">Poches vides</div>';
    return;
  }
  grid.innerHTML = playState.inventory.map(itemId => {
    const it = project.items.find(i => i.id === itemId);
    if (!it) return '';
    const sel = playState.selectedItem === itemId;
    const url = renderItemIconDataUrl(it.icon, it.customIcon);
    const cls = isTwp
      ? `twp-inv-slot flex flex-col items-center justify-center p-1.5 rounded text-center ${sel ? 'twp-selected' : ''}`
      : `flex flex-col items-center justify-center p-1.5 rounded border text-center transition-colors ${sel ? 'bg-[#3b2966] border-[#ffe27a]' : 'bg-[#151226] border-[#2b2345] hover:bg-[#221c3b]'}`;
    return `
      <button type="button"
        onclick="clickPlayInventoryItem('${itemId}')"
        oncontextmenu="event.preventDefault(); playState.selectedVerb='look'; clickPlayInventoryItem('${itemId}');"
        onmouseenter="hoverPlayInventoryItem('${itemId}')"
        onmouseleave="hoverPlayInventoryItem(null)"
        class="${cls}"
        title="${escHtml(it.name)}${isTwp ? ' (Clic droit = Examiner)' : ''}">
        <img src="${url}" alt="${escHtml(it.name)}" class="w-7 h-7 pixelated mb-1" />
        <span class="text-[11px] font-mono leading-tight ${isTwp ? 'text-[#c2f5ff]' : 'text-[#e5e0ff]'} truncate w-full">${escHtml(it.name)}</span>
      </button>`;
  }).join('');
}

function selectPlayVerb(verbId) {
  if (!playState || playState.dialogue) return;
  SoundEngine.playSfx('click');
  playState.selectedVerb = playState.selectedVerb === verbId ? null : verbId;
  playState.selectedItem = null;
  renderPlayVerbs();
  renderPlayInventory();
  updatePlaySentence();
}

function hoverPlayInventoryItem(itemId) {
  if (!playState) return;
  playState.hoveredInvItem = itemId;
  updatePlaySentence();
}

function clickPlayInventoryItem(itemId) {
  if (!playState || playState.busy || playState.dialogue) return;
  const item = project.items.find(i => i.id === itemId);
  if (!item) return;

  if (playState.selectedVerb === 'look') {
    playState.selectedVerb = null;
    renderPlayVerbs();
    updatePlaySentence();
    sayLine(item.description || `C'est : ${item.name}.`, playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true);
    return;
  }

  if (playState.selectedItem && playState.selectedItem !== itemId) {
    tryCombineItems(playState.selectedItem, itemId);
    return;
  }

  SoundEngine.playSfx('click');
  if (!playState.selectedVerb || (playState.selectedVerb !== 'use' && playState.selectedVerb !== 'give')) {
    playState.selectedVerb = 'use';
  }
  playState.selectedItem = itemId;
  renderPlayVerbs();
  renderPlayInventory();
  updatePlaySentence();
}

function tryCombineItems(idA, idB) {
  const combo = (project.combinations || []).find(c =>
    (c.itemA === idA && c.itemB === idB) || (c.itemA === idB && c.itemB === idA));
  playState.selectedVerb = null;
  playState.selectedItem = null;
  updateMi3HeldItemUI();
  renderPlayVerbs();
  renderPlayInventory();
  updatePlaySentence();

  if (combo) {
    SoundEngine.playSfx('pickup');
    if (combo.consume) {
      playState.inventory = playState.inventory.filter(x => x !== idA && x !== idB);
    }
    if (combo.resultItem && !playState.inventory.includes(combo.resultItem)) {
      playState.inventory.push(combo.resultItem);
    }
    if (combo.flag) playState.flags[combo.flag] = true;
    renderPlayInventory();
    renderPlayDebug();
    sayLine(combo.reply || 'Super combinaison !', playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true);
  } else {
    SoundEngine.playSfx('error');
    sayLine("Je ne vois pas comment combiner ces deux objets.", playState.hero.x, playState.hero.y - 34, project.hero.speechColor || '#fff', true);
  }
}

function updatePlaySentence() {
  if (!playState) return;
  const selIt = project.items.find(i => i.id === playState.selectedItem);
  const hovHs = playState.hoveredTarget;
  const isTwp = getUiStyle() === 'thimbleweed';

  const hovHsName = hovHs
    ? (typeof getHotspotDisplayName === 'function' ? getHotspotDisplayName(hovHs, playState.flags) : hovHs.name)
    : '';

  // MI3 floating caption
  const cap = document.getElementById('mi3-hover-caption');
  if (cap) {
    if (playState.dialogue || playState.chestOpen || playState.coin) {
      cap.textContent = '';
    } else if (selIt) {
      if (hovHs) {
        const vId = resolveMi3ItemVerb(hovHs, selIt.id);
        const prep = vId === 'give' ? 'à' : 'avec';
        cap.textContent = `${getVerbLabel(vId)} ${selIt.name} ${prep} ${hovHsName}`;
      } else {
        cap.textContent = `Utiliser ${selIt.name} avec...`;
      }
    } else if (hovHs) {
      cap.textContent = hovHs.type === 'exit' ? `➜ ${hovHsName}` : hovHsName;
    } else {
      cap.textContent = '';
    }
  }

  // Refresh Thimbleweed Park contextual smart verb highlight in 3x3 grid!
  if (isTwp) renderPlayVerbs();

  // Classic & Thimbleweed sentence bar
  const bar = document.getElementById('play-sentence-bar');
  if (!bar) return;
  const vObj = project.verbs.find(v => v.id === playState.selectedVerb);
  const hovIt = project.items.find(i => i.id === playState.hoveredInvItem);

  let text = '';
  if (!vObj) {
    if (hovHs) {
      if (isTwp) {
        const smartV = resolveTwpSmartVerb(hovHs);
        text = `Aller vers ${hovHsName}  ·  [Clic droit : ${getVerbLabel(smartV)}]`;
      } else {
        text = `Aller vers ${hovHsName}`;
      }
    } else if (hovIt) {
      text = isTwp ? `Utiliser ${hovIt.name}  ·  [Clic droit : Examiner]` : `Examiner / Utiliser ${hovIt.name}`;
    } else {
      text = isTwp ? 'Aller vers...' : 'Aller vers...';
    }
  } else {
    text = vObj.label;
    if (selIt) {
      const prep = vObj.id === 'give' ? 'à' : 'avec';
      text += ` ${selIt.name} ${prep}`;
      if (hovHs) text += ` ${hovHsName}`;
      else if (hovIt && hovIt.id !== selIt.id) text += ` ${hovIt.name}`;
    } else {
      if (hovHs) text += ` ${hovHsName}`;
      else if (hovIt) text += ` ${hovIt.name}`;
    }
  }
  bar.textContent = text;
}
