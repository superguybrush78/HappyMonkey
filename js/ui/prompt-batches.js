/**
 * HappyMonkey — Export des prompts d'images par lot (Gemini, Midjourney, Flux, Nano Banana...).
 * Fichier : js/ui/prompt-batches.js
 *
 * Regroupe tous les prompts d'assets du projet courant (décors, objets, héros, PNJ,
 * cut-scenes vidéo) en lots numérotés prêts à coller dans un générateur d'images IA.
 * Réutilise le moteur de prompts natif de l'app (buildAdaptedPointClickPrompt) :
 * chaque prompt embarque automatiquement le style graphique du projet et le
 * calibrage du moteur choisi dans les Réglages (Nano Banana / Midjourney / Flux).
 */

const PB_STATE = {
  size: 5,
  charKind: 'char_spritesheet_8x11',
  onlyMissing: false,
  cats: { decor: true, item: true, char: true, video: false }
};

function openPromptBatchesModal() {
  const modal = document.getElementById('prompt-batches-modal');
  if (!modal) return;
  pbRender();
  modal.classList.remove('hidden');
}

function closePromptBatchesModal() {
  const modal = document.getElementById('prompt-batches-modal');
  if (modal) modal.classList.add('hidden');
}

function pbIsMedia(u) {
  return typeof u === 'string' && /^(data:|https?:|blob:|assets\/)/i.test(u.trim());
}

function pbCharKinds() {
  return [
    { value: 'char_spritesheet_8x11', label: 'Spritesheet Impatience 8×11 (88 poses, ligne ennui incluse)' },
    { value: 'char_spritesheet_8x10', label: 'Spritesheet ultra-complète 8×10 (80 poses, cycles LucasArts)' },
    { value: 'char_spritesheet_4x10', label: 'Spritesheet complète 4×10 (40 poses)' },
    { value: 'char_spritesheet_4x8', label: 'Spritesheet 4×8 (32 poses)' },
    { value: 'char_spritesheet_4dir', label: 'Spritesheet 4 directions (cycles de marche)' },
    { value: 'char_spritesheet_full', label: 'Spritesheet 4×6 (24 poses)' },
    { value: 'char_fullbody', label: 'Corps entier (pose unique)' },
    { value: 'char_portrait', label: 'Portrait (tête et épaules)' },
    { value: 'char_turnaround', label: 'Turnaround 360° (tous les profils)' },
    { value: 'char_video_inset', label: 'Boucle vidéo portrait parlante (4-6 s)' }
  ];
}

function pbCollect() {
  const out = [];
  // Décors
  (project.scenes || []).forEach(function (s) {
    out.push({
      key: 'decor_' + s.id, cat: 'decor', catLabel: 'Décor', kind: 'scene_image',
      label: s.name || 'Scène', name: s.name,
      raw: s.imagePrompt || s.happyDescription || s.name,
      hasImage: s.bgPreset === 'custom' && pbIsMedia(s.bgDataUrl)
    });
  });
  // Objets d'inventaire
  (project.items || []).forEach(function (it) {
    out.push({
      key: 'item_' + it.id, cat: 'item', catLabel: 'Objet', kind: 'item_icon',
      label: it.name || 'Objet', name: it.name,
      raw: it.imagePrompt || it.name,
      hasImage: pbIsMedia(it.customIcon)
    });
  });
  // Héros
  if (project.hero) {
    out.push({
      key: 'hero', cat: 'char', catLabel: 'Personnage', kind: PB_STATE.charKind,
      label: (project.hero.name || 'Héros') + ' — héros', name: project.hero.name,
      raw: project.hero.imagePrompt || project.hero.name,
      hasImage: pbIsMedia(project.hero.portraitUrl)
    });
  }
  // PNJ (hotspots npc de toutes les scènes)
  (project.scenes || []).forEach(function (s) {
    (s.hotspots || []).forEach(function (h) {
      if (h.type !== 'npc') return;
      out.push({
        key: 'npc_' + h.id, cat: 'char', catLabel: 'Personnage', kind: PB_STATE.charKind,
        label: h.name || 'PNJ', name: h.name,
        raw: h.imagePrompt || h.name,
        hasImage: pbIsMedia(h.spriteDataUrl) || pbIsMedia(h.happyPortraitUrl)
      });
    });
  });
  // Cut-scenes vidéo
  (project.scenes || []).forEach(function (s) {
    out.push({
      key: 'video_' + s.id, cat: 'video', catLabel: 'Cut-scène vidéo', kind: 'scene_video',
      label: (s.name || 'Scène') + ' — vidéo', name: s.name,
      raw: s.videoPrompt || s.imagePrompt || s.happyDescription || s.name,
      hasImage: pbIsMedia(s.introCutsceneUrl) || pbIsMedia(s.videoUrl)
    });
  });
  return out;
}

function pbSelected() {
  return pbCollect().filter(function (p) {
    if (PB_STATE.cats[p.cat] === false) return false;
    if (PB_STATE.onlyMissing && p.hasImage) return false;
    return true;
  });
}

