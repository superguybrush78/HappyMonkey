/**
 * HappyMonkey — Synchronisation HappyScenar → projet (collage, fichier).
 * Fichier : js/bridge/sync-happyscenar.js
 */

function syncHappyScenarIntoProject(hs) {
  if (!isHappyScenarJson(hs)) return null;
  const stats = { updatedScenes: 0, addedScenes: 0, updatedChars: 0, addedChars: 0, updatedItems: 0, addedItems: 0, updatedFacts: 0, addedFacts: 0, promptsSynced: 0 };
  const norm = s => String(s || '').trim().toLowerCase();
  const validImg = u => isValidMediaRef(u) ? u : '';
  const applyVoiceFields = (target, srcObj) => {
    const vf = extractHappyVoiceFields(srcObj);
    Object.keys(vf).forEach(k => { target[k] = vf[k]; });
  };

  project.happySource = Object.assign({}, project.happySource || {}, {
    genre: hs.genre || project.happySource?.genre || 'fantasy',
    logline: hs.logline || project.happySource?.logline || '',
    theme: hs.theme || project.happySource?.theme || '',
    aiStyle: hs.aiStyle || project.happySource?.aiStyle || '',
    stepAnswers: hs.stepAnswers || project.happySource?.stepAnswers || {},
    freeDraft: hs.freeDraft || project.happySource?.freeDraft || '',
    moodboard: hs.moodboard || project.happySource?.moodboard || [],
    canonFacts: Array.isArray(project.happySource?.canonFacts) ? project.happySource.canonFacts : [],
    scenes: (hs.scenes && typeof hs.scenes === 'object' && !Array.isArray(hs.scenes))
      ? JSON.parse(JSON.stringify(hs.scenes))
      : (project.happySource?.scenes || null)
  });

  // 1. Sync Scenes (preserve walkbox, spawn, hotspots, interactions; also harvest hs.scenes prompts & videoUrl)
  const beatByLocId = {};
  if (hs.scenes && typeof hs.scenes === 'object' && !Array.isArray(hs.scenes)) {
    Object.keys(hs.scenes).sort((a, b) => Number(a) - Number(b)).forEach(stepKey => {
      const arr = hs.scenes[stepKey];
      if (!Array.isArray(arr)) return;
      arr.forEach(b => {
        if (b && b.locationId != null && !beatByLocId[b.locationId]) {
          beatByLocId[b.locationId] = { ...b, _step: Number(stepKey) || null };
        } else if (b && b.locationId != null && beatByLocId[b.locationId]) {
          const prev = beatByLocId[b.locationId];
          if (!prev.imagePrompt && b.imagePrompt) prev.imagePrompt = b.imagePrompt;
          if (!prev.videoPrompt && b.videoPrompt) prev.videoPrompt = b.videoPrompt;
          if (!prev.videoUrl && b.videoUrl) prev.videoUrl = b.videoUrl;
        }
      });
    });
  }
  const locIdToSceneId = {};
  (hs.locations || []).forEach((loc, idx) => {
    const bg = pickBgForHappyLocation(loc, hs.genre);
    const linkedBeat = beatByLocId[loc.id] || null;
    const effImgPrompt = loc.imagePrompt || linkedBeat?.imagePrompt || '';
    const effVidPrompt = loc.videoPrompt || linkedBeat?.videoPrompt || '';
    const effVideoUrl = loc.videoUrl || loc.cutsceneUrl || linkedBeat?.videoUrl || '';
    const existing = (project.scenes || []).find(s =>
      (loc.id != null && s.happyLocId === loc.id) || (norm(s.name) && norm(s.name) === norm(loc.name))
    );
    if (existing) {
      locIdToSceneId[loc.id] = existing.id;
      if (loc.id != null) existing.happyLocId = loc.id;
      if (linkedBeat?._step != null) existing.happyStep = linkedBeat._step;
      if (linkedBeat?.id != null) existing.happySceneId = linkedBeat.id;
      if (loc.description) existing.happyDescription = loc.description;
      if (loc.styleLock) existing.styleLock = loc.styleLock;
      if (effImgPrompt) { existing.imagePrompt = effImgPrompt; stats.promptsSynced++; }
      if (effVidPrompt) { existing.videoPrompt = effVidPrompt; stats.promptsSynced++; }
      if (linkedBeat?.imagePrompt) existing.sceneImagePrompt = linkedBeat.imagePrompt;
      if (linkedBeat?.videoPrompt) existing.sceneVideoPrompt = linkedBeat.videoPrompt;
      if (effVideoUrl) {
        existing.introCutsceneUrl = effVideoUrl;
        existing.videoUrl = effVideoUrl;
      }
      const img = validImg(loc.image);
      if (img) {
        existing.bgDataUrl = img;
        existing.bgPreset = 'custom';
      }
      if (bg.lightMood) existing.happyLightMood = bg.lightMood;
      stats.updatedScenes++;
    } else {
      const sid = 'scene_hs_' + (loc.id || uid('loc'));
      locIdToSceneId[loc.id] = sid;
      project.scenes.push({
        id: sid,
        name: loc.name || `Lieu ${project.scenes.length + 1}`,
        bgPreset: bg.bgPreset,
        bgDataUrl: bg.bgDataUrl,
        happyLightMood: bg.lightMood || 'desert',
        happyLocId: loc.id,
        happyStep: linkedBeat?._step ?? null,
        happySceneId: linkedBeat?.id ?? null,
        happyDescription: loc.description || '',
        styleLock: loc.styleLock || '',
        imagePrompt: effImgPrompt,
        videoPrompt: effVidPrompt,
        sceneImagePrompt: linkedBeat?.imagePrompt || '',
        sceneVideoPrompt: linkedBeat?.videoPrompt || '',
        introCutsceneUrl: effVideoUrl,
        videoUrl: effVideoUrl,
        spawn: { x: 86, y: 126 },
        walkScale: { min: 0.72, max: 1.15 },
        walkbox: [{ x: 18, y: 102 }, { x: 302, y: 102 }, { x: 308, y: 144 }, { x: 12, y: 144 }],
        hotspots: []
      });
      if (effImgPrompt || effVidPrompt) stats.promptsSynced++;
      stats.addedScenes++;
    }
  });

  // 2. Sync Hero & NPCs (preserve hotspot coordinates, walkTo, rules & custom dialogue trees)
  const chars = Array.isArray(hs.characters) ? hs.characters : [];
  const heroChar = chars.find(c => /h[eé]ros|protagoniste|hero|lead/i.test(c.archetype || '')) || chars[0];
  if (heroChar && project.hero) {
    if (heroChar.id != null) project.hero.happyCharId = heroChar.id;
    if (heroChar.imagePrompt) { project.hero.imagePrompt = heroChar.imagePrompt; stats.promptsSynced++; }
    if (heroChar.videoPrompt) { project.hero.videoPrompt = heroChar.videoPrompt; stats.promptsSynced++; }
    if (heroChar.videoUrl) project.hero.videoUrl = heroChar.videoUrl;
    applyVoiceFields(project.hero, heroChar);
    const hImg = validImg(heroChar.image);
    if (hImg) project.hero.portraitUrl = hImg;
    if (heroChar.spStudioConfig) {
      project.hero.charConfig = generateCharConfigFromHappyChar(heroChar, hs.genre, 0);
    }
    stats.updatedChars++;
  }

  const npcs = chars.filter(c => c !== heroChar);
  const speechColors = ['#ffcf6b', '#8ef5c8', '#7dd3fc', '#f0a6ff', '#fca5a5', '#fde047'];
  npcs.forEach((ch, idx) => {
    const chImg = validImg(ch.image);
    const matchedNpcs = [];
    (project.scenes || []).forEach(sc => {
      (sc.hotspots || []).forEach(h => {
        if (h.type === 'npc' && ((ch.id != null && h.happyCharId === ch.id) || (norm(h.name) && norm(h.name) === norm(ch.name)))) {
          matchedNpcs.push(h);
        }
      });
    });
    const matchedDlgIds = new Set(matchedNpcs.map(h => h.dialogueId).filter(Boolean));
    const matchedDlgs = (project.dialogues || []).filter(d =>
      matchedDlgIds.has(d.id) || (norm(d.speakerName) && norm(d.speakerName) === norm(ch.name)) || (norm(d.name) && norm(d.name) === norm(ch.name))
    );

    if (matchedNpcs.length > 0 || matchedDlgs.length > 0) {
      matchedNpcs.forEach(matchedNpc => {
        if (ch.id != null) matchedNpc.happyCharId = ch.id;
        if (ch.archetype) matchedNpc.happyArchetype = ch.archetype;
        if (ch.want || ch.goal) matchedNpc.happyGoal = ch.want || ch.goal;
        if (ch.imagePrompt) matchedNpc.imagePrompt = ch.imagePrompt;
        if (ch.videoPrompt) matchedNpc.videoPrompt = ch.videoPrompt;
        if (ch.videoUrl) matchedNpc.videoUrl = ch.videoUrl;
        applyVoiceFields(matchedNpc, ch);
        if (chImg) matchedNpc.happyPortraitUrl = chImg;
        if (ch.spStudioConfig) {
          matchedNpc.charConfig = generateCharConfigFromHappyChar(ch, hs.genre, idx + 1);
        }
      });
      matchedDlgs.forEach(matchedDlg => {
        if (chImg) matchedDlg.portraitUrl = chImg;
        if (ch.videoUrl) matchedDlg.videoUrl = ch.videoUrl;
        if (ch.imagePrompt) matchedDlg.imagePrompt = ch.imagePrompt;
        if (ch.videoPrompt) matchedDlg.videoPrompt = ch.videoPrompt;
        applyVoiceFields(matchedDlg, ch);
      });
      if (ch.imagePrompt) stats.promptsSynced++;
      if (ch.videoPrompt) stats.promptsSynced++;
      stats.updatedChars++;
    } else if (project.scenes.length > 0) {
      const targetSc = project.scenes[idx % project.scenes.length];
      const color = speechColors[idx % speechColors.length];
      const dlgId = 'dlg_hs_' + (ch.id || uid('dlg'));
      const npcVoice = extractHappyVoiceFields(ch);
      project.dialogues.push({
        id: dlgId,
        name: ch.name || `PNJ ${idx + 1}`,
        speakerName: ch.name || `PNJ ${idx + 1}`,
        speakerColor: color,
        portraitUrl: chImg,
        videoUrl: ch.videoUrl || '',
        imagePrompt: ch.imagePrompt || '',
        videoPrompt: ch.videoPrompt || '',
        ...npcVoice,
        startNodeId: 'n_root',
        nodes: [{
          id: 'n_root',
          npcText: `${ch.name} vous observe. (${ch.archetype || 'Personnage'})`,
          choices: [
            { id: uid('c'), text: `Que faites-vous ici ?`, npcReply: (ch.want || "J'attends la suite du scénario.").slice(0, 160), nextNodeId: 'n_root', condFlag: '', condItem: '', setFlag: '', giveItem: '' },
            { id: uid('c'), text: `À plus tard.`, npcReply: `À bientôt.`, nextNodeId: 'END', condFlag: '', condItem: '', setFlag: '', giveItem: '' }
          ]
        }]
      });
      const nx = 110 + ((idx * 48) % 140);
      targetSc.hotspots.push({
        id: uid('hs_npc'),
        name: ch.name || `PNJ ${idx + 1}`,
        type: 'npc',
        npcPreset: pickNpcPresetForHappyChar(ch, idx),
        charConfig: generateCharConfigFromHappyChar(ch, hs.genre, idx + 1),
        facing: nx > 160 ? -1 : 1,
        speechColor: color,
        spriteDataUrl: (!ch.spStudioConfig && chImg) ? chImg : '',
        happyPortraitUrl: chImg,
        videoUrl: ch.videoUrl || '',
        imagePrompt: ch.imagePrompt || '',
        videoPrompt: ch.videoPrompt || '',
        ...npcVoice,
        dialogueId: dlgId,
        happyCharId: ch.id,
        happyArchetype: ch.archetype || '',
        happyGoal: ch.want || ch.goal || '',
        x: nx, y: 80, w: 22, h: 38,
        walkTo: { x: Math.max(24, nx - 24), y: 120 },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'talk', itemId: '', condFlag: '', actions: [{ type: 'dialogue', target: dlgId }] },
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: `${ch.name} (${ch.archetype || 'PNJ'}).` }] }
        ]
      });
      if (ch.imagePrompt || ch.videoPrompt) stats.promptsSynced++;
      stats.addedChars++;
    }
  });

  // 3. Sync Items (preserve IDs, combinations, ownership)
  (hs.items || []).forEach((it, idx) => {
    const existing = (project.items || []).find(x =>
      (it.id != null && x.happyItemId === it.id) || (norm(x.name) && norm(x.name) === norm(it.name))
    );
    const itImg = validImg(it.image);
    if (existing) {
      if (it.id != null) existing.happyItemId = it.id;
      if (it.category) existing.happyCategory = it.category;
      if (it.styleLock) existing.styleLock = it.styleLock;
      if (itImg) existing.customIcon = itImg;
      if (it.imagePrompt) { existing.imagePrompt = it.imagePrompt; stats.promptsSynced++; }
      if (it.videoPrompt) { existing.videoPrompt = it.videoPrompt; stats.promptsSynced++; }
      if (it.description && !existing.description) existing.description = it.description.slice(0, 180);
      stats.updatedItems++;
    } else {
      project.items.push({
        id: 'item_hs_' + (it.id || uid('item')),
        name: it.name || `Objet ${idx + 1}`,
        icon: pickIconForHappyItem(it),
        customIcon: itImg,
        description: (it.description || it.significance || `Objet clé : ${it.name}.`).slice(0, 180),
        startOwned: heroChar && it.ownerCharId === heroChar.id,
        happyItemId: it.id,
        happyCategory: it.category || '',
        styleLock: it.styleLock || '',
        imagePrompt: it.imagePrompt || '',
        videoPrompt: it.videoPrompt || ''
      });
      if (it.imagePrompt || it.videoPrompt) stats.promptsSynced++;
      stats.addedItems++;
    }
  });

  // 4. Sync Canon Facts (preserve image, imagePrompt, videoPrompt, details, timeframe & flags)
  const existingFacts = Array.isArray(project.happySource?.canonFacts)
    ? project.happySource.canonFacts.map(f => ({ ...f }))
    : [];
  const incomingFacts = Array.isArray(hs.canonFacts) ? hs.canonFacts : [];
  incomingFacts.forEach((f) => {
    const matched = existingFacts.find(x =>
      (f.id != null && x.id === f.id) || (norm(x.title) && norm(x.title) === norm(f.title))
    );
    const fImg = validImg(f.image);
    if (matched) {
      if (f.id != null) matched.id = f.id;
      if (f.title) matched.title = f.title;
      if (f.category) matched.category = f.category;
      if (f.certainty) matched.certainty = f.certainty;
      if (f.timeframe) matched.timeframe = f.timeframe;
      if (f.details || f.description) matched.details = f.details || f.description;
      if (f.imageCleared) {
        matched.image = '';
        matched.imageCleared = true;
      } else if (fImg) {
        matched.image = fImg;
        matched.imageCleared = false;
      }
      if (f.imagePrompt) { matched.imagePrompt = f.imagePrompt; stats.promptsSynced++; }
      if (f.videoPrompt) { matched.videoPrompt = f.videoPrompt; stats.promptsSynced++; }
      if (!matched.flagKey) {
        matched.flagKey = f.flagKey || ('fait_' + slugifyFlag(matched.title, String(matched.id || existingFacts.length)));
      }
      stats.updatedFacts++;
    } else {
      const fKey = f.flagKey || ('fait_' + slugifyFlag(f.title, String(existingFacts.length + 1)));
      existingFacts.push({
        id: f.id ?? (501 + existingFacts.length),
        title: f.title || `Fait ${existingFacts.length + 1}`,
        category: f.category || "Règle de l'univers",
        certainty: f.certainty || 'Canon établi',
        timeframe: f.timeframe || '',
        details: f.details || f.description || '',
        image: fImg,
        imageCleared: Boolean(f.imageCleared),
        imagePrompt: f.imagePrompt || '',
        videoPrompt: f.videoPrompt || '',
        flagKey: fKey
      });
      if (f.imagePrompt || f.videoPrompt) stats.promptsSynced++;
      if (project.flags && !(fKey in project.flags)) project.flags[fKey] = false;
      stats.addedFacts++;
    }
  });
  project.happySource.canonFacts = existingFacts;

  saveProject();
  refreshEditorUI();
  return stats;
}

