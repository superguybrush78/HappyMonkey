/**
 * HappyMonkey — Générateur de personnages : conversions de configurations.
 * Fichier : js/chargen/chargen-convert.js
 */

function charConfigFromHero(hero) {
  if (hero && hero.charConfig) return JSON.parse(JSON.stringify(hero.charConfig));
  return {
    bodyType: 'normal',
    skinColor: '#f2c6a0',
    hairStyle: 'ponytail',
    hairColor: hero?.hairColor || '#f2c94c',
    hatStyle: 'none',
    hatColor: '#1e1929',
    faceExtra: 'none',
    outfitStyle: 'pirate',
    primaryColor: hero?.coatColor || '#2b5ea8',
    secondaryColor: '#f2efe9',
    pantsColor: hero?.pantsColor || '#2a223b',
    prop: 'none'
  };
}

function charConfigFromNpc(npc) {
  if (npc && npc.charConfig) return JSON.parse(JSON.stringify(npc.charConfig));
  const p = npc?.npcPreset || 'captain';
  const map = {
    captain: CHARGEN_PRESETS[1].config,
    voodoo: CHARGEN_PRESETS[2].config,
    ghost: CHARGEN_PRESETS[3].config,
    merchant: CHARGEN_PRESETS[4].config,
    hermit: {
      bodyType: 'normal', skinColor: '#e8b994', hairStyle: 'bald', hairColor: '#e5e7eb',
      hatStyle: 'hood', hatColor: '#1c362c', faceExtra: 'beard_long',
      outfitStyle: 'robe', primaryColor: '#284a3d', secondaryColor: '#cbd5e1', pantsColor: '#1c362c', prop: 'staff'
    },
    parrot: {
      bodyType: 'small', skinColor: '#dfa67c', hairStyle: 'spiky', hairColor: '#dc2626',
      hatStyle: 'bandana', hatColor: '#1d4ed8', faceExtra: 'eyepatch',
      outfitStyle: 'vest', primaryColor: '#b91c1c', secondaryColor: '#fef08a', pantsColor: '#1e293b', prop: 'parrot'
    }
  };
  return JSON.parse(JSON.stringify(map[p] || CHARGEN_PRESETS[1].config));
}

function charConfigFromSpStudio(sp, ch) {
  if (!sp || typeof sp !== 'object') return null;
  const txt = `${ch?.name || ''} ${ch?.archetype || ''} ${ch?.appearance || ''}`.toLowerCase();
  const bodyMap = {
    standard: 'normal', slim: 'normal', athletic: 'normal',
    broad: 'stocky', muscular: 'stocky', heavy: 'stocky',
    elder: 'tall', tall: 'tall', child: 'small', small: 'small'
  };
  let bodyType = bodyMap[sp.body] || 'normal';
  if (/calavera|squelette|grim fandango/.test(txt)) bodyType = 'calavera';
  else if (/fant[oô]me|spectr|revenant/.test(txt)) bodyType = 'ghost';

  const hairMap = {
    none: 'bald', bald: 'bald',
    wavy: 'curly', curly: 'curly', afro: 'curly',
    long: 'long', ponytail: 'ponytail',
    short: 'bob', slick: 'bob', bob: 'bob', bun: 'bob', fringe: 'bob',
    spiky: 'spiky', mohawk: 'mohawk'
  };
  const hatMap = {
    none: 'none', hood: 'hood',
    crown: 'crown', tiara: 'crown',
    helmet: 'helmet',
    headband: 'bandana', bandana: 'bandana',
    tophat: 'voodoo', voodoo: 'voodoo', wizard: 'voodoo',
    cap: 'straw', cowboy: 'straw', straw: 'straw',
    tricorn: 'tricorn', fedora: 'tricorn', pirate: 'captain_plume'
  };
  const outfitMap = {
    scifi: 'stillsuit', cyber: 'stillsuit',
    mage: 'robe', cape: 'robe', dress: 'robe', gala: 'robe', robe: 'robe',
    armor: 'armor', uniform: 'armor',
    trench: 'coat', suit: 'coat', coat: 'coat', jacket: 'coat',
    western: 'vest', hoodie: 'vest', vest: 'vest',
    checkered: 'suit_checkered', pirate: 'pirate'
  };
  const propMap = {
    none: 'none', sword: 'cutlass', knife: 'cutlass', axe: 'cutlass',
    staff: 'staff', wand: 'staff',
    scroll: 'map', book: 'map', satchel: 'map', map: 'map',
    potion: 'mug', mug: 'mug', cup: 'mug',
    lantern: 'lantern', torch: 'lantern',
    hook: 'hook', parrot: 'parrot'
  };

  let faceExtra = 'none';
  if (sp.glasses === 'eyepatch') faceExtra = 'eyepatch';
  else if (sp.glasses && sp.glasses !== 'none') faceExtra = 'glasses';
  else if (sp.facial === 'fullbeard' || sp.facial === 'stubble') faceExtra = 'beard_full';
  else if (sp.facial === 'longbeard') faceExtra = 'beard_long';
  else if (sp.facial === 'goatee') faceExtra = 'goatee';
  else if (sp.facial === 'mustache') faceExtra = 'mustache';
  else if (sp.facial === 'scar') faceExtra = 'scar';

  return {
    bodyType,
    skinColor: sp.skinColor || '#f2c6a0',
    hairStyle: hairMap[sp.hair] || 'bob',
    hairColor: sp.hairColor || '#3b2416',
    hatStyle: hatMap[sp.hat] || 'none',
    hatColor: sp.hatColor || '#1e293b',
    faceExtra,
    outfitStyle: outfitMap[sp.outfit] || 'coat',
    primaryColor: sp.outfitColor || '#1e293b',
    secondaryColor: sp.outfitAccent || '#f59e0b',
    pantsColor: sp.outfitColor || '#1e293b',
    prop: propMap[sp.prop] || 'none'
  };
}

