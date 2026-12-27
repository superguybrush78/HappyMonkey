/**
 * HappyMonkey — Constantes globales, palette VGA, presets PNJ, icônes, types d’actions et de SFX.
 * Fichier : js/config/constants.js
 */

const GAME_W = 320;
const GAME_H = 148;
const STORAGE_KEY = 'happymonkey_project_v1';

// Temps d'inactivité (ms) avant de jouer le cycle 'boredom' (Impatience / Ennui).
// Surchargeable par projet via project.meta.boredomDelayMs.
const HM_BOREDOM_DELAY_MS = 8000;

const MI_PALETTE = [
  '#080710', '#16132b', '#27214a', '#3f3570', '#63539e', '#9c8fd6',
  '#1e120d', '#472a18', '#754626', '#a86b3a', '#d99e5b', '#f7d58b',
  '#0b2920', '#18523c', '#2e8756', '#5ec468', '#a9f06c', '#e8f7b2',
  '#243e6b', '#3374b5', '#58b3e0', '#b5ebff', '#a82838', '#f0544f'
];

const NPC_PRESETS = {
  captain: { label: 'Capitaine Pirate', color: '#ffcf6b' },
  hermit:  { label: 'Ermite du Guet', color: '#8ef5c8' },
  voodoo:  { label: 'Prêtresse Vaudou', color: '#f0a6ff' },
  ghost:   { label: 'Pirate Fantôme', color: '#6eff9e' },
  merchant:{ label: 'Marchand Exubérant', color: '#7dd3fc' },
  parrot:  { label: 'Perroquet Bavard', color: '#fca5a5' }
};

const ITEM_ICONS = {
  key:     'Clé rouillée',
  grog:    'Chope de Grog',
  map:     'Carte au trésor',
  shovel:  'Vieille pelle',
  chicken: 'Poulet en caoutchouc',
  coin:    'Pièce de huit',
  poster:  'Affiche',
  rope:    'Corde',
  sword:   'Sabre',
  gem:     'Rubis maudit',
  bottle:  'Bouteille',
  lantern: 'Lanterne'
};

const ACTION_TYPES = [
  { id: 'say_hero',     label: '💬 Dire (Héros)' },
  { id: 'say_npc',      label: '🗣 Dire (PNJ / Narrateur)' },
  { id: 'dialogue',     label: '🌿 Lancer un dialogue' },
  { id: 'give_item',    label: '🎒 Ajouter objet à l\'inventaire' },
  { id: 'remove_item',  label: '🗑 Retirer objet de l\'inventaire' },
  { id: 'set_flag',     label: '⚑ Définir une variable (flag)' },
  { id: 'change_scene', label: '🚪 Changer de scène' },
  { id: 'set_visible',  label: '👁 Afficher / Cacher un hotspot' },
  { id: 'sfx',          label: '🔊 Jouer un effet sonore' },
  { id: 'play_anim',    label: '🎞 Jouer une animation (cycle)' },
  { id: 'play_choreo',  label: '🎭 Lancer Cinématique moteur' },
  { id: 'play_cutscene', label: '🎬 Lancer Cut-scene Vidéo' },
  { id: 'victory',      label: '🏆 Déclencher la victoire' }
];

const SFX_TYPES = [
  { id: 'pickup',     label: '🎒 Ramasser objet' },
  { id: 'door',       label: '🚪 Porte en bois' },
  { id: 'unlock',     label: '🔓 Déverrouiller coffre' },
  { id: 'chest_open', label: '🧰 Ouverture coffre / tiroir' },
  { id: 'fanfare',    label: '🎺 Fanfare pirate' },
  { id: 'magic',      label: '✨ Effet magique / vaudou' },
  { id: 'sword',      label: '⚔ Cliquetis d\'acier / lame' },
  { id: 'splash',     label: '💦 Éclaboussure d\'eau' },
  { id: 'paper',      label: '📜 Parchemin / Carte' },
  { id: 'drink',      label: '🍺 Boire / Verre' },
  { id: 'error',      label: '❌ Échec / Refus' },
  { id: 'click',      label: '🔘 Clic rétro' },
  { id: 'step_wood',  label: '🪵 Pas sur bois' },
  { id: 'step_stone', label: '🪨 Pas sur pierre' },
  { id: 'step_sand',  label: '🏖 Pas sur sable' },
  { id: 'step_grass', label: '🌿 Pas sur herbe' },
  { id: 'step_metal', label: '⚙ Pas sur métal' }
];

const MUSIC_TRACKS = {
  auto:          '🎵 Automatique (selon décor)',
  pirate_shanty: '🏴‍☠️ Thème Taverne / Caraïbes',
  dock_night:    '🌙 Quai nocturne (Basse & Clavecin)',
  cliff_wind:    '💨 Falaise & Brise mystérieuse',
  voodoo_drums:  '🔮 Percussions Vaudou / Jungle',
  desert_mystic: '🏜 Mirage / Dunes cosmiques',
  island_breeze: '🌴 Lagon tropical',
  high_seas:     '⚓ Grand Large / Navire',
  custom:        '🎧 Audio personnalisé (.mp3/.ogg/.wav)',
  none:          '🔇 Silence (sans musique)'
};

const FOOTSTEP_SURFACES = {
  auto:  '🥾 Auto (selon décor)',
  wood:  '🪵 Bois / Ponton',
  stone: '🪨 Pierre / Pavés',
  sand:  '🏖 Sable / Plage',
  grass: '🌿 Herbe / Jungle',
  metal: '⚙ Métal / Coursive',
  none:  '🔇 Silencieux'
};

function uid(prefix = 'id') {
  return prefix + '_' + Math.random().toString(36).slice(2, 8);
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast-anim bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] shadow-lg rounded-lg px-3 py-2 text-xs font-medium';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