function pbLots() {
  const sel = pbSelected();
  const order = ['decor', 'item', 'char', 'video'];
  const lots = [];
  order.forEach(function (cat) {
    const group = sel.filter(function (p) { return p.cat === cat; });
    for (let i = 0; i < group.length; i += PB_STATE.size) {
      lots.push(group.slice(i, i + PB_STATE.size));
    }
  });
  return lots;
}

function pbBuildPrompt(p) {
  if (typeof buildAdaptedPointClickPrompt === 'function') {
    return buildAdaptedPointClickPrompt(p.kind, p.raw, p.name || p.label);
  }
  return String(p.raw || p.name || '');
}

function pbLotText(lot, lotIdx, total) {
  const isFr = ((typeof getPromptLang === 'function') ? getPromptLang() : 'en') === 'fr';
  const parts = [];
  if (isFr) {
    parts.push('Lot ' + (lotIdx + 1) + '/' + total + ' — ' + lot.length + ' image' + (lot.length > 1 ? 's' : '') + " à générer l'une après l'autre. Garde exactement le même style graphique d'une image à l'autre (mêmes personnages, même palette, même rendu).");
  } else {
    parts.push('Batch ' + (lotIdx + 1) + '/' + total + ' — ' + lot.length + ' image' + (lot.length > 1 ? 's' : '') + ' to generate one after another. Keep the exact same art style across every image (same characters, same palette, same rendering).');
  }
  lot.forEach(function (p, i) {
    parts.push((i + 1) + '. [' + p.catLabel + '] ' + p.label + '\n' + pbBuildPrompt(p));
  });
  return parts.join('\n\n');
}

function pbCopyLot(idx) {
  const lots = pbLots();
  const lot = lots[idx];
  if (!lot) return;
  const txt = pbLotText(lot, idx, lots.length);
  copyTextWithFeedback(txt, '📋 Lot ' + (idx + 1) + '/' + lots.length + ' copié (' + lot.length + ' prompts) — colle-le dans ton générateur !');
}

function pbCopyOne(key) {
  const all = pbCollect();
  const p = all.find(function (x) { return x.key === key; });
  if (!p) return;
  copyTextWithFeedback(pbBuildPrompt(p), '📋 Prompt « ' + p.label + ' » copié !');
}

function pbCopyAll() {
  const lots = pbLots();
  if (lots.length === 0) return;
  const txt = lots.map(function (lot, i) { return pbLotText(lot, i, lots.length); }).join('\n\n────────────────────────────\n\n');
  copyTextWithFeedback(txt, '📋 ' + lots.length + ' lot(s) copié(s) — colle-les dans ton générateur !');
}

function pbDownloadTxt() {
  const lots = pbLots();
  if (lots.length === 0) return;
  const txt = lots.map(function (lot, i) { return pbLotText(lot, i, lots.length); }).join('\n\n────────────────────────────\n\n');
  const slug = String(project.meta.title || 'happymonkey').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'happymonkey';
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = slug + '_prompts_par_lot.txt';
  a.click();
  URL.revokeObjectURL(url);
  showToast('⬇ ' + slug + '_prompts_par_lot.txt téléchargé (' + lots.length + ' lot(s))');
}

