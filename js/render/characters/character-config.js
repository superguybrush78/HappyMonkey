/**
 * HappyMonkey — Résolution des configurations de personnages (héros / PNJ).
 * Fichier : js/render/characters/character-config.js
 */

function resolveHeroCharCfg(heroCfg) {
  if (heroCfg && heroCfg.charConfig) return heroCfg.charConfig;
  return {
    bodyType: 'normal', skinColor: '#f2c6a0',
    hairStyle: 'ponytail', hairColor: heroCfg?.hairColor || '#f2c94c',
    hatStyle: 'none', hatColor: '#1e1929', faceExtra: 'none',
    outfitStyle: 'pirate', primaryColor: heroCfg?.coatColor || '#2b5ea8',
    secondaryColor: '#f2efe9', pantsColor: heroCfg?.pantsColor || '#2a223b', prop: 'none'
  };
}

function resolveNpcCharCfg(preset, charConfig) {
  if (charConfig) return charConfig;
  const p = preset || 'captain';
  if (p === 'hermit') return { bodyType: 'normal', skinColor: '#e8b994', hairStyle: 'bald', hairColor: '#e5e7eb', hatStyle: 'hood', hatColor: '#1c362c', faceExtra: 'beard_long', outfitStyle: 'robe', primaryColor: '#284a3d', secondaryColor: '#cbd5e1', pantsColor: '#1c362c', prop: 'staff' };
  if (p === 'ghost') return { bodyType: 'ghost', skinColor: '#74f5a8', hairStyle: 'spiky', hairColor: '#0f2f24', hatStyle: 'tricorn', hatColor: '#0f2922', faceExtra: 'beard_long', outfitStyle: 'coat', primaryColor: '#1f6f4a', secondaryColor: '#86efac', pantsColor: '#0b2920', prop: 'cutlass' };
  if (p === 'voodoo') return { bodyType: 'tall', skinColor: '#7c4d30', hairStyle: 'long', hairColor: '#1c1917', hatStyle: 'voodoo', hatColor: '#4c1d95', faceExtra: 'none', outfitStyle: 'robe', primaryColor: '#5b21b6', secondaryColor: '#f5c542', pantsColor: '#1e1b4b', prop: 'staff' };
  if (p === 'parrot') return { bodyType: 'small', skinColor: '#dfa67c', hairStyle: 'spiky', hairColor: '#dc2626', hatStyle: 'bandana', hatColor: '#1d4ed8', faceExtra: 'eyepatch', outfitStyle: 'vest', primaryColor: '#b91c1c', secondaryColor: '#fef08a', pantsColor: '#1e293b', prop: 'parrot' };
  if (p === 'merchant') return { bodyType: 'tall', skinColor: '#f2c6a0', hairStyle: 'bob', hairColor: '#4a2c18', hatStyle: 'straw', hatColor: '#d97706', faceExtra: 'mustache', outfitStyle: 'suit_checkered', primaryColor: '#0284c7', secondaryColor: '#facc15', pantsColor: '#1e293b', prop: 'map' };
  return { bodyType: 'stocky', skinColor: '#dfa67c', hairStyle: 'curly', hairColor: '#3b2417', hatStyle: 'captain_plume', hatColor: '#1a1423', faceExtra: 'beard_full', outfitStyle: 'coat', primaryColor: '#9e2436', secondaryColor: '#f5e6c8', pantsColor: '#1f1926', prop: 'hook' };
}