function charConfigToSpStudio(cfg) {
  const c = cfg || {};
  const bodyMap = { normal: 'standard', tall: 'elder', stocky: 'broad', small: 'slim', calavera: 'slim', ghost: 'standard' };
  const hairMap = { ponytail: 'wavy', spiky: 'spiky', long: 'long', bob: 'bob', curly: 'curly', mohawk: 'spiky', bald: 'none' };
  const hatMap = { none: 'none', tricorn: 'fedora', captain_plume: 'fedora', bandana: 'headband', voodoo: 'tophat', hood: 'hood', crown: 'crown', helmet: 'helmet', straw: 'cap' };
  const outfitMap = { pirate: 'jacket', coat: 'trench', robe: 'mage', vest: 'western', armor: 'armor', suit_checkered: 'suit', stillsuit: 'scifi' };
  const propMap = { none: 'none', cutlass: 'sword', mug: 'potion', staff: 'staff', lantern: 'lantern', map: 'scroll', hook: 'key', parrot: 'satchel' };
  const facialMap = { beard_full: 'fullbeard', beard_long: 'longbeard', mustache: 'mustache', goatee: 'goatee', scar: 'scar' };
  return {
    body: bodyMap[c.bodyType] || 'standard',
    skinColor: c.skinColor || '#f2c6a0',
    hair: hairMap[c.hairStyle] || 'wavy',
    hairColor: c.hairColor || '#3b2416',
    eyes: 'determined',
    eyeColor: '#0284c7',
    eyebrows: 'natural',
    mouth: 'neutral',
    facial: facialMap[c.faceExtra] || 'none',
    glasses: c.faceExtra === 'glasses' ? 'round' : (c.faceExtra === 'eyepatch' ? 'eyepatch' : 'none'),
    hat: hatMap[c.hatStyle] || 'none',
    hatColor: c.hatColor || '#1e293b',
    outfit: outfitMap[c.outfitStyle] || 'jacket',
    outfitColor: c.primaryColor || '#2b5ea8',
    outfitAccent: c.secondaryColor || '#f5c542',
    neck: 'none',
    prop: propMap[c.prop] || 'none',
    aura: c.bodyType === 'ghost' ? 'magic' : 'none',
    bg: 'studio',
    bgColor: '#1e293b'
  };
}