function pbRender() {
  const host = document.getElementById('pb-body');
  if (!host) return;
  const all = pbCollect();
  const lots = pbLots();
  const lang = (typeof getPromptLang === 'function') ? getPromptLang() : 'en';
  const engine = (typeof getPromptEngine === 'function') ? getPromptEngine() : 'nanobanana';
  const art = (typeof getArtStyle === 'function') ? getArtStyle() : '';
  const engineLabels = { nanobanana: 'Nano Banana (Gemini)', midjourney: 'Midjourney v6.1', flux: 'Flux' };
  const selCount = lots.reduce(function (n, l) { return n + l.length; }, 0);
  const counts = {};
  all.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
  const catDefs = [
    { id: 'decor', label: 'Décors', icon: '🏞' },
    { id: 'item', label: 'Objets', icon: '📦' },
    { id: 'char', label: 'Personnages (héros + PNJ)', icon: '👤' },
    { id: 'video', label: 'Cut-scenes vidéo', icon: '🎬' }
  ];
  const selCls = 'px-1.5 py-0.5 rounded text-xs font-sans bg-[var(--background)] text-[var(--foreground)] border border-[var(--border)]';

  let h = '';
  h += '<div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-3 space-y-2.5">';
  h += '<div class="flex flex-wrap items-end gap-x-4 gap-y-2">';
  h += '<div class="flex flex-col gap-1"><span class="text-[10px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Prompts par lot</span>';
  h += '<select onchange="PB_STATE.size=parseInt(this.value,10)||5;pbRender()" class="' + selCls + '">';
  [3, 4, 5].forEach(function (n) {
    h += '<option value="' + n + '"' + (PB_STATE.size === n ? ' selected' : '') + '>' + n + '</option>';
  });
  h += '</select></div>';
  h += '<div class="flex flex-col gap-1"><span class="text-[10px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Asset personnages</span>';
  h += '<select onchange="PB_STATE.charKind=this.value;pbRender()" class="' + selCls + '">';
  pbCharKinds().forEach(function (k) {
    h += '<option value="' + k.value + '"' + (PB_STATE.charKind === k.value ? ' selected' : '') + '>' + escHtml(k.label) + '</option>';
  });
  h += '</select></div>';
  h += '<div class="flex flex-col gap-1"><span class="text-[10px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Catégories</span><div class="flex flex-wrap gap-x-3 gap-y-1">';
  catDefs.forEach(function (c) {
    h += '<label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" onchange="PB_STATE.cats.' + c.id + '=this.checked;pbRender()"' + (PB_STATE.cats[c.id] ? ' checked' : '') + ' /> ' + c.icon + ' ' + escHtml(c.label) + ' <span class="text-[var(--muted-foreground)]>(' + (counts[c.id] || 0) + ')</span></label>';
  });
  h += '</div></div>';
  h += '<div class="flex flex-col gap-1"><span class="text-[10px] uppercase tracking-wider font-semibold text-[var(--muted-foreground)]">Filtre &amp; actions</span><div class="flex flex-wrap items-center gap-2">';
  h += '<label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" onchange="PB_STATE.onlyMissing=this.checked;pbRender()"' + (PB_STATE.onlyMissing ? ' checked' : '') + ' /> Images manquantes seulement</label>';
  h += '<button type="button" onclick="pbCopyAll()" class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)] hover:opacity-90">📋 Copier tout</button>';
  h += '<button type="button" onclick="pbDownloadTxt()" class="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)] hover:opacity-90">⬇ Télécharger .txt</button>';
  h += '</div></div>';
  h += '</div>';
  h += '<p class="text-[11px] text-[var(--muted-foreground)]">' + selCount + ' prompt' + (selCount > 1 ? 's' : '') + ' sélectionné' + (selCount > 1 ? 's' : '') + ' · ' + lots.length + ' lot' + (lots.length > 1 ? 's' : '') + ' · Moteur : ' + escHtml(engineLabels[engine] || engine) + ' · Langue : ' + lang.toUpperCase() + ' · Style graphique : ' + escHtml(art) + '</p>';
  h += '<p class="text-[11px] text-[var(--muted-foreground)]">Astuce : colle un lot entier dans Gemini et demande-lui de garder la 1re image comme référence visuelle pour les suivantes.</p>';
  h += '</div>';

  lots.forEach(function (lot, i) {
    h += '<div class="bg-[var(--background)] border border-[var(--border)] rounded-lg overflow-hidden">';
    h += '<div class="px-3 py-2 flex items-center justify-between gap-2 border-b border-[var(--border)]"><span class="font-semibold">Lot ' + (i + 1) + '/' + lots.length + ' <span class="text-[var(--muted-foreground)] font-normal">· ' + escHtml(lot[0].catLabel) + (lot.length > 1 ? 's' : '') + ' · ' + lot.length + ' prompt' + (lot.length > 1 ? 's' : '') + '</span></span>';
    h += '<button type="button" onclick="pbCopyLot(' + i + ')" class="px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 shrink-0">📋 Copier ce lot</button></div>';
    h += '<div class="divide-y divide-[var(--border)]">';
    lot.forEach(function (p, j) {
      const full = pbBuildPrompt(p);
      const preview = full.length > 240 ? full.slice(0, 240) + '…' : full;
      h += '<div class="px-3 py-2 flex items-start gap-2">';
      h += '<span class="font-mono font-bold shrink-0 pt-0.5">' + (j + 1) + '.</span>';
      h += '<div class="min-w-0 flex-1"><div class="flex items-center gap-1.5 flex-wrap"><span class="px-1.5 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] text-[10px] font-semibold">' + escHtml(p.catLabel) + '</span><span class="font-semibold">' + escHtml(p.label) + '</span>';
      if (p.hasImage) h += '<span class="text-[10px] text-emerald-500" title="Une image est déjà rattachée à cet asset">✅ image déjà rattachée</span>';
      h += '</div><p class="mt-1 text-[11px] font-mono text-[var(--muted-foreground)] break-words" title="' + escHtml(full) + '">' + escHtml(preview) + '</p></div>';
      h += '<button type="button" data-key="' + p.key + '" onclick="pbCopyOne(this.dataset.key)" class="shrink-0 px-2 py-1 rounded text-[11px] bg-[var(--secondary)] border border-[var(--border)] hover:opacity-90" title="Copier ce prompt seul">⧉</button>';
      h += '</div>';
    });
    h += '</div></div>';
  });

  if (lots.length === 0) h += '<p class="italic text-[var(--muted-foreground)]">Aucun prompt à exporter : coche au moins une catégorie ci-dessus.</p>';
  host.innerHTML = h;
}
