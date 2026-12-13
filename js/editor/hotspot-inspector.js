/**
 * HappyMonkey — Onglet Scènes : inspecteur de hotspots, règles et actions.
 * Fichier : js/editor/hotspot-inspector.js
 */

// --- RIGHT INSPECTOR (HOTSPOT / NPC + NO-CODE INTERACTION RULES) ---
function renderInspector() {
  const h = getSelectedHotspot();
  const emptyEl = document.getElementById('inspector-empty');
  const panelEl = document.getElementById('inspector-panel');
  if (!h) {
    emptyEl.classList.remove('hidden');
    panelEl.classList.add('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  panelEl.classList.remove('hidden');

  const npcOptions = Object.entries(NPC_PRESETS).map(([k, v]) =>
    `<option value="${k}" ${h.npcPreset === k ? 'selected' : ''}>${v.label}</option>`).join('');
  const iconOptions = `<option value="">(Aucun sprite)</option>` + Object.entries(ITEM_ICONS).map(([k, v]) =>
    `<option value="${k}" ${h.iconSprite === k ? 'selected' : ''}>${v}</option>`).join('');

  panelEl.innerHTML = `
    <div class="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
      <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Inspecteur d'élément</h3>
      <button type="button" onclick="deleteSelectedHotspot()" class="px-2 py-0.5 rounded text-xs text-[var(--error)] border border-[var(--border)] hover:bg-[var(--secondary)]">Supprimer</button>
    </div>

    <div class="grid grid-cols-2 gap-2 text-xs">
      <label class="col-span-2 flex flex-col gap-1">
        <span class="text-[var(--muted-foreground)]">Nom affiché en jeu</span>
        <input type="text" value="${escHtml(h.name)}" oninput="updateHotspotField('name', this.value)" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]" />
      </label>
      <label class="flex flex-col gap-1">
        <span class="text-[var(--muted-foreground)]">Type</span>
        <select onchange="updateHotspotField('type', this.value)" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]">
          <option value="object" ${h.type === 'object' ? 'selected' : ''}>📦 Objet / Décor</option>
          <option value="exit" ${h.type === 'exit' ? 'selected' : ''}>🚪 Sortie / Passage</option>
          <option value="npc" ${h.type === 'npc' ? 'selected' : ''}>👤 PNJ (Personnage)</option>
        </select>
      </label>
      <label class="flex items-center gap-2 pt-4 cursor-pointer">
        <input type="checkbox" ${h.visible !== false ? 'checked' : ''} onchange="updateHotspotField('visible', this.checked)" class="accent-[var(--primary)]" />
        <span>Visible au départ</span>
      </label>
    </div>

    ${h.type === 'npc' ? `
      <div class="grid grid-cols-2 gap-2 text-xs bg-[var(--background)] p-2.5 rounded border border-[var(--border)]">
        <label class="flex flex-col gap-1">
          <span class="text-[var(--muted-foreground)]">Apparence PNJ</span>
          <select onchange="updateHotspotField('npcPreset', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${npcOptions}</select>
        </label>
        <label class="flex flex-col gap-1">
          <span class="text-[var(--muted-foreground)]">Direction</span>
          <select onchange="updateHotspotField('facing', parseInt(this.value))" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
            <option value="-1" ${(h.facing || -1) === -1 ? 'selected' : ''}>← Gauche</option>
            <option value="1" ${h.facing === 1 ? 'selected' : ''}>→ Droite</option>
          </select>
        </label>
        <label class="flex flex-col gap-1">
          <span class="text-[var(--muted-foreground)]">Couleur texte</span>
          <input type="color" value="${h.speechColor || '#ffcf6b'}" onchange="updateHotspotField('speechColor', this.value)" class="w-full h-7 rounded border border-[var(--border)] cursor-pointer" />
        </label>
        <div class="flex flex-col gap-1 justify-end">
          <label class="text-center px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer">
            🖼 Sprite perso
            <input type="file" accept="image/*" class="hidden" onchange="uploadHotspotSprite(event)" />
          </label>
        </div>
        <button type="button" onclick="openCharacterGeneratorForNpc('${activeSceneId}', '${h.id}')" class="col-span-2 px-2 py-1.5 rounded text-xs font-semibold bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--primary)] hover:opacity-90">
          🧑 Personnaliser dans le Générateur de Personnages
        </button>
        <button type="button" onclick="openSpriteAnimEditorForNpc('${activeSceneId}', '${h.id}')" class="col-span-2 px-2 py-1.5 rounded text-xs font-medium bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]">
          🎞 Cycles de sprites animés ${typeof hasActiveSpriteAnim === 'function' && hasActiveSpriteAnim(h) ? '(Actifs ✓)' : '(Optionnel)'}
        </button>
      </div>
    ` : `
      <div class="grid grid-cols-2 gap-2 text-xs bg-[var(--background)] p-2.5 rounded border border-[var(--border)]">
        <label class="flex flex-col gap-1">
          <span class="text-[var(--muted-foreground)]">Icône pixel visible</span>
          <select onchange="updateHotspotField('iconSprite', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${iconOptions}</select>
        </label>
        <div class="flex flex-col gap-1 justify-end">
          <label class="text-center px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer">
            🖼 Image objet
            <input type="file" accept="image/*" class="hidden" onchange="uploadHotspotSprite(event)" />
          </label>
        </div>
      </div>
    `}

    <div class="grid grid-cols-4 gap-1.5 text-xs">
      <label class="flex flex-col gap-0.5"><span class="text-[var(--muted-foreground)]">X</span><input type="number" value="${h.x}" onchange="updateHotspotField('x', parseInt(this.value)||0)" class="px-1.5 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-mono" /></label>
      <label class="flex flex-col gap-0.5"><span class="text-[var(--muted-foreground)]">Y</span><input type="number" value="${h.y}" onchange="updateHotspotField('y', parseInt(this.value)||0)" class="px-1.5 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-mono" /></label>
      <label class="flex flex-col gap-0.5"><span class="text-[var(--muted-foreground)]">Larg.</span><input type="number" value="${h.w}" onchange="updateHotspotField('w', Math.max(8, parseInt(this.value)||16))" class="px-1.5 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-mono" /></label>
      <label class="flex flex-col gap-0.5"><span class="text-[var(--muted-foreground)]">Haut.</span><input type="number" value="${h.h}" onchange="updateHotspotField('h', Math.max(8, parseInt(this.value)||16))" class="px-1.5 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-mono" /></label>
    </div>

    <div class="grid grid-cols-2 gap-2 text-xs">
      <label class="flex flex-col gap-0.5">
        <span class="text-[var(--muted-foreground)]">Point d'approche X (Shift+clic)</span>
        <input type="number" value="${h.walkTo?.x ?? 160}" onchange="updateHotspotWalkTo('x', parseInt(this.value)||0)" class="px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-mono" />
      </label>
      <label class="flex flex-col gap-0.5">
        <span class="text-[var(--muted-foreground)]">Point d'approche Y</span>
        <input type="number" value="${h.walkTo?.y ?? 120}" onchange="updateHotspotWalkTo('y', parseInt(this.value)||0)" class="px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)] font-mono" />
      </label>
    </div>

    <div class="grid grid-cols-12 gap-1.5 items-end text-xs">
      <label class="col-span-10 flex flex-col gap-0.5">
        <span class="text-[var(--muted-foreground)]">🔊 Bruitage d'interaction (optionnel)</span>
        <select id="sel-hs-sfx" onchange="updateHotspotField('interactionSfx', this.value)" class="px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)]">
          <option value="" ${!h.interactionSfx ? 'selected' : ''}>(Auto selon le verbe / aucun)</option>
          <option value="none" ${h.interactionSfx === 'none' ? 'selected' : ''}>🔇 Silencieux</option>
          ${SFX_TYPES.map(s => `<option value="${s.id}" ${h.interactionSfx === s.id ? 'selected' : ''}>${escHtml(s.label)}</option>`).join('')}
        </select>
      </label>
      <button type="button" onclick="if(getSelectedHotspot()?.interactionSfx && getSelectedHotspot().interactionSfx!=='none') SoundEngine.playSfx(getSelectedHotspot().interactionSfx);" class="col-span-2 px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold" title="Écouter le bruitage">▶</button>
    </div>

    ${typeof renderHotspotVisualStatesHtml === 'function' ? renderHotspotVisualStatesHtml(h) : ''}

    <!-- INTERACTION RULES -->
    <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
      <div class="flex items-center justify-between">
        <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Règles d'interaction</h4>
        <button type="button" onclick="addInteractionRule()" class="px-2.5 py-1 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]">+ Règle</button>
      </div>
      <div id="inspector-rules" class="space-y-2.5">
        ${(h.interactions || []).map((rule, rIdx) => renderRuleCardHtml(rule, rIdx)).join('') || '<p class="text-xs text-[var(--muted-foreground)] italic">Aucune règle. Ajoutez-en une pour réagir aux verbes SCUMM.</p>'}
      </div>
    </div>
  `;
}

function renderFlagConditionOptions(selected) {
  const keys = Object.keys(project.flags || {});
  let html = `<option value="" ${!selected ? 'selected' : ''}>(Toujours)</option>`;
  keys.forEach(k => {
    html += `<option value="${escHtml(k)}" ${selected === k ? 'selected' : ''}>Si ${escHtml(k)} = VRAI</option>`;
    html += `<option value="!${escHtml(k)}" ${selected === '!' + k ? 'selected' : ''}>Si ${escHtml(k)} = FAUX</option>`;
  });
  return html;
}

function getCoinIconForVerb(verbId) {
  if (verbId === 'look') return '👁';
  if (verbId === 'talk') return '💀';
  return '✋';
}

function renderRuleCardHtml(rule, rIdx) {
  const verbOpts = project.verbs.map(v => `<option value="${v.id}" ${rule.verb === v.id ? 'selected' : ''}>${getCoinIconForVerb(v.id)} ${escHtml(v.label)}</option>`).join('');
  const itemOpts = `<option value="">(Sans objet)</option>` + project.items.map(it =>
    `<option value="${it.id}" ${rule.itemId === it.id ? 'selected' : ''}>avec ${escHtml(it.name)}</option>`).join('');
  const needsItem = rule.verb === 'use' || rule.verb === 'give';

  return `
    <div class="bg-[var(--background)] border border-[var(--border)] rounded-lg p-2.5 space-y-2 text-xs">
      <div class="flex items-center justify-between gap-1.5">
        <div class="flex flex-wrap items-center gap-1.5 flex-1">
          <select onchange="updateRuleField(${rIdx}, 'verb', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-semibold">${verbOpts}</select>
          ${needsItem ? `<select onchange="updateRuleField(${rIdx}, 'itemId', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts}</select>` : ''}
          <select onchange="updateRuleField(${rIdx}, 'condFlag', this.value)" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]">${renderFlagConditionOptions(rule.condFlag)}</select>
        </div>
        <button type="button" onclick="deleteRule(${rIdx})" class="px-1.5 py-0.5 rounded text-[var(--error)] hover:bg-[var(--card)]" title="Supprimer cette règle">✕</button>
      </div>

      <div class="space-y-1.5 pl-2 border-l-2 border-[var(--border)]">
        ${(rule.actions || []).map((act, aIdx) => renderActionRowHtml(rIdx, aIdx, act)).join('')}
        <button type="button" onclick="addRuleAction(${rIdx})" class="text-xs text-[var(--link)] hover:underline">+ Ajouter une action</button>
      </div>
    </div>
  `;
}

function renderActionRowHtml(rIdx, aIdx, act) {
  const typeOpts = ACTION_TYPES.map(t => `<option value="${t.id}" ${act.type === t.id ? 'selected' : ''}>${t.label}</option>`).join('');
  let detail = '';
  if (act.type === 'say_hero' || act.type === 'say_npc') {
    const hasVoice = !!act.voiceUrl;
    detail = `
      <div class="space-y-1">
        <input type="text" value="${escHtml(act.text || '')}" placeholder="Texte prononcé..." oninput="updateActionField(${rIdx},${aIdx},'text',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
        <div class="flex items-center gap-1">
          <label class="px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)] text-[10px] font-medium">
            🎙 ${hasVoice ? 'Changer voix ✓' : 'Piste vocale (.wav/.mp3)'}
            <input type="file" accept="audio/*" class="hidden" onchange="uploadActionVoiceFile(${rIdx},${aIdx},event)" />
          </label>
          ${hasVoice ? `
            <button type="button" onclick="SoundEngine.playVoiceTrack(getSelectedHotspot()?.interactions?.[${rIdx}]?.actions?.[${aIdx}]?.voiceUrl)" class="px-1.5 py-0.5 rounded bg-[#065f46] text-[#ecfdf5] text-[10px]" title="Écouter la voix">▶</button>
            <button type="button" onclick="clearActionVoiceFile(${rIdx},${aIdx})" class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--error)] text-[10px]" title="Retirer la voix">✕</button>
          ` : ''}
        </div>
      </div>`;
  } else if (act.type === 'dialogue') {
    const opts = project.dialogues.map(d => `<option value="${d.id}" ${act.target === d.id ? 'selected' : ''}>${escHtml(d.name)}</option>`).join('');
    detail = `<select onchange="updateActionField(${rIdx},${aIdx},'target',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>`;
  } else if (act.type === 'give_item' || act.type === 'remove_item') {
    const opts = project.items.map(it => `<option value="${it.id}" ${act.target === it.id ? 'selected' : ''}>${escHtml(it.name)}</option>`).join('');
    detail = `<select onchange="updateActionField(${rIdx},${aIdx},'target',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>`;
  } else if (act.type === 'set_flag') {
    const opts = Object.keys(project.flags).map(k => `<option value="${escHtml(k)}" ${act.target === k ? 'selected' : ''}>${escHtml(k)}</option>`).join('');
    detail = `
      <div class="flex gap-1">
        <select onchange="updateActionField(${rIdx},${aIdx},'target',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <select onchange="updateActionField(${rIdx},${aIdx},'value',this.value==='true')" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="true" ${act.value !== false ? 'selected' : ''}>= VRAI</option>
          <option value="false" ${act.value === false ? 'selected' : ''}>= FAUX</option>
        </select>
      </div>`;
  } else if (act.type === 'change_scene') {
    const opts = project.scenes.map(s => `<option value="${s.id}" ${act.target === s.id ? 'selected' : ''}>${escHtml(s.name)}</option>`).join('');
    detail = `
      <div class="grid grid-cols-4 gap-1">
        <select onchange="updateActionField(${rIdx},${aIdx},'target',this.value)" class="col-span-2 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <input type="number" value="${act.x ?? 160}" placeholder="X" onchange="updateActionField(${rIdx},${aIdx},'x',parseInt(this.value)||160)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
        <input type="number" value="${act.y ?? 122}" placeholder="Y" onchange="updateActionField(${rIdx},${aIdx},'y',parseInt(this.value)||122)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono" />
      </div>`;
  } else if (act.type === 'set_visible') {
    const sc = getActiveScene();
    const opts = (sc?.hotspots || []).map(h => `<option value="${h.id}" ${act.target === h.id ? 'selected' : ''}>${escHtml(h.name)}</option>`).join('');
    detail = `
      <div class="flex gap-1">
        <select onchange="updateActionField(${rIdx},${aIdx},'target',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <select onchange="updateActionField(${rIdx},${aIdx},'value',this.value==='true')" class="px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">
          <option value="false" ${act.value === false ? 'selected' : ''}>Cacher</option>
          <option value="true" ${act.value !== false ? 'selected' : ''}>Afficher</option>
        </select>
      </div>`;
  } else if (act.type === 'sfx') {
    const opts = SFX_TYPES.map(s => `<option value="${s.id}" ${act.value === s.id ? 'selected' : ''}>${s.label}</option>`).join('');
    detail = `<select onchange="updateActionField(${rIdx},${aIdx},'value',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>`;
  } else if (act.type === 'play_anim') {
    const sc = getActiveScene();
    const npcs = (sc?.hotspots || []).filter(hs => hs.type === 'npc');
    const targetVal = act.target || '__hero__';
    const targetObj = targetVal === '__hero__' ? project.hero : npcs.find(n => n.id === targetVal);
    const targetOpts = `<option value="__hero__" ${targetVal === '__hero__' ? 'selected' : ''}>🦸 Héros (${escHtml(project.hero?.name || 'Héros')})</option>` +
      npcs.map(n => `<option value="${n.id}" ${targetVal === n.id ? 'selected' : ''}>🧑 ${escHtml(n.name)}</option>`).join('');
    const cycleDefs = typeof getAllSpriteCycleDefs === 'function' ? getAllSpriteCycleDefs(targetObj?.spriteAnim) : [];
    const cycleOpts = cycleDefs.map(d =>
      `<option value="${escHtml(d.id)}" ${(act.cycleId || 'action') === d.id ? 'selected' : ''}>${d.icon} ${escHtml(d.label)}${d.custom ? ' (perso)' : ''}</option>`
    ).join('');
    detail = `
      <div class="grid grid-cols-12 gap-1">
        <select onchange="updateActionField(${rIdx},${aIdx},'target',this.value); renderInspector();" class="col-span-5 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${targetOpts}</select>
        <select onchange="updateActionField(${rIdx},${aIdx},'cycleId',this.value)" class="col-span-5 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${cycleOpts}</select>
        <input type="number" min="150" max="5000" step="50" value="${act.durationMs || 700}" title="Durée (ms)" onchange="updateActionField(${rIdx},${aIdx},'durationMs',Math.max(150, parseInt(this.value,10)||700))" class="col-span-2 px-1 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono text-[11px]" />
      </div>`;
  } else if (act.type === 'play_choreo') {
    const cuts = typeof ensureProjectCutscenes === 'function' ? ensureProjectCutscenes() : (project.cutscenes || []);
    const opts = cuts.length
      ? cuts.map(c => `<option value="${escHtml(c.id)}" ${act.target === c.id ? 'selected' : ''}>🎭 ${escHtml(c.name)} (${(c.steps || []).length} ét.)</option>`).join('')
      : `<option value="">(Aucune cinématique créée)</option>`;
    detail = `
      <div class="flex gap-1">
        <select onchange="updateActionField(${rIdx},${aIdx},'target',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${opts}</select>
        <button type="button" onclick="${act.target ? `openCutsceneEditorForId('${escHtml(act.target)}')` : 'createCutsceneForActiveScene(false)'}" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] shrink-0" title="Ouvrir l'éditeur de cinématiques">✎</button>
      </div>`;
  } else if (act.type === 'play_cutscene') {
    detail = `
      <div class="space-y-1">
        <input type="text" value="${escHtml(act.title || '')}" placeholder="Titre de la cut-scene..." oninput="updateActionField(${rIdx},${aIdx},'title',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-semibold" />
        <input type="text" value="${escHtml(act.text || '')}" placeholder="Sous-titre / narration..." oninput="updateActionField(${rIdx},${aIdx},'text',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
        <div class="flex gap-1">
          <input type="text" value="${escHtml(act.url || '')}" placeholder="URL .mp4/.webm (ou laisser vide pour aperçu storyboard)" oninput="updateActionField(${rIdx},${aIdx},'url',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-mono text-[11px]" />
          <label class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:opacity-90 shrink-0">
            🎬 Vidéo
            <input type="file" accept="video/mp4,video/webm,video/*" class="hidden" onchange="uploadActionCutsceneVideo(${rIdx},${aIdx},event)" />
          </label>
        </div>
      </div>`;
  } else if (act.type === 'victory') {
    detail = `
      <div class="space-y-1">
        <input type="text" value="${escHtml(act.title || 'Victoire !')}" placeholder="Titre de fin" oninput="updateActionField(${rIdx},${aIdx},'title',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
        <input type="text" value="${escHtml(act.text || '')}" placeholder="Message de fin..." oninput="updateActionField(${rIdx},${aIdx},'text',this.value)" class="w-full px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
      </div>`;
  }

  return `
    <div class="space-y-1">
      <div class="flex items-center gap-1">
        <select onchange="changeActionType(${rIdx},${aIdx},this.value)" class="flex-1 px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${typeOpts}</select>
        <button type="button" onclick="deleteRuleAction(${rIdx},${aIdx})" class="px-1.5 py-0.5 text-[var(--muted-foreground)] hover:text-[var(--error)]">✕</button>
      </div>
      ${detail}
    </div>
  `;
}

