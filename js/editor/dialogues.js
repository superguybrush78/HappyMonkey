/**
 * HappyMonkey — Onglet Dialogues : éditeur d’arbres ramifiés.
 * Fichier : js/editor/dialogues.js
 */

function renderDialoguesTab() {
  const list = document.getElementById('dialogue-list');
  list.innerHTML = project.dialogues.map(d => {
    const active = d.id === activeDialogueId;
    return `
      <button type="button" onclick="selectDialogue('${d.id}')"
        class="w-full text-left px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold' : 'hover:bg-[var(--card)]'}">
        <span class="truncate">💬 ${escHtml(d.name)}</span>
        <span class="font-mono opacity-70">${d.nodes.length}</span>
      </button>`;
  }).join('');

  const main = document.getElementById('dialogue-editor-main');
  const dlg = project.dialogues.find(d => d.id === activeDialogueId) || project.dialogues[0];
  if (!dlg) {
    main.innerHTML = '<p class="text-xs text-[var(--muted-foreground)]">Créez un arbre de dialogue pour commencer.</p>';
    return;
  }
  activeDialogueId = dlg.id;

  const nodeOptions = (sel) => `<option value="END" ${sel === 'END' ? 'selected' : ''}>⏹ Fin du dialogue</option>` +
    dlg.nodes.map((n, i) => `<option value="${n.id}" ${sel === n.id ? 'selected' : ''}>↳ Nœud #${i + 1}: ${escHtml(n.npcText.slice(0, 26))}</option>`).join('');
  const itemOpts = (sel) => `<option value="">(Aucun)</option>` + project.items.map(it =>
    `<option value="${it.id}" ${sel === it.id ? 'selected' : ''}>${escHtml(it.name)}</option>`).join('');
  const flagOpts = (sel) => `<option value="">(Aucun)</option>` + Object.keys(project.flags).map(k =>
    `<option value="${escHtml(k)}" ${sel === k ? 'selected' : ''}>${escHtml(k)}</option>`).join('');

  main.innerHTML = `
    <div class="max-w-4xl space-y-4">
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 flex flex-wrap items-end justify-between gap-3 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <label class="flex flex-col gap-1">
            <span class="text-[var(--muted-foreground)]">Nom du dialogue</span>
            <input type="text" value="${escHtml(dlg.name)}" oninput="updateDialogueMeta('name', this.value)" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)] font-semibold" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-[var(--muted-foreground)]">Interlocuteur (PNJ)</span>
            <input type="text" value="${escHtml(dlg.speakerName)}" oninput="updateDialogueMeta('speakerName', this.value)" class="px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-[var(--muted-foreground)]">Couleur texte PNJ</span>
            <input type="color" value="${dlg.speakerColor || '#ffcf6b'}" onchange="updateDialogueMeta('speakerColor', this.value)" class="w-full h-8 rounded border border-[var(--border)] cursor-pointer" />
          </label>
        </div>
        <div class="flex gap-2">
          <button type="button" onclick="addDialogueNode()" class="px-3 py-1.5 rounded font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]">+ Nœud</button>
          <button type="button" onclick="deleteActiveDialogue()" class="px-2.5 py-1.5 rounded bg-[var(--secondary)] text-[var(--error)] border border-[var(--border)]">Supprimer</button>
        </div>
      </div>

      <!-- ENCART VIDÉO / PORTRAIT DE CONVERSATION (PiP) & PROMPTS HAPPYSCENAR -->
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-lg p-3.5 space-y-2 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold">📹 Encart Vidéo / Portrait de Conversation (PiP)</span>
          <div class="flex flex-wrap items-center gap-1.5">
            <select data-prompt-engine-select onchange="setPromptEngine(this.value)" class="px-1.5 py-1 rounded bg-[var(--background)] border border-[var(--border)] text-[11px] font-medium" title="Calibrer les prompts pour ce moteur IA">
              <option value="nanobanana">🍌 Nano Banana</option>
              <option value="midjourney">🎨 Midjourney v6.1</option>
              <option value="flux">⚡ Flux</option>
            </select>
            <button type="button" data-prompt-lang-toggle onclick="togglePromptLang()" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold text-[11px]">🇬🇧 EN → FR</button>
            <button type="button" onclick="copyAdaptedDialoguePrompt('portrait')" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] font-medium text-[11px]">🖼️ Portrait</button>
            <button type="button" onclick="copyAdaptedDialoguePrompt('inset')" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] font-medium text-[11px]">🎬 Encart Vidéo</button>
            <button type="button" onclick="copyAdaptedDialoguePrompt('fullbody')" class="px-2 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] hover:border-[var(--primary)] font-medium text-[11px]">🧑 Sprite En Pied</button>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
          <input type="text" value="${escHtml(dlg.videoUrl || '')}" placeholder="URL vidéo encart conversation (.mp4 / .webm — boucle pendant le dialogue)..." oninput="updateDialogueMeta('videoUrl', this.value)" class="sm:col-span-6 px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)] font-mono text-[11px]" />
          <label class="sm:col-span-3 text-center px-2 py-1.5 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:opacity-90 font-medium">
            📹 Importer .mp4/.webm
            <input type="file" accept="video/mp4,video/webm,video/*" class="hidden" onchange="uploadDialogueMedia('videoUrl', event)" />
          </label>
          <label class="sm:col-span-3 text-center px-2 py-1.5 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:opacity-90 font-medium">
            🖼 Portrait cinéma
            <input type="file" accept="image/*" class="hidden" onchange="uploadDialogueMedia('portraitUrl', event)" />
          </label>
        </div>
        <textarea rows="2" placeholder="Prompt vidéo / image HappyScenar de cet interlocuteur..." oninput="updateDialogueMeta('videoPrompt', this.value)" class="w-full px-2 py-1.5 rounded bg-[var(--background)] border border-[var(--border)] font-mono text-[11px]">${escHtml(dlg.videoPrompt || dlg.imagePrompt || '')}</textarea>
      </div>

      <div class="space-y-3">
        ${dlg.nodes.map((node, nIdx) => `
          <div class="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 space-y-3 text-xs">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded font-mono font-bold bg-[var(--secondary)]">Nœud #${nIdx + 1}</span>
                ${node.id === dlg.startNodeId ? '<span class="text-[var(--success)] font-semibold">★ Début</span>' : `<button type="button" onclick="setDialogueStartNode('${node.id}')" class="text-[var(--link)] hover:underline">Définir comme début</button>`}
              </div>
              ${dlg.nodes.length > 1 ? `<button type="button" onclick="deleteDialogueNode(${nIdx})" class="text-[var(--error)] hover:underline">Supprimer nœud</button>` : ''}
            </div>

            <label class="flex flex-col gap-1">
              <span class="text-[var(--muted-foreground)]">Réplique d'ouverture du PNJ</span>
              <input type="text" value="${escHtml(node.npcText)}" oninput="updateNodeField(${nIdx},'npcText',this.value)" class="px-2.5 py-1.5 rounded bg-[var(--background)] border border-[var(--border)]" />
              <div class="flex items-center gap-1 pt-0.5">
                <label class="px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)] text-[10px] font-medium">
                  🎙 ${node.npcVoiceUrl ? 'Changer voix PNJ ✓' : 'Piste vocale PNJ (.wav/.mp3)'}
                  <input type="file" accept="audio/*" class="hidden" onchange="uploadDialogueVoice('node',${nIdx},0,'npcVoiceUrl',event)" />
                </label>
                ${node.npcVoiceUrl ? `
                  <button type="button" onclick="SoundEngine.playVoiceTrack(project.dialogues.find(x=>x.id===activeDialogueId)?.nodes?.[${nIdx}]?.npcVoiceUrl)" class="px-1.5 py-0.5 rounded bg-[#065f46] text-[#ecfdf5] text-[10px]" title="Écouter">▶</button>
                  <button type="button" onclick="clearDialogueVoice('node',${nIdx},0,'npcVoiceUrl')" class="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--error)] text-[10px]" title="Retirer">✕</button>
                ` : ''}
              </div>
            </label>

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="font-semibold text-[var(--muted-foreground)]">Choix du joueur</span>
                <button type="button" onclick="addDialogueChoice(${nIdx})" class="text-[var(--link)] hover:underline">+ Ajouter un choix</button>
              </div>
              ${node.choices.map((ch, cIdx) => `
                <div class="bg-[var(--background)] border border-[var(--border)] rounded p-2.5 space-y-2">
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-[var(--muted-foreground)]">${cIdx + 1}.</span>
                    <input type="text" value="${escHtml(ch.text)}" placeholder="Texte du choix du héros..." oninput="updateChoiceField(${nIdx},${cIdx},'text',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)] font-medium" />
                    <label class="px-1.5 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)] text-[10px] shrink-0" title="Voix du Héros pour ce choix">
                      🎙${ch.heroVoiceUrl ? '✓' : ''}
                      <input type="file" accept="audio/*" class="hidden" onchange="uploadDialogueVoice('choice',${nIdx},${cIdx},'heroVoiceUrl',event)" />
                    </label>
                    ${ch.heroVoiceUrl ? `<button type="button" onclick="clearDialogueVoice('choice',${nIdx},${cIdx},'heroVoiceUrl')" class="text-[var(--error)] text-[10px]" title="Retirer voix héros">✕</button>` : ''}
                    <button type="button" onclick="deleteDialogueChoice(${nIdx},${cIdx})" class="text-[var(--error)] px-1">✕</button>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <input type="text" value="${escHtml(ch.npcReply)}" placeholder="Réponse du PNJ..." oninput="updateChoiceField(${nIdx},${cIdx},'npcReply',this.value)" class="flex-1 px-2 py-1 rounded bg-[var(--card)] border border-[var(--border)]" />
                    <label class="px-1.5 py-1 rounded bg-[var(--secondary)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)] text-[10px] shrink-0" title="Voix de la réponse PNJ">
                      🎙${ch.npcVoiceUrl ? '✓' : ''}
                      <input type="file" accept="audio/*" class="hidden" onchange="uploadDialogueVoice('choice',${nIdx},${cIdx},'npcVoiceUrl',event)" />
                    </label>
                    ${ch.npcVoiceUrl ? `<button type="button" onclick="SoundEngine.playVoiceTrack(project.dialogues.find(x=>x.id===activeDialogueId)?.nodes?.[${nIdx}]?.choices?.[${cIdx}]?.npcVoiceUrl)" class="px-1.5 py-0.5 rounded bg-[#065f46] text-[#ecfdf5] text-[10px]" title="Écouter">▶</button><button type="button" onclick="clearDialogueVoice('choice',${nIdx},${cIdx},'npcVoiceUrl')" class="text-[var(--error)] text-[10px]" title="Retirer voix PNJ">✕</button>` : ''}
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    <label class="flex flex-col gap-0.5">
                      <span class="text-[var(--muted-foreground)]">Aller vers</span>
                      <select onchange="updateChoiceField(${nIdx},${cIdx},'nextNodeId',this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${nodeOptions(ch.nextNodeId)}</select>
                    </label>
                    <label class="flex flex-col gap-0.5">
                      <span class="text-[var(--muted-foreground)]">Condition flag</span>
                      <select onchange="updateChoiceField(${nIdx},${cIdx},'condFlag',this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${renderFlagConditionOptions(ch.condFlag)}</select>
                    </label>
                    <label class="flex flex-col gap-0.5">
                      <span class="text-[var(--muted-foreground)]">Condition objet</span>
                      <select onchange="updateChoiceField(${nIdx},${cIdx},'condItem',this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts(ch.condItem)}</select>
                    </label>
                    <label class="flex flex-col gap-0.5">
                      <span class="text-[var(--muted-foreground)]">Active flag</span>
                      <select onchange="updateChoiceField(${nIdx},${cIdx},'setFlag',this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${flagOpts(ch.setFlag)}</select>
                    </label>
                  </div>
                  <div class="grid grid-cols-2 gap-1.5">
                    <label class="flex flex-col gap-0.5">
                      <span class="text-[var(--muted-foreground)]">Donne l'objet</span>
                      <select onchange="updateChoiceField(${nIdx},${cIdx},'giveItem',this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts(ch.giveItem)}</select>
                    </label>
                    <label class="flex flex-col gap-0.5">
                      <span class="text-[var(--muted-foreground)]">Retire l'objet</span>
                      <select onchange="updateChoiceField(${nIdx},${cIdx},'removeItem',this.value)" class="px-1.5 py-1 rounded bg-[var(--card)] border border-[var(--border)]">${itemOpts(ch.removeItem)}</select>
                    </label>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  if (typeof syncPromptControlBars === 'function') syncPromptControlBars();
}

function selectDialogue(id) { activeDialogueId = id; renderDialoguesTab(); }
function uploadDialogueMedia(field, evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  if (field === 'videoUrl' && file.size > 12 * 1024 * 1024) {
    d[field] = URL.createObjectURL(file);
    renderDialoguesTab();
    showToast(`📹 Vidéo d'encart « ${file.name} » chargée pour la session.`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    d[field] = reader.result;
    saveProject();
    renderDialoguesTab();
    showToast(field === 'videoUrl' ? `📹 Vidéo d'encart « ${file.name} » attachée !` : `🖼 Portrait cinéma « ${file.name} » attaché !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}
function copyAdaptedDialoguePrompt(mode) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  const raw = mode === 'inset'
    ? (d.videoPrompt || d.imagePrompt || d.speakerName || d.name)
    : (d.imagePrompt || d.videoPrompt || d.speakerName || d.name);
  const kind = mode === 'fullbody' ? 'char_fullbody' : (mode === 'portrait' ? 'char_portrait' : 'char_video_inset');
  const label = mode === 'fullbody' ? 'Sprite En Pied' : (mode === 'portrait' ? 'Portrait Dialogue' : 'Encart Vidéo');
  const txt = buildAdaptedPointClickPrompt(kind, raw, d.speakerName || d.name);
  const langTag = (typeof getPromptLang === 'function' ? getPromptLang() : 'en').toUpperCase();
  copyTextWithFeedback(txt, `✨ Prompt ${label} (${langTag}) copié !`);
}
function addNewDialogue() {
  const nid = uid('n');
  const d = {
    id: uid('dlg'), name: 'Nouveau Dialogue', speakerName: 'Pirate', speakerColor: '#ffcf6b', startNodeId: nid,
    nodes: [{ id: nid, npcText: "Ohé ! Que veux-tu ?", choices: [{ id: uid('c'), text: "Rien, au revoir !", npcReply: "À la revoyure !", nextNodeId: 'END', condFlag: '', condItem: '', setFlag: '', giveItem: '' }] }]
  };
  project.dialogues.push(d);
  activeDialogueId = d.id;
  saveProject();
  renderDialoguesTab();
}
function deleteActiveDialogue() {
  project.dialogues = project.dialogues.filter(d => d.id !== activeDialogueId);
  activeDialogueId = project.dialogues[0]?.id || null;
  saveProject();
  renderDialoguesTab();
}
function updateDialogueMeta(field, val) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d[field] = val;
  saveProject();
  if (field === 'name') renderDialoguesTab();
}
function addDialogueNode() {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d.nodes.push({ id: uid('n'), npcText: "Et ensuite ?", choices: [{ id: uid('c'), text: "Retour", npcReply: "Très bien.", nextNodeId: d.startNodeId, condFlag: '', condItem: '', setFlag: '', giveItem: '' }] });
  saveProject();
  renderDialoguesTab();
}
function deleteDialogueNode(nIdx) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d || d.nodes.length <= 1) return;
  d.nodes.splice(nIdx, 1);
  if (!d.nodes.some(n => n.id === d.startNodeId)) d.startNodeId = d.nodes[0].id;
  saveProject();
  renderDialoguesTab();
}
function setDialogueStartNode(nid) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d.startNodeId = nid;
  saveProject();
  renderDialoguesTab();
}
function updateNodeField(nIdx, field, val) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d.nodes[nIdx][field] = val;
  saveProject();
}
function addDialogueChoice(nIdx) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d.nodes[nIdx].choices.push({ id: uid('c'), text: "Nouvelle question", npcReply: "Bonne question !", nextNodeId: d.nodes[nIdx].id, condFlag: '', condItem: '', setFlag: '', giveItem: '' });
  saveProject();
  renderDialoguesTab();
}
function deleteDialogueChoice(nIdx, cIdx) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d.nodes[nIdx].choices.splice(cIdx, 1);
  saveProject();
  renderDialoguesTab();
}
function updateChoiceField(nIdx, cIdx, field, val) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d) return;
  d.nodes[nIdx].choices[cIdx][field] = val;
  saveProject();
}
function uploadDialogueVoice(scope, nIdx, cIdx, field, evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d || !d.nodes[nIdx]) return;
  const assign = (val) => {
    if (scope === 'node') d.nodes[nIdx][field] = val;
    else if (d.nodes[nIdx].choices?.[cIdx]) d.nodes[nIdx].choices[cIdx][field] = val;
    saveProject();
    renderDialoguesTab();
  };
  if (file.size > 12 * 1024 * 1024) {
    assign(URL.createObjectURL(file));
    showToast(`🎙 Piste vocale « ${file.name} » chargée pour la session.`);
    evt.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    assign(reader.result);
    showToast(`🎙 Piste vocale « ${file.name} » attachée !`);
  };
  reader.readAsDataURL(file);
  evt.target.value = '';
}
function clearDialogueVoice(scope, nIdx, cIdx, field) {
  const d = project.dialogues.find(x => x.id === activeDialogueId);
  if (!d || !d.nodes[nIdx]) return;
  if (scope === 'node') d.nodes[nIdx][field] = '';
  else if (d.nodes[nIdx].choices?.[cIdx]) d.nodes[nIdx].choices[cIdx][field] = '';
  saveProject();
  renderDialoguesTab();
}
