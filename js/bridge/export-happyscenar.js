/**
 * HappyMonkey — Pont Suite Happy : HappyMonkey → HappyScenar.
 * Fichier : js/bridge/export-happyscenar.js
 */

function convertHappyMonkeyToHappyScenar(proj) {
  const src = proj.happySource || {};
  const safeAvatar = (cfg, fallbackUrl) => {
    if (fallbackUrl) return fallbackUrl;
    if (!cfg) return '';
    try { return renderCharacterToDataUrl(cfg) || ''; } catch (e) { return ''; }
  };
  const heroResolved = resolveHeroCharCfg(proj.hero);
  const characters = [{
    id: proj.hero?.happyCharId || 201,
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
    videoUrl: proj.hero?.videoUrl || ''
  }];

  const npcMap = new Map();
  let nextCharId = 202;
  proj.scenes.forEach(sc => {
    (sc.hotspots || []).filter(h => h.type === 'npc').forEach(npc => {
      if (!npcMap.has(npc.name)) {
        const cid = npc.happyCharId || (nextCharId++);
        const dlg = (proj.dialogues || []).find(d => d.id === npc.dialogueId);
        const sampleReply = dlg?.nodes?.[0]?.npcText || '';
        const npcResolved = resolveNpcCharCfg(npc.npcPreset, npc.charConfig);
        npcMap.set(npc.name, cid);
        characters.push({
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
          imagePrompt: dlg?.imagePrompt || npc.imagePrompt || '',
          videoPrompt: dlg?.videoPrompt || npc.videoPrompt || '',
          videoUrl: dlg?.videoUrl || npc.videoUrl || ''
        });
      }
    });
  });

  const sceneIdToLocId = {};
  const locations = proj.scenes.map((sc, idx) => {
    const lid = sc.happyLocId || (301 + idx);
    sceneIdToLocId[sc.id] = lid;
    const propNames = (sc.hotspots || []).filter(h => h.type === 'object').map(h => h.name);
    return {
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
      videoUrl: sc.introCutsceneUrl || '',
      cutsceneUrl: sc.introCutsceneUrl || '',
      s3dPreset: sc.bgPreset || 'dock'
    };
  });

  const items = (proj.items || []).map((it, idx) => ({
    id: it.happyItemId || (401 + idx),
    name: it.name,
    category: it.happyCategory || 'Objet d\'énigme',
    status: 'Intact',
    ownerCharId: it.startOwned ? (proj.hero?.happyCharId || 201) : null,
    originLocId: locations[0]?.id || 301,
    significance: it.description || '',
    description: it.description || '',
    image: it.customIcon || '',
    imagePrompt: it.imagePrompt || '',
    videoPrompt: it.videoPrompt || ''
  }));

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

  proj.scenes.forEach((sc, idx) => {
    const stepNum = Math.min(12, Math.max(1, Math.round(((idx + 1) / Math.max(1, proj.scenes.length)) * 12)));
    const charIds = [201];
    const dlgLines = [];

    (sc.hotspots || []).forEach(h => {
      if (h.type === 'npc') {
        const cid = npcMap.get(h.name);
        if (cid && !charIds.includes(cid)) charIds.push(cid);
        const dlg = (proj.dialogues || []).find(d => d.id === h.dialogueId);
        if (dlg) {
          dlg.nodes.forEach(n => {
            if (n.npcText) dlgLines.push(`${(dlg.speakerName || h.name).toUpperCase()}\n${n.npcText}`);
            (n.choices || []).slice(0, 3).forEach(ch => {
              dlgLines.push(`${(proj.hero?.name || 'HÉROS').toUpperCase()}\n${ch.text}`);
              if (ch.npcReply) dlgLines.push(`${(dlg.speakerName || h.name).toUpperCase()}\n${ch.npcReply}`);
            });
          });
        }
      }
      (h.interactions || []).forEach(r => {
        (r.actions || []).forEach(a => {
          if (a.type === 'say_hero' && a.text && dlgLines.length < 10) {
            dlgLines.push(`${(proj.hero?.name || 'HÉROS').toUpperCase()}\n${a.text}`);
          } else if (a.type === 'say_npc' && a.text && dlgLines.length < 10) {
            dlgLines.push(`${h.name.toUpperCase()}\n${a.text}`);
          }
        });
      });
    });

    hsScenes[String(stepNum)].push({
      id: 601 + idx,
      heading: `${sc.bgPreset === 'tavern' ? 'INT.' : 'EXT.'} ${sc.name.toUpperCase()} - NUIT`,
      synopsis: `Exploration de ${sc.name} avec ${(sc.hotspots || []).map(h => h.name).join(', ') || 'le décor'}.`,
      dialogue: dlgLines.join('\n\n'),
      conflict: `Résoudre les interactions de ${sc.name}.`,
      beatType: idx === 0 ? 'exposition' : (idx === proj.scenes.length - 1 ? 'climax' : 'progression'),
      locationId: sceneIdToLocId[sc.id],
      characterIds: charIds,
      image: sc.bgDataUrl || ''
    });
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
    selectedCharId: 201,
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
    _exportedFrom: 'HappyMonkey'
  };
}