function uploadActionCutsceneVideo(rIdx, aIdx, evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  if (file.size > 12 * 1024 * 1024) {
    updateActionField(rIdx, aIdx, 'url', URL.createObjectURL(file));
    renderInspector();
    showToast(`🎬 Vidéo cut-scene « ${file.name} » chargée pour la session.`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    updateActionField(rIdx, aIdx, 'url', reader.result);
    renderInspector();
    showToast(`🎬 Vidéo cut-scene « ${file.name} » intégrée !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function uploadActionVoiceFile(rIdx, aIdx, evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  if (file.size > 12 * 1024 * 1024) {
    updateActionField(rIdx, aIdx, 'voiceUrl', URL.createObjectURL(file));
    renderInspector();
    showToast(`🎙 Piste vocale « ${file.name} » chargée pour la session.`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    updateActionField(rIdx, aIdx, 'voiceUrl', reader.result);
    renderInspector();
    showToast(`🎙 Piste vocale « ${file.name} » attachée !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}

function clearActionVoiceFile(rIdx, aIdx) {
  updateActionField(rIdx, aIdx, 'voiceUrl', '');
  renderInspector();
}

function updateHotspotField(field, val) {
  const h = getSelectedHotspot();
  if (!h) return;
  h[field] = val;
  if (field === 'type' && val === 'npc' && !h.npcPreset) h.npcPreset = 'captain';
  saveProject();
  renderHotspotList();
  renderEditorCanvas();
  if (field === 'type') renderInspector();
}

function updateHotspotWalkTo(axis, val) {
  const h = getSelectedHotspot();
  if (!h) return;
  if (!h.walkTo) h.walkTo = { x: 160, y: 120 };
  h.walkTo[axis] = val;
  saveProject();
  renderEditorCanvas();
}

function uploadHotspotSprite(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const h = getSelectedHotspot();
    if (!h) return;
    h.spriteDataUrl = reader.result;
    saveProject();
    const img = getCachedImage(h.spriteDataUrl);
    img.onload = () => renderEditorCanvas();
    renderEditorCanvas();
    showToast('Sprite personnalisé appliqué !');
  };
  reader.readAsDataURL(file);
}

function deleteSelectedHotspot() {
  const sc = getActiveScene();
  if (!sc || !selectedHotspotId) return;
  sc.hotspots = sc.hotspots.filter(h => h.id !== selectedHotspotId);
  selectedHotspotId = null;
  saveProject();
  refreshSceneEditor();
  showToast('Élément supprimé');
}

function addInteractionRule() {
  const h = getSelectedHotspot();
  if (!h) return;
  if (!h.interactions) h.interactions = [];
  h.interactions.push({
    id: uid('r'),
    verb: h.type === 'npc' ? 'talk' : 'look',
    itemId: '',
    condFlag: '',
    actions: [{ type: 'say_hero', text: 'Intéressant...' }]
  });
  saveProject();
  renderHotspotList();
  renderInspector();
}

function deleteRule(rIdx) {
  const h = getSelectedHotspot();
  if (!h) return;
  h.interactions.splice(rIdx, 1);
  saveProject();
  renderHotspotList();
  renderInspector();
}

function updateRuleField(rIdx, field, val) {
  const h = getSelectedHotspot();
  if (!h) return;
  h.interactions[rIdx][field] = val;
  saveProject();
  if (field === 'verb') renderInspector();
}

function addRuleAction(rIdx) {
  const h = getSelectedHotspot();
  if (!h) return;
  h.interactions[rIdx].actions.push({ type: 'say_hero', text: '' });
  saveProject();
  renderInspector();
}

function deleteRuleAction(rIdx, aIdx) {
  const h = getSelectedHotspot();
  if (!h) return;
  h.interactions[rIdx].actions.splice(aIdx, 1);
  saveProject();
  renderInspector();
}

function changeActionType(rIdx, aIdx, newType) {
  const h = getSelectedHotspot();
  if (!h) return;
  const defaults = {
    say_hero: { type: 'say_hero', text: '' },
    say_npc: { type: 'say_npc', text: '' },
    dialogue: { type: 'dialogue', target: project.dialogues[0]?.id || '' },
    give_item: { type: 'give_item', target: project.items[0]?.id || '' },
    remove_item: { type: 'remove_item', target: project.items[0]?.id || '' },
    set_flag: { type: 'set_flag', target: Object.keys(project.flags)[0] || '', value: true },
    change_scene: { type: 'change_scene', target: project.scenes[0]?.id || '', x: 160, y: 122 },
    set_visible: { type: 'set_visible', target: h.id, value: false },
    sfx: { type: 'sfx', value: 'pickup' },
    play_anim: { type: 'play_anim', target: '__hero__', cycleId: 'action', durationMs: 700 },
    play_choreo: { type: 'play_choreo', target: (project.cutscenes && project.cutscenes[0]?.id) || '' },
    victory: { type: 'victory', title: 'Victoire !', text: 'Vous avez terminé cette aventure !' }
  };
  h.interactions[rIdx].actions[aIdx] = defaults[newType] || { type: newType };
  saveProject();
  renderInspector();
}

function updateActionField(rIdx, aIdx, field, val) {
  const h = getSelectedHotspot();
  if (!h) return;
  h.interactions[rIdx].actions[aIdx][field] = val;
  saveProject();
}
