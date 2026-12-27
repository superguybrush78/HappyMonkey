/**
 * HappyMonkey — Pont Suite Happy : HappyMonkey → HappyScenar.
 * Fichier : js/bridge/export-happyscenar.js
 */

// Préserve les sprites découpés (ex. spritesheet 8×11 : 11 cycles × 8 frames,
// y compris le cycle Impatience / Ennui) lors de l'export HappyMonkey → HappyScenar,
// pour un aller-retour sans perte vers HappyMonkey.
function collectSpriteAnimForExport(target) {
  const sa = target?.spriteAnim;
  if (!sa || typeof sa !== 'object') return null;
  const cycles = {};
  Object.keys(sa.cycles || {}).forEach(k => {
    const c = sa.cycles[k];
    if (c && Array.isArray(c.frames) && c.frames.length > 0) {
      cycles[k] = { fps: c.fps, loop: c.loop, flipX: c.flipX, frames: c.frames.slice() };
    }
  });
  if (Object.keys(cycles).length === 0) return null;
  return {
    enabled: sa.enabled !== false,
    fps: sa.fps,
    pixelated: sa.pixelated !== false,
    scale: sa.scale,
    anchorY: sa.anchorY,
    customCycles: Array.isArray(sa.customCycles) ? sa.customCycles.map(c => Object.assign({}, c)) : [],
    cycles
  };
}

function collectScenePlaytestDialogue(sc, proj) {
  const heroUpper = (proj.hero?.name || 'HÉROS').toUpperCase();
  const blocks = [];
  const seen = new Set();
  const pushLine = (speaker, text) => {
    const cleanText = String(text || '').trim();
    const cleanSpk = String(speaker || '').trim();
    if (!cleanSpk || !cleanText) return;
    const block = `${cleanSpk.toUpperCase()}\n${cleanText}`;
    const key = block.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!seen.has(key)) {
      seen.add(key);
      blocks.push(block);
    }
  };
  (sc.hotspots || []).forEach(h => {
    if (h.type === 'npc') {
      const dlg = (proj.dialogues || []).find(d => d.id === h.dialogueId);
      if (dlg && Array.isArray(dlg.nodes)) {
        const spk = dlg.speakerName || h.name;
        dlg.nodes.forEach(n => {
          if (n.npcText) pushLine(spk, n.npcText);
          (n.choices || []).forEach(ch => {
            if (ch.text) pushLine(heroUpper, ch.text);
            if (ch.npcReply) pushLine(spk, ch.npcReply);
          });
        });
      }
    }
    (h.interactions || []).forEach(r => {
      (r.actions || []).forEach(a => {
        if (a.type === 'say_hero' && a.text) {
          pushLine(heroUpper, a.text);
        } else if (a.type === 'say_npc' && a.text) {
          pushLine(h.name, a.text);
        }
      });
    });
  });
  return blocks.join('\n\n');
}