function syncPastedHappyJson() {
  const ta = document.getElementById('happy-paste-json');
  const raw = ta?.value?.trim();
  if (!raw) { showToast('Collez d\'abord un JSON HappyScenar à synchroniser.'); return; }
  try {
    const parsed = JSON.parse(raw);
    const st = syncHappyScenarIntoProject(parsed);
    if (!st) throw new Error('Format HappyScenar non reconnu');
    ta.value = '';
    closeHappySuiteModal();
    showToast(`🔄 Synchro non-destructive : ${st.updatedScenes + st.addedScenes} scènes, ${st.updatedChars + st.addedChars} persos, ${st.updatedFacts + st.addedFacts} faits, ${st.promptsSynced} prompts MAJ (énigmes préservées) !`);
  } catch (err) {
    showToast('Erreur : JSON HappyScenar invalide pour la synchronisation.');
  }
}

function syncHappyScenarFile(evt) {
  const file = evt.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const st = syncHappyScenarIntoProject(parsed);
      if (!st) throw new Error('Format HappyScenar non reconnu');
      closeHappySuiteModal();
      showToast(`🔄 Synchro non-destructive : ${st.updatedScenes + st.addedScenes} scènes, ${st.updatedChars + st.addedChars} persos, ${st.updatedFacts + st.addedFacts} faits, ${st.promptsSynced} prompts MAJ (énigmes préservées) !`);
    } catch (err) {
      showToast('Erreur : sélectionnez un fichier .json exporté depuis HappyScenar.');
    }
  };
  reader.readAsText(file, 'UTF-8');
  evt.target.value = '';
}

function importPastedHappyJson() {
  const ta = document.getElementById('happy-paste-json');
  const raw = ta?.value?.trim();
  if (!raw) { showToast('Collez d\'abord un JSON HappyForge ou HappyScenar.'); return; }
  try {
    const parsed = JSON.parse(raw);
    if (!loadAnyJsonObject(parsed)) throw new Error('Format non reconnu');
    ta.value = '';
    closeHappySuiteModal();
  } catch (err) {
    showToast('Erreur : JSON invalide ou non reconnu.');
  }
}
