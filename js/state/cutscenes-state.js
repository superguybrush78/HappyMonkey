/**
 * HappyMonkey — Modèle de données des cinématiques chorégraphiées (Cutscenes moteur).
 * Fichier : js/state/cutscenes-state.js
 */

const CHOREO_STEP_TYPES = [
  { id: 'move',         icon: '🚶', label: 'Déplacer personnage vers (x, y)' },
  { id: 'face',         icon: '🧭', label: 'Orienter personnage' },
  { id: 'say',          icon: '💬', label: 'Dire une réplique' },
  { id: 'anim',         icon: '🎞', label: 'Jouer un cycle d\'animation' },
  { id: 'sfx',          icon: '🔊', label: 'Jouer un effet sonore (SFX)' },
  { id: 'fade',         icon: '🌗', label: 'Fondu Noir / Blanc' },
  { id: 'wait',         icon: '⏱', label: 'Attendre (pause)' },
  { id: 'set_flag',     icon: '⚑',  label: 'Activer / désactiver un flag' },
  { id: 'give_item',    icon: '🎒', label: 'Donner un objet' },
  { id: 'set_visible',  icon: '👁', label: 'Afficher / cacher un hotspot' },
  { id: 'change_scene', icon: '🚪', label: 'Changer de scène' }
];

function ensureProjectCutscenes(proj) {
  const p = proj || (typeof project !== 'undefined' ? project : null);
  if (!p) return [];
  if (!Array.isArray(p.cutscenes)) p.cutscenes = [];
  p.cutscenes.forEach(c => {
    if (!c.id) c.id = uid('cut');
    if (typeof c.name !== 'string') c.name = 'Cinématique';
    if (!c.sceneId && Array.isArray(p.scenes) && p.scenes[0]) c.sceneId = p.scenes[0].id;
    if (typeof c.triggerOnSceneEnter !== 'boolean') c.triggerOnSceneEnter = false;
    if (typeof c.once !== 'boolean') c.once = true;
    if (typeof c.condFlag !== 'string') c.condFlag = '';
    if (typeof c.letterbox !== 'boolean') c.letterbox = true;
    if (typeof c.skippable !== 'boolean') c.skippable = true;
    if (!Array.isArray(c.steps)) c.steps = [];
    c.steps.forEach(st => {
      if (!st.id) st.id = uid('st');
    });
  });
  return p.cutscenes;
}

function getChoreoCutsceneById(cutId, proj) {
  const list = ensureProjectCutscenes(proj);
  return list.find(c => c.id === cutId) || null;
}

function getSceneEntryChoreoCutscenes(sceneId, proj) {
  const list = ensureProjectCutscenes(proj);
  return list.filter(c => c.triggerOnSceneEnter && c.sceneId === sceneId);
}

function createDefaultChoreoStep(type, sceneId) {
  const sc = (project?.scenes || []).find(s => s.id === sceneId) || project?.scenes?.[0];
  const firstFlag = Object.keys(project?.flags || {})[0] || '';
  const firstItem = project?.items?.[0]?.id || '';
  const firstHs = sc?.hotspots?.[0]?.id || '';
  const spawnX = sc?.spawn?.x ?? 160;
  const spawnY = sc?.spawn?.y ?? 124;

  const base = { id: uid('st'), type };
  switch (type) {
    case 'move':
      return Object.assign(base, {
        target: '__hero__',
        x: Math.max(20, Math.min(GAME_W - 20, spawnX + 45)),
        y: Math.max(80, Math.min(GAME_H - 8, spawnY)),
        speed: 1.65
      });
    case 'face':
      return Object.assign(base, { target: '__hero__', dir: 'right' });
    case 'say':
      return Object.assign(base, { target: '__hero__', text: 'Quel endroit mystérieux...', color: '' });
    case 'anim':
      return Object.assign(base, { target: '__hero__', cycleId: 'action', durationMs: 700 });
    case 'sfx':
      return Object.assign(base, { value: 'fanfare' });
    case 'fade':
      return Object.assign(base, { color: 'black', dir: 'in', durationMs: 650 });
    case 'wait':
      return Object.assign(base, { durationMs: 600 });
    case 'set_flag':
      return Object.assign(base, { target: firstFlag, value: true });
    case 'give_item':
      return Object.assign(base, { target: firstItem });
    case 'set_visible':
      return Object.assign(base, { target: firstHs, value: true });
    case 'change_scene':
      return Object.assign(base, { target: sc?.id || '', x: 160, y: 124 });
    default:
      return Object.assign(base, { type: 'wait', durationMs: 500 });
  }
}

function createDefaultChoreoCutscene(sceneId, name) {
  const sc = (project?.scenes || []).find(s => s.id === sceneId) || project?.scenes?.[0];
  const sid = sc?.id || '';
  const sx = sc?.spawn?.x ?? 90;
  const sy = sc?.spawn?.y ?? 126;
  return {
    id: uid('cut'),
    name: name || `Cinématique ${(project?.cutscenes?.length || 0) + 1}`,
    sceneId: sid,
    triggerOnSceneEnter: false,
    once: true,
    condFlag: '',
    letterbox: true,
    skippable: true,
    steps: [
      { id: uid('st'), type: 'fade', color: 'black', dir: 'in', durationMs: 650 },
      { id: uid('st'), type: 'move', target: '__hero__', x: Math.min(GAME_W - 24, sx + 55), y: sy, speed: 1.65 },
      { id: uid('st'), type: 'say', target: '__hero__', text: `Me voici enfin à ${sc?.name || 'destination'} !`, color: '' }
    ]
  };
}

function createIntroTemplateCutscene(scene) {
  const sc = scene || project?.scenes?.[0];
  const sid = sc?.id || '';
  const sx = sc?.spawn?.x ?? 70;
  const sy = sc?.spawn?.y ?? 126;
  const firstNpc = (sc?.hotspots || []).find(h => h.type === 'npc');
  const steps = [
    { id: uid('st'), type: 'fade', color: 'black', dir: 'in', durationMs: 700 },
    { id: uid('st'), type: 'sfx', value: 'fanfare' },
    { id: uid('st'), type: 'move', target: '__hero__', x: Math.min(GAME_W - 35, Math.max(40, sx + 60)), y: sy, speed: 1.65 },
    { id: uid('st'), type: 'anim', target: '__hero__', cycleId: 'look', durationMs: 650 },
    { id: uid('st'), type: 'say', target: '__hero__', text: project?.meta?.introLine || `L'aventure commence ici : ${sc?.name || 'Nouvelle scène'}.`, color: '' }
  ];
  if (firstNpc) {
    steps.push({ id: uid('st'), type: 'face', target: '__hero__', dir: (firstNpc.x + firstNpc.w / 2) >= sx + 60 ? 'right' : 'left' });
    steps.push({ id: uid('st'), type: 'say', target: firstNpc.id, text: `Tiens, un nouveau visage ! Bienvenue à ${sc?.name || 'bord'} !`, color: '' });
  }
  return {
    id: uid('cut'),
    name: `Intro — ${sc?.name || 'Scène'}`,
    sceneId: sid,
    triggerOnSceneEnter: true,
    once: true,
    condFlag: '',
    letterbox: true,
    skippable: true,
    steps
  };
}