function generateCharConfigFromHappyChar(ch, genre, idx) {
  if (ch && ch.spStudioConfig && typeof ch.spStudioConfig === 'object') {
    const mapped = charConfigFromSpStudio(ch.spStudioConfig, ch);
    if (mapped) return mapped;
  }
  const txt = `${ch?.name || ''} ${ch?.archetype || ''} ${ch?.role || ''} ${ch?.appearance || ''} ${ch?.psychProfile || ''}`.toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
  const seed = Math.abs(h + (idx + 1) * 97);
  const pick = (arr, off = 0) => arr[(seed + off) % arr.length];

  const isSciFi = genre === 'sf' || genre === 'scifi' || /fremen|arrakis|dune|sietch|distille|vaisseau|spati|cyber|plan[eè]te/.test(txt);
  const isGhost = /fant[oô]me|spectr|revenant|squelette/.test(txt);
  const isRoyal = /empereur|roi|reine|prince|princesse|duc|baron|noble|imp[eé]rial/.test(txt);
  const isMystic = /sorci[eè]re|vaudou|pr[eê]tre|mage|oracle|ermite|sage|dame|r[eé]v[eé]rende|mentor/.test(txt);
  const isWarrior = /guerrier|soldat|garde|capitaine|commandant|combattant|duel|harkonnen|feyd/.test(txt);
  const isFemale = /dame|princesse|reine|sorci[eè]re|chani|jessica|irulan|m[eè]re|femme|fille|lady|all[ií][eé]e/.test(txt);

  let bodyType = 'normal';
  if (isGhost) bodyType = 'ghost';
  else if (/baron|colosse|g[eé]ant|costaud|gros/.test(txt)) bodyType = 'stocky';
  else if (/grand|empereur|mage/.test(txt)) bodyType = 'tall';

  let outfitStyle = isSciFi ? 'stillsuit' : 'pirate';
  if (isRoyal) outfitStyle = 'robe';
  else if (isMystic) outfitStyle = 'robe';
  else if (isWarrior && !isSciFi) outfitStyle = 'armor';
  else if (/marchand|vendeur|banquier/.test(txt)) outfitStyle = 'suit_checkered';
  else if (/capitaine|pirate|amiral/.test(txt)) outfitStyle = 'coat';

  let hatStyle = 'none';
  if (/empereur|roi|reine|princesse/.test(txt)) hatStyle = 'crown';
  else if (isMystic && !isSciFi) hatStyle = /vaudou|sorci/.test(txt) ? 'voodoo' : 'hood';
  else if (isSciFi && /fremen|d[eé]sert|sietch|stilgar|chani/.test(txt)) hatStyle = 'hood';
  else if (/capitaine|pirate|amiral/.test(txt)) hatStyle = 'captain_plume';
  else if (/garde|chevalier|soldat/.test(txt)) hatStyle = 'helmet';
  else if (seed % 4 === 0 && !isFemale) hatStyle = isSciFi ? 'hood' : 'tricorn';

  let hairStyle = isFemale ? pick(['long', 'bob', 'ponytail'], 3) : pick(['ponytail', 'spiky', 'curly', 'bob', 'bald'], 2);
  if (/baron|feyd|chauve|ras[eé]/.test(txt)) hairStyle = 'bald';

  let faceExtra = 'none';
  if (!isFemale) {
    if (/barbe|stilgar|ermite|sage|mentor/.test(txt)) faceExtra = 'beard_full';
    else if (/cicatrice|gurney|guerrier/.test(txt)) faceExtra = 'scar';
    else if (/borgne|pirate/.test(txt)) faceExtra = 'eyepatch';
    else if (/savant|docteur|lunette/.test(txt)) faceExtra = 'glasses';
    else if (seed % 5 === 0) faceExtra = 'goatee';
  }

  let prop = 'none';
  if (isWarrior || /krys|lame|sabre|[eé]p[eé]e|paul|chani|feyd|gurney/.test(txt)) prop = 'cutlass';
  else if (isMystic) prop = 'staff';
  else if (/marchand|navigateur/.test(txt)) prop = 'map';
  else if (/taverne|barman|aubergiste/.test(txt)) prop = 'mug';
  else if (seed % 6 === 0) prop = 'lantern';

  return {
    bodyType,
    skinColor: isGhost ? '#74f5a8' : pick(['#fce0c8', '#f2c6a0', '#dfa67c', '#b57b52', '#7c4d30'], 1),
    hairStyle,
    hairColor: pick(['#1c1917', '#4a2c18', '#b45309', '#f2c94c', '#c83e2b', '#e5e7eb'], 4),
    hatStyle,
    hatColor: pick(['#1e1929', '#44403c', '#7f1d1d', '#1e3a8a', '#4c1d95', '#78350f'], 5),
    faceExtra,
    outfitStyle,
    primaryColor: pick(CHARGEN_RANDOM_POOL.outfitPrimaries, 6),
    secondaryColor: pick(CHARGEN_RANDOM_POOL.outfitSecondaries, 7),
    pantsColor: pick(CHARGEN_RANDOM_POOL.pantsColors, 8),
    prop
  };
}
