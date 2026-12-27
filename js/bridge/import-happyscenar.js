/**
 * HappyMonkey — Pont Suite Happy : HappyScenar → HappyMonkey.
 * Fichier : js/bridge/import-happyscenar.js
 */

function convertHappyScenarToHappyMonkey(hs) {
  const chars = Array.isArray(hs.characters) ? hs.characters : [];
  const locs = Array.isArray(hs.locations) ? hs.locations : [];
  const hsItems = Array.isArray(hs.items) ? hs.items : [];
  const rawFacts = Array.isArray(hs.canonFacts) ? hs.canonFacts : [];
  const facts = rawFacts.map((f, idx) => ({
    id: f.id ?? (501 + idx),
    title: f.title || `Fait ${idx + 1}`,
    category: f.category || "Règle de l'univers",
    certainty: f.certainty || 'Canon établi',
    timeframe: f.timeframe || '',
    details: f.details || f.description || '',
    image: f.image || '',
    imageCleared: Boolean(f.imageCleared),
    imagePrompt: f.imagePrompt || '',
    videoPrompt: f.videoPrompt || '',
    flagKey: f.flagKey || ('fait_' + slugifyFlag(f.title, String(idx + 1)))
  }));
  const { byCharId, allBeats } = extractScreenplayLinesByChar(hs.scenes, chars);

  // 1. Identify Hero
  const heroChar = chars.find(c => /h[ée]ros|hero|protagoniste/i.test(c.archetype || '')) || chars[0] || { id: 0, name: 'Héros' };
  const npcs = chars.filter(c => c.id !== heroChar.id);

  const genrePalettes = {
    sf:       { hair: '#3b2c20', coat: '#b47436', pants: '#292421' },
    western:  { hair: '#4a321f', coat: '#8c4a27', pants: '#262333' },
    thriller: { hair: '#2e2b2b', coat: '#334155', pants: '#1e293b' },
    romcom:   { hair: '#6b4423', coat: '#9f2b4b', pants: '#272438' },
    fantasy:  { hair: '#f2c94c', coat: '#2b5ea8', pants: '#262038' },
    drama:    { hair: '#3d3028', coat: '#475569', pants: '#1f2430' }
  };
  const pal = genrePalettes[hs.genre] || genrePalettes.fantasy;

  // 2. Flags from canonFacts + NPC secrets
  const flags = {};
  facts.slice(0, 10).forEach((f) => {
    flags[f.flagKey] = false;
  });
  flags['histoire_accomplie'] = false;

  // 3. Scenes from HappyScenar locations (with screenplay scene prompt fallback/preservation)
  const locList = locs.length > 0 ? locs : [{
    id: 301, name: hs.title || 'Lieu Principal', description: hs.logline || 'Décor principal du scénario.', props: ''
  }];
  const beatByLocId = {};
  allBeats.forEach(b => {
    if (b.locationId != null && !beatByLocId[b.locationId]) {
      beatByLocId[b.locationId] = b;
    } else if (b.locationId != null && beatByLocId[b.locationId]) {
      const prev = beatByLocId[b.locationId];
      if (!prev.imagePrompt && b.imagePrompt) prev.imagePrompt = b.imagePrompt;
      if (!prev.videoPrompt && b.videoPrompt) prev.videoPrompt = b.videoPrompt;
      if (!prev.videoUrl && b.videoUrl) prev.videoUrl = b.videoUrl;
    }
  });
  const locIdToSceneId = {};
  const scenes = locList.map((loc, idx) => {
    const sid = 'scene_hs_' + (loc.id || (idx + 1));
    locIdToSceneId[loc.id] = sid;
    const bg = pickBgForHappyLocation(loc, hs.genre);
    const linkedBeat = beatByLocId[loc.id] || allBeats[idx] || null;
    const effVideoUrl = loc.videoUrl || loc.cutsceneUrl || linkedBeat?.videoUrl || '';
    return {
      id: sid,
      name: loc.name || `Lieu ${idx + 1}`,
      bgPreset: bg.bgPreset,
      bgDataUrl: bg.bgDataUrl,
      happyLightMood: bg.lightMood || 'desert',
      happyLocId: loc.id,
      happyStep: linkedBeat && linkedBeat._step != null ? Number(linkedBeat._step) : null,
      happySceneId: linkedBeat?.id ?? null,
      happyDescription: loc.description || '',
      styleLock: loc.styleLock || '',
      imagePrompt: loc.imagePrompt || linkedBeat?.imagePrompt || '',
      videoPrompt: loc.videoPrompt || linkedBeat?.videoPrompt || '',
      sceneImagePrompt: linkedBeat?.imagePrompt || '',
      sceneVideoPrompt: linkedBeat?.videoPrompt || '',
      introCutsceneUrl: effVideoUrl,
      videoUrl: effVideoUrl,
      spawn: { x: 86, y: 126 },
      walkScale: { min: 0.72, max: 1.15 },
      walkbox: [{ x: 18, y: 102 }, { x: 302, y: 102 }, { x: 308, y: 144 }, { x: 12, y: 144 }],
      hotspots: []
    };
  });

  // 4. Link adjacent scenes with Exits
  scenes.forEach((sc, idx) => {
    if (idx > 0) {
      const prev = scenes[idx - 1];
      sc.hotspots.push({
        id: uid('hs_exit'),
        name: `Vers ${prev.name}`,
        type: 'exit',
        x: 2, y: 74, w: 26, h: 52,
        walkTo: { x: 26, y: 122 },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'open', itemId: '', condFlag: '', actions: [{ type: 'sfx', value: 'door' }, { type: 'change_scene', target: prev.id, x: 276, y: 124 }] },
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: `Ce chemin mène vers ${prev.name}.` }] }
        ]
      });
    }
    if (idx < scenes.length - 1) {
      const next = scenes[idx + 1];
      sc.hotspots.push({
        id: uid('hs_exit'),
        name: `Vers ${next.name}`,
        type: 'exit',
        x: 290, y: 74, w: 28, h: 52,
        walkTo: { x: 288, y: 122 },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'open', itemId: '', condFlag: '', actions: [{ type: 'sfx', value: 'door' }, { type: 'change_scene', target: next.id, x: 38, y: 124 }] },
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: `Direction : ${next.name}.` }] }
        ]
      });
    }
  });

  // 5. Inventory Items & Collectible Scene Hotspots
  const items = hsItems.map((it, idx) => {
    const iid = 'item_hs_' + (it.id || (idx + 1));
    const icon = pickIconForHappyItem(it);
    const startOwned = it.ownerCharId === heroChar.id;
    const customIcon = isValidMediaRef(it.image) ? it.image : '';
    const desc = it.description || it.significance || `Objet clé : ${it.name}.`;
    if (!startOwned) {
      const targetSc = scenes.find(s => s.id === locIdToSceneId[it.originLocId]) || scenes[idx % scenes.length];
      const hx = 68 + ((idx * 56) % 176);
      const hy = 104 + ((idx % 2) * 10);
      const hsId = uid('hs_item');
      targetSc.hotspots.push({
        id: hsId,
        name: it.name || `Objet ${idx + 1}`,
        type: 'object',
        iconSprite: icon,
        spriteDataUrl: customIcon,
        imagePrompt: it.imagePrompt || '',
        videoPrompt: it.videoPrompt || '',
        x: hx, y: hy, w: 20, h: 20,
        walkTo: { x: hx + 10, y: Math.min(138, hy + 18) },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [{ type: 'say_hero', text: desc.slice(0, 170) }] },
          { id: uid('r'), verb: 'pick', itemId: '', condFlag: '', actions: [
            { type: 'sfx', value: 'pickup' },
            { type: 'give_item', target: iid },
            { type: 'set_visible', target: hsId, value: false },
            { type: 'say_hero', text: `J'ai récupéré : ${it.name} !` }
          ]}
        ]
      });
    }
    return {
      id: iid,
      name: it.name || `Objet ${idx + 1}`,
      icon,
      customIcon,
      description: desc.slice(0, 180),
      startOwned,
      happyItemId: it.id,
      happyCategory: it.category || '',
      styleLock: it.styleLock || '',
      imagePrompt: it.imagePrompt || '',
      videoPrompt: it.videoPrompt || ''
    };
  });

  // 6. Decor Props from loc.props
  locList.forEach((loc, idx) => {
    const sc = scenes[idx];
    if (!loc.props) return;
    const propNames = String(loc.props).split(/[,;•\n]+/).map(s => s.trim()).filter(s => s.length > 2).slice(0, 2);
    propNames.forEach((pName, pIdx) => {
      const px = 46 + pIdx * 175;
      const py = 58 + (pIdx * 12);
      sc.hotspots.push({
        id: uid('hs_prop'),
        name: pName.slice(0, 28),
        type: 'object',
        x: px, y: py, w: 32, h: 24,
        walkTo: { x: px + 16, y: 114 },
        visible: true,
        interactions: [
          { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [
            { type: 'say_hero', text: `${pName}. ${(loc.atmosphere || loc.description || '').slice(0, 120)}` }
          ]}
        ]
      });
    });
  });

  // 7. NPCs & Branching Dialogue Trees from HappyScenar Characters + Screenplay Beats
  const dialogues = [];
  const speechColors = ['#ffcf6b', '#8ef5c8', '#7dd3fc', '#f0a6ff', '#fca5a5', '#fde047'];
  const npcSlotsPerScene = {};

  npcs.forEach((ch, idx) => {
    // Find preferred scene from screenplay beats
    const beat = allBeats.find(b => Array.isArray(b.characterIds) && b.characterIds.includes(ch.id) && locIdToSceneId[b.locationId]);
    const targetSc = beat
      ? scenes.find(s => s.id === locIdToSceneId[beat.locationId])
      : scenes[idx % scenes.length];
    const slot = npcSlotsPerScene[targetSc.id] || 0;
    npcSlotsPerScene[targetSc.id] = slot + 1;

    const nx = 96 + ((slot * 64) % 165);
    const ny = 78 + ((slot % 2) * 8);
    const color = speechColors[idx % speechColors.length];
    const dlgId = 'dlg_hs_' + (ch.id || (idx + 1));
    const secretFlag = 'secret_' + slugifyFlag(ch.name, String(idx + 1));
    flags[secretFlag] = false;

    const charLines = byCharId[ch.id] || [];
    const greeting = charLines[0]
      ? charLines[0].slice(0, 150)
      : `${ch.name} vous observe. (${ch.archetype || 'Personnage'})`;

    const choices = [];
    if (ch.want || ch.arcStart) {
      choices.push({
        id: uid('c'),
        text: `Qu'attendez-vous de cette situation ?`,
        npcReply: (ch.want || ch.arcStart || "J'ai un rôle précis à jouer ici.").slice(0, 165),
        nextNodeId: 'n_root',
        condFlag: '', condItem: '', setFlag: '', giveItem: ''
      });
    }
    if (charLines[1]) {
      choices.push({
        id: uid('c'),
        text: `Que savez-vous de la suite ?`,
        npcReply: charLines[1].slice(0, 165),
        nextNodeId: 'n_root',
        condFlag: '', condItem: '', setFlag: '', giveItem: ''
      });
    }
    if (ch.secret || ch.fear || ch.wound) {
      choices.push({
        id: uid('c'),
        text: `Vous semblez cacher quelque chose...`,
        npcReply: (ch.secret || ch.fear || ch.wound).slice(0, 165),
        nextNodeId: 'n_root',
        condFlag: '!' + secretFlag, condItem: '', setFlag: secretFlag, giveItem: ''
      });
    }
    const linkedFact = facts[idx];
    if (linkedFact) {
      const fKey = linkedFact.flagKey || ('fait_' + slugifyFlag(linkedFact.title, String(idx + 1)));
      choices.push({
        id: uid('c'),
        text: `Parlez-moi de : ${linkedFact.title.slice(0, 42)}`,
        npcReply: (linkedFact.details || linkedFact.title).slice(0, 165),
        nextNodeId: 'n_root',
        condFlag: '', condItem: '', setFlag: fKey, giveItem: ''
      });
    }
    choices.push({
      id: uid('c'),
      text: `À plus tard, ${ch.name.split(' ')[0]}.`,
      npcReply: `Bonne chance, ${heroChar.name.split(' ')[0]}.`,
      nextNodeId: 'END',
      condFlag: '', condItem: '', setFlag: '', giveItem: ''
    });

    const charImgUrl = isValidMediaRef(ch.image) ? ch.image : '';
    const npcVoice = extractHappyVoiceFields(ch);
    dialogues.push({
      id: dlgId,
      name: ch.name || `PNJ ${idx + 1}`,
      speakerName: ch.name || `PNJ ${idx + 1}`,
      speakerColor: color,
      portraitUrl: charImgUrl,
      videoUrl: ch.videoUrl || '',
      imagePrompt: ch.imagePrompt || '',
      videoPrompt: ch.videoPrompt || '',
      ...npcVoice,
      startNodeId: 'n_root',
      nodes: [{ id: 'n_root', npcText: greeting, choices }]
    });

    const isLastNpc = idx === npcs.length - 1;
    const interactions = [
      { id: uid('r'), verb: 'talk', itemId: '', condFlag: '', actions: [{ type: 'dialogue', target: dlgId }] },
      { id: uid('r'), verb: 'look', itemId: '', condFlag: '', actions: [
        { type: 'say_hero', text: `${ch.name} (${ch.archetype || 'PNJ'}). ${(ch.appearance || ch.psychProfile || '').slice(0, 130)}` }
      ]}
    ];
    if (isLastNpc && items[0]) {
      interactions.push({
        id: uid('r'), verb: 'give', itemId: items[0].id, condFlag: '', actions: [
          { type: 'set_flag', target: 'histoire_accomplie', value: true },
          { type: 'sfx', value: 'fanfare' },
          { type: 'say_npc', text: `Tu as apporté ${items[0].name}... Le destin de cette histoire est scellé !` },
          { type: 'victory', title: `${hs.title || 'Aventure'} — Fin !`, text: hs.theme || hs.logline || "Scénario HappyScenar accompli dans HappyMonkey !" }
        ]
      });
    }

    targetSc.hotspots.push({
      id: uid('hs_npc'),
      name: ch.name || `PNJ ${idx + 1}`,
      type: 'npc',
      npcPreset: pickNpcPresetForHappyChar(ch, idx),
      charConfig: generateCharConfigFromHappyChar(ch, hs.genre, idx + 1),
      facing: nx > 160 ? -1 : 1,
      speechColor: color,
      spriteDataUrl: (!ch.spStudioConfig && charImgUrl) ? charImgUrl : '',
      happyPortraitUrl: charImgUrl,
      videoUrl: ch.videoUrl || '',
      imagePrompt: ch.imagePrompt || '',
      videoPrompt: ch.videoPrompt || '',
      ...(ch.happyMonkeySpriteAnim ? { spriteAnim: JSON.parse(JSON.stringify(ch.happyMonkeySpriteAnim)) } : {}),
      ...npcVoice,
      dialogueId: dlgId,
      happyCharId: ch.id,
      happyArchetype: ch.archetype || '',
      happyGoal: ch.want || ch.goal || '',
      x: nx, y: ny, w: 22, h: 38,
      walkTo: { x: Math.max(24, nx - 24), y: Math.min(138, ny + 36) },
      visible: true,
      interactions
    });
  });

  const heroGenCfg = generateCharConfigFromHappyChar(heroChar, hs.genre, 0);
  const heroImgUrl = isValidMediaRef(heroChar.image) ? heroChar.image : '';
  const heroVoice = extractHappyVoiceFields(heroChar);
  const preservedHsScenes = (hs.scenes && typeof hs.scenes === 'object' && !Array.isArray(hs.scenes))
    ? JSON.parse(JSON.stringify(hs.scenes))
    : null;
  return {
    meta: {
      title: hs.title || 'Scénario HappyScenar',
      introLine: (hs.logline || hs.theme || `Bienvenue dans ${hs.title || 'votre aventure'} !`).slice(0, 145),
      startSceneId: scenes[0].id,
      uiStyle: 'mi3',
      // Pont piloté par le JSON HappyScenar : le moteur graphique vient du scénario
      // (webgl_pbr, grim_25d, mi3_hd, thimbleweed_neo, retro_pixel), sinon le réglage courant.
      artStyle: (typeof hs.happyMonkeyArtStyle === 'string' && hs.happyMonkeyArtStyle) || getArtStyle(),
      artStyleLocked: Boolean(hs.happyMonkeyArtStyle)
    },
    hero: {
      name: heroChar.name || 'Héros',
      speechColor: '#ffffff',
      hairColor: heroGenCfg.hairColor || pal.hair,
      coatColor: heroGenCfg.primaryColor || pal.coat,
      pantsColor: heroGenCfg.pantsColor || pal.pants,
      portraitUrl: heroImgUrl,
      videoUrl: heroChar.videoUrl || '',
      imagePrompt: heroChar.imagePrompt || '',
      videoPrompt: heroChar.videoPrompt || '',
      ...(heroChar.happyMonkeySpriteAnim ? { spriteAnim: JSON.parse(JSON.stringify(heroChar.happyMonkeySpriteAnim)) } : {}),
      ...heroVoice,
      happyCharId: heroChar.id || null,
      charConfig: heroGenCfg
    },
    verbs: createDemoProject().verbs,
    flags,
    items,
    combinations: [],
    dialogues,
    scenes,
    happySource: {
      genre: hs.genre || 'fantasy',
      logline: hs.logline || '',
      theme: hs.theme || '',
      aiStyle: hs.aiStyle || '',
      stepAnswers: hs.stepAnswers || {},
      freeDraft: hs.freeDraft || '',
      moodboard: hs.moodboard || [],
      canonFacts: facts,
      scenes: preservedHsScenes
    }
  };
}