function convertHappyMonkeyToHappyScenar(proj) {
  const src = proj.happySource || {};
  const safeAvatar = (cfg, fallbackUrl) => {
    if (fallbackUrl) return fallbackUrl;
    if (!cfg) return '';
    try { return renderCharacterToDataUrl(cfg) || ''; } catch (e) { return ''; }
  };
  const mergeVoice = (a, b) => Object.assign({}, extractHappyVoiceFields(b), extractHappyVoiceFields(a));

  const heroResolved = resolveHeroCharCfg(proj.hero);
  const heroId = proj.hero?.happyCharId || 201;
  const heroVoice = extractHappyVoiceFields(proj.hero);
  const characters = [{
    id: heroId,
    name: proj.hero?.name || 'Héros',
    archetype: 'Héros',
    avatarSource: 'custom_sp',
    appearance: `Héros de ${proj.meta?.title || 'HappyMonkey'} (tenue ${heroResolved.outfitStyle}, couleur ${heroResolved.primaryColor}).`,
    want: proj.meta?.introLine || "Accomplir sa quête Point & Click.",
    need: '', wound: '', lie: '', fear: '', secret: '',
    psychProfile: 'Protagoniste jouable exporté depuis HappyMonkey.',
    spStudioConfig: charConfigToSpStudio(heroResolved),
    image: safeAvatar(heroResolved, proj.hero?.portraitUrl || ''),
    imagePrompt: proj.hero?.imagePrompt || '',
    videoPrompt: proj.hero?.videoPrompt || '',
    videoUrl: proj.hero?.videoUrl || '',
    happyMonkeySpriteAnim: collectSpriteAnimForExport(proj.hero),
    ...heroVoice
  }];

  const usedCharIds = new Set([heroId]);
  (proj.scenes || []).forEach(sc => {
    (sc.hotspots || []).filter(h => h.type === 'npc').forEach(npc => {
      if (npc.happyCharId != null) usedCharIds.add(npc.happyCharId);
    });
  });
  let nextCharId = 202;
  const allocCharId = (preferred) => {
    if (preferred != null && preferred !== heroId) {
      usedCharIds.add(preferred);
      return preferred;
    }
    while (usedCharIds.has(nextCharId)) nextCharId++;
    usedCharIds.add(nextCharId);
    return nextCharId++;
  };

  const npcMap = new Map();
  const coveredDlgIds = new Set();
  const charByName = new Map();
  (proj.scenes || []).forEach(sc => {
    (sc.hotspots || []).filter(h => h.type === 'npc').forEach(npc => {
      const dlg = (proj.dialogues || []).find(d => d.id === npc.dialogueId);
      if (dlg) coveredDlgIds.add(dlg.id);
      const mergedVoice = mergeVoice(npc, dlg);
      if (!npcMap.has(npc.name)) {
        const cid = allocCharId(npc.happyCharId);
        const sampleReply = dlg?.nodes?.[0]?.npcText || '';
        const npcResolved = resolveNpcCharCfg(npc.npcPreset, npc.charConfig);
        npcMap.set(npc.name, cid);
        const entry = {
          id: cid,
          name: npc.name,
          archetype: npc.happyArchetype || (NPC_PRESETS[npc.npcPreset]?.label || 'Allié'),
          avatarSource: 'custom_sp',
          appearance: `Personnage HappyMonkey (tenue ${npcResolved.outfitStyle}, coiffe ${npcResolved.hatStyle}, accessoire ${npcResolved.prop}).`,
          want: npc.happyGoal || sampleReply,
          secret: dlg?.nodes?.[0]?.choices?.[1]?.npcReply || '',
          wound: '', lie: '', need: '', fear: '',
          psychProfile: 'Personnage interactif HappyMonkey.',
          spStudioConfig: charConfigToSpStudio(npcResolved),
          image: safeAvatar(npcResolved, dlg?.portraitUrl || npc.happyPortraitUrl || npc.spriteDataUrl || ''),
          imagePrompt: npc.imagePrompt || dlg?.imagePrompt || '',
          videoPrompt: npc.videoPrompt || dlg?.videoPrompt || '',
          videoUrl: dlg?.videoUrl || npc.videoUrl || '',
          happyMonkeySpriteAnim: collectSpriteAnimForExport(npc),
          ...mergedVoice
        };
        characters.push(entry);
        charByName.set(npc.name, entry);
      } else {
        const prev = charByName.get(npc.name);
        if (prev) {
          if (!prev.imagePrompt && (npc.imagePrompt || dlg?.imagePrompt)) prev.imagePrompt = npc.imagePrompt || dlg?.imagePrompt || '';
          if (!prev.videoPrompt && (npc.videoPrompt || dlg?.videoPrompt)) prev.videoPrompt = npc.videoPrompt || dlg?.videoPrompt || '';
          if (!prev.videoUrl && (dlg?.videoUrl || npc.videoUrl)) prev.videoUrl = dlg?.videoUrl || npc.videoUrl || '';
          Object.keys(mergedVoice).forEach(k => { if (!prev[k]) prev[k] = mergedVoice[k]; });
          if (!prev.happyMonkeySpriteAnim) prev.happyMonkeySpriteAnim = collectSpriteAnimForExport(npc);
        }
      }
    });
  });

  // Dialogue-only NPCs (not placed as a hotspot on any scene) — preserve prompts & voiceSample too
  (proj.dialogues || []).forEach(dlg => {
    if (coveredDlgIds.has(dlg.id)) return;
    const dName = dlg.speakerName || dlg.name;
    if (!dName || npcMap.has(dName)) return;
    const cid = allocCharId(null);
    npcMap.set(dName, cid);
    characters.push({
      id: cid,
      name: dName,
      archetype: 'Allié',
      avatarSource: 'custom_sp',
      appearance: `Personnage dialogue HappyMonkey (${dName}).`,
      want: dlg.nodes?.[0]?.npcText || '',
      secret: dlg.nodes?.[0]?.choices?.[1]?.npcReply || '',
      wound: '', lie: '', need: '', fear: '',
      psychProfile: 'Personnage dialogue exporté depuis HappyMonkey.',
      image: dlg.portraitUrl || '',
      imagePrompt: dlg.imagePrompt || '',
      videoPrompt: dlg.videoPrompt || '',
      videoUrl: dlg.videoUrl || '',
      ...extractHappyVoiceFields(dlg)
    });
  });

  const usedLocIds = new Set();
  (proj.scenes || []).forEach(sc => { if (sc.happyLocId != null) usedLocIds.add(sc.happyLocId); });
  let nextLocId = 301;
  const allocLocId = (preferred) => {
    if (preferred != null) {
      usedLocIds.add(preferred);
      return preferred;
    }
    while (usedLocIds.has(nextLocId)) nextLocId++;
    usedLocIds.add(nextLocId);
    return nextLocId++;
  };

  const sceneIdToLocId = {};
  const locations = (proj.scenes || []).map((sc, idx) => {
    const lid = allocLocId(sc.happyLocId);
    sceneIdToLocId[sc.id] = lid;
    const propNames = (sc.hotspots || []).filter(h => h.type === 'object').map(h => h.name);
    const effVideoUrl = sc.introCutsceneUrl || sc.videoUrl || '';
    const locObj = {
      id: lid,
      name: sc.name,
      prefix: sc.bgPreset === 'tavern' ? 'INT.' : 'EXT.',
      narrativeRole: idx === 0 ? 'Point de départ' : (idx === proj.scenes.length - 1 ? 'Climax / Finale' : 'Exploration'),
      description: sc.happyDescription || `Scène Point & Click « ${sc.name} » (décor ${sc.bgPreset || 'custom'}).`,
      atmosphere: 'Ambiance aventure Point & Click Monkey Island 3',
      soundAmbience: 'Synthétiseur rétro Caraïbes',
      props: propNames.join(', '),
      image: sc.bgDataUrl || '',
      imagePrompt: sc.imagePrompt || '',
      videoPrompt: sc.videoPrompt || '',
      videoUrl: effVideoUrl,
      cutsceneUrl: effVideoUrl,
      s3dPreset: sc.bgPreset || 'dock'
    };
    if (sc.styleLock) locObj.styleLock = sc.styleLock;
    return locObj;
  });

  const itemOriginLoc = {};
  (proj.scenes || []).forEach(sc => {
    (sc.hotspots || []).forEach(h => {
      (h.interactions || []).forEach(r => {
        (r.actions || []).forEach(a => {
          if (a.type === 'give_item' && a.target && itemOriginLoc[a.target] == null) {
            itemOriginLoc[a.target] = sceneIdToLocId[sc.id];
          }
        });
      });
    });
  });

  const usedItemIds = new Set();
  (proj.items || []).forEach(it => { if (it.happyItemId != null) usedItemIds.add(it.happyItemId); });
  let nextItemId = 401;
  const allocItemId = (preferred) => {
    if (preferred != null) { usedItemIds.add(preferred); return preferred; }
    while (usedItemIds.has(nextItemId)) nextItemId++;
    usedItemIds.add(nextItemId);
    return nextItemId++;
  };

  const items = (proj.items || []).map((it) => {
    const out = {
      id: allocItemId(it.happyItemId),
      name: it.name,
      category: it.happyCategory || 'Objet d\'énigme',
      status: 'Intact',
      ownerCharId: it.startOwned ? heroId : null,
      originLocId: itemOriginLoc[it.id] || locations[0]?.id || 301,
      significance: it.description || '',
      description: it.description || '',
      image: it.customIcon || '',
      imagePrompt: it.imagePrompt || '',
      videoPrompt: it.videoPrompt || ''
    };
    if (it.styleLock) out.styleLock = it.styleLock;
    return out;
  });

  const srcFacts = Array.isArray(src.canonFacts) ? src.canonFacts : [];
  const coveredFlagKeys = new Set();
  const canonFacts = srcFacts.map((f, idx) => {
    const fallbackSlug = slugifyFlag(f.title, String(idx + 1));
    const computedKey = f.flagKey || ('fait_' + fallbackSlug);
    coveredFlagKeys.add(computedKey);
    coveredFlagKeys.add(fallbackSlug);
    const out = {
      id: f.id ?? (501 + idx),
      title: f.title || `Fait canonique ${idx + 1}`,
      category: f.category || "Règle de l'univers",
      certainty: f.certainty || 'Canon établi',
      timeframe: f.timeframe || '',
      details: f.details || f.description || '',
      image: f.image || '',
      imagePrompt: f.imagePrompt || '',
      videoPrompt: f.videoPrompt || ''
    };
    if (f.imageCleared) out.imageCleared = true;
    return out;
  });
  let nextFactId = canonFacts.reduce((mx, f) => Math.max(mx, Number(f.id) || 0), 500) + 1;
  Object.entries(proj.flags || {}).forEach(([k, v]) => {
    if (coveredFlagKeys.has(k) || coveredFlagKeys.has(k.replace(/^fait_/, ''))) return;
    canonFacts.push({
      id: nextFactId++,
      title: k.replace(/_/g, ' '),
      category: 'Variable d\'énigme HappyMonkey',
      certainty: 'Canon établi',
      timeframe: 'En jeu',
      details: `Flag logique « ${k} » (valeur initiale : ${v ? 'VRAI' : 'FAUX'}).`,
      image: '',
      imagePrompt: '',
      videoPrompt: ''
    });
  });

  const hsScenes = {};
  for (let step = 0; step <= 12; step++) hsScenes[String(step)] = [];

  const hasPreserved12Steps = src.scenes && typeof src.scenes === 'object' && !Array.isArray(src.scenes) &&
    Object.values(src.scenes).some(arr => Array.isArray(arr) && arr.length > 0);

  let nextBeatId = 601;
  if (hasPreserved12Steps) {
    // Preserve full 12-step structure from HappyScenar source, then enrich with HappyMonkey playtest changes
    for (let step = 0; step <= 12; step++) {
      const k = String(step);
      if (Array.isArray(src.scenes[k])) {
        hsScenes[k] = JSON.parse(JSON.stringify(src.scenes[k]));
        hsScenes[k].forEach(b => {
          if (b && Number(b.id) >= nextBeatId) nextBeatId = Number(b.id) + 1;
        });
      }
    }
  }

  const allExistingBeats = [];
  for (let step = 0; step <= 12; step++) {
    hsScenes[String(step)].forEach(b => allExistingBeats.push(b));
  }

  (proj.scenes || []).forEach((sc, idx) => {
    const lid = sceneIdToLocId[sc.id];
    const charIds = [heroId];
    (sc.hotspots || []).forEach(h => {
      if (h.type === 'npc') {
        const cid = npcMap.get(h.name);
        if (cid && !charIds.includes(cid)) charIds.push(cid);
      }
    });
    const playtestDlg = collectScenePlaytestDialogue(sc, proj);
    const effVideoUrl = sc.introCutsceneUrl || sc.videoUrl || '';

    const matchedBeat = hasPreserved12Steps
      ? (allExistingBeats.find(b => sc.happySceneId != null && b.id === sc.happySceneId) ||
         allExistingBeats.find(b => b.locationId === lid))
      : null;

    if (matchedBeat) {
      if (playtestDlg) {
        matchedBeat.dialogue = mergeDialogueBlocksText(matchedBeat.dialogue || '', playtestDlg);
      }
      if (!Array.isArray(matchedBeat.characterIds)) matchedBeat.characterIds = [];
      charIds.forEach(cid => { if (!matchedBeat.characterIds.includes(cid)) matchedBeat.characterIds.push(cid); });
      if (effVideoUrl) matchedBeat.videoUrl = effVideoUrl;
      if (sc.bgDataUrl && !matchedBeat.image) matchedBeat.image = sc.bgDataUrl;
      if (sc.sceneImagePrompt || sc.imagePrompt) {
        matchedBeat.imagePrompt = sc.sceneImagePrompt || sc.imagePrompt || matchedBeat.imagePrompt || '';
      }
      if (sc.sceneVideoPrompt || sc.videoPrompt) {
        matchedBeat.videoPrompt = sc.sceneVideoPrompt || sc.videoPrompt || matchedBeat.videoPrompt || '';
      }
    } else {
      const stepNum = (sc.happyStep >= 1 && sc.happyStep <= 12)
        ? sc.happyStep
        : Math.min(12, Math.max(1, Math.round(((idx + 1) / Math.max(1, proj.scenes.length)) * 12)));
      const newBeat = {
        id: nextBeatId++,
        heading: `${sc.bgPreset === 'tavern' ? 'INT.' : 'EXT.'} ${sc.name.toUpperCase()} - NUIT`,
        synopsis: sc.happyDescription || `Exploration de ${sc.name} avec ${(sc.hotspots || []).map(h => h.name).join(', ') || 'le décor'}.`,
        dialogue: playtestDlg,
        conflict: `Résoudre les interactions de ${sc.name}.`,
        beatType: idx === 0 ? 'exposition' : (idx === proj.scenes.length - 1 ? 'climax' : 'progression'),
        locationId: lid,
        characterIds: charIds,
        image: sc.bgDataUrl || '',
        imagePrompt: sc.sceneImagePrompt || sc.imagePrompt || '',
        videoPrompt: sc.sceneVideoPrompt || sc.videoPrompt || '',
        videoUrl: effVideoUrl
      };
      hsScenes[String(stepNum)].push(newBeat);
      allExistingBeats.push(newBeat);
    }
  });

  const stepAnswers = src.stepAnswers && Object.keys(src.stepAnswers).length > 0 ? src.stepAnswers : {
    '1': { '0': proj.meta?.introLine || '' }
  };

  return {
    title: proj.meta?.title || 'Aventure HappyMonkey',
    genre: src.genre || 'fantasy',
    logline: proj.meta?.introLine || src.logline || 'Jeu d\'aventure Point & Click créé avec HappyMonkey.',
    theme: src.theme || 'Exploration, énigmes et humour à la Monkey Island',
    aiStyle: src.aiStyle || 'LucasArts Monkey Island 3 stylized hand-painted pirate adventure',
    currentStepId: 1,
    selectedCharId: heroId,
    selectedLocId: locations[0]?.id || 301,
    selectedItemId: items[0]?.id || null,
    selectedFactId: canonFacts[0]?.id || null,
    stepAnswers,
    freeDraft: src.freeDraft || '',
    freeDraftExtracts: [],
    characters,
    locations,
    items,
    canonFacts,
    scenes: hsScenes,
    moodboard: src.moodboard || [
      { id: 701, title: 'Palette Monkey Island 3', note: 'Or chaud, bois verni, nuits caribéennes.', color: '#d97706' }
    ],
    _exportedFrom: 'HappyMonkey',
    _happyMonkeyVersion: '2.2'
  };
}
