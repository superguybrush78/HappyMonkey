/**
 * HappyMonkey — Générateur de personnages : options, palettes, presets.
 * Fichier : js/chargen/chargen-data.js
 */

const CHARGEN_OPTIONS = {
  bodyType: [
    { id: 'normal', label: 'Normal' },
    { id: 'tall', label: 'Grand' },
    { id: 'stocky', label: 'Costaud' },
    { id: 'small', label: 'Petit' },
    { id: 'calavera', label: '💀 Calavera' },
    { id: 'ghost', label: '👻 Fantôme' }
  ],
  hairStyle: [
    { id: 'ponytail', label: 'Queue de cheval' },
    { id: 'spiky', label: 'Hirsute' },
    { id: 'long', label: 'Longs' },
    { id: 'bob', label: 'Carré' },
    { id: 'curly', label: 'Bouclés' },
    { id: 'mohawk', label: 'Crête' },
    { id: 'bald', label: 'Chauve' }
  ],
  hatStyle: [
    { id: 'none', label: 'Aucun' },
    { id: 'tricorn', label: 'Tricorne' },
    { id: 'captain_plume', label: 'Plume Capitaine' },
    { id: 'bandana', label: 'Bandana' },
    { id: 'voodoo', label: 'Chapeau Vaudou' },
    { id: 'hood', label: 'Capuche' },
    { id: 'crown', label: 'Couronne' },
    { id: 'helmet', label: 'Casque' },
    { id: 'straw', label: 'Paille' }
  ],
  faceExtra: [
    { id: 'none', label: 'Neutre' },
    { id: 'beard_full', label: 'Barbe fournie' },
    { id: 'beard_long', label: 'Longue barbe' },
    { id: 'mustache', label: 'Moustache' },
    { id: 'goatee', label: 'Bouc' },
    { id: 'eyepatch', label: 'Cache-œil' },
    { id: 'glasses', label: 'Lunettes' },
    { id: 'scar', label: 'Cicatrice' }
  ],
  outfitStyle: [
    { id: 'pirate', label: 'Chemise Pirate' },
    { id: 'coat', label: 'Manteau Capitaine' },
    { id: 'robe', label: 'Robe / Cape' },
    { id: 'vest', label: 'Gilet Marin' },
    { id: 'armor', label: 'Armure' },
    { id: 'suit_checkered', label: 'Veste à carreaux' },
    { id: 'stillsuit', label: 'Distille / Sci-Fi' }
  ],
  prop: [
    { id: 'none', label: 'Aucun' },
    { id: 'cutlass', label: '⚔ Sabre / Lame' },
    { id: 'mug', label: '🍺 Chope de Grog' },
    { id: 'staff', label: '🪄 Bâton Vaudou' },
    { id: 'lantern', label: '🏮 Lanterne' },
    { id: 'map', label: '🗺 Carte au trésor' },
    { id: 'hook', label: '🪝 Crochet' },
    { id: 'parrot', label: '🦜 Perroquet' }
  ]
};

const CHARGEN_SWATCHES = {
  skinColor: ['#fce0c8', '#f2c6a0', '#dfa67c', '#b57b52', '#7c4d30', '#4f3020', '#74f5a8', '#93c5fd'],
  hairColor: ['#f2c94c', '#b45309', '#c83e2b', '#4a2c18', '#1c1917', '#e5e7eb', '#7c3aed', '#0ea5e9'],
  hatColor: ['#1e1929', '#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#581c87', '#d97706', '#475569']
};

const CHARGEN_PRESETS = [
  {
    id: 'pirate_hero', label: '⚓ Apprenti Pirate',
    meta: {
      name: 'Guybrush Flots-Doux', archetype: 'Protagoniste',
      goal: 'Devenir le plus grand pirate des Caraïbes',
      speechColor: '#ffffff',
      lookText: "Un apprenti pirate plein d'enthousiasme et très mauvais en apnée.",
      greeting: "Bonjour ! Je vends ces magnifiques vestes en cuir !"
    },
    config: {
      bodyType: 'normal', skinColor: '#f2c6a0', hairStyle: 'ponytail', hairColor: '#f2c94c',
      hatStyle: 'none', hatColor: '#1e1929', faceExtra: 'none',
      outfitStyle: 'pirate', primaryColor: '#2b5ea8', secondaryColor: '#f2efe9', pantsColor: '#2a223b', prop: 'map'
    }
  },
  {
    id: 'captain', label: '🏴‍☠️ Capitaine',
    meta: {
      name: 'Capitaine Barbe-Salée', archetype: 'Mentor',
      goal: 'Retrouver son galion échoué dans la brume',
      speechColor: '#ffcf6b',
      lookText: "Un vieux loup de mer dont la barbe sent la poudre et le grog.",
      greeting: "Mille sabords ! Tu cherches un embarquement ou des ennuis ?"
    },
    config: {
      bodyType: 'stocky', skinColor: '#dfa67c', hairStyle: 'curly', hairColor: '#3b2417',
      hatStyle: 'captain_plume', hatColor: '#1a1423', faceExtra: 'beard_full',
      outfitStyle: 'coat', primaryColor: '#9e2436', secondaryColor: '#f5e6c8', pantsColor: '#1f1926', prop: 'hook'
    }
  },
  {
    id: 'voodoo', label: '🔮 Dame Vaudou',
    meta: {
      name: 'Maman Coraline', archetype: 'Oracle',
      goal: 'Protéger l\'équilibre mystique de l\'archipel',
      speechColor: '#f0a6ff',
      lookText: "Une prêtresse vaudou entourée de bougies et de fioles mystérieuses.",
      greeting: "Les esprits m'avaient annoncé ta visite... et ton manque de pièces d'or."
    },
    config: {
      bodyType: 'tall', skinColor: '#7c4d30', hairStyle: 'long', hairColor: '#1c1917',
      hatStyle: 'voodoo', hatColor: '#4c1d95', faceExtra: 'none',
      outfitStyle: 'robe', primaryColor: '#5b21b6', secondaryColor: '#f5c542', pantsColor: '#1e1b4b', prop: 'staff'
    }
  },
  {
    id: 'ghost', label: '👻 Fantôme',
    meta: {
      name: 'Amiral Mal-Embaume', archetype: 'Antagoniste',
      goal: 'Régner sur les sept mers depuis l\'au-delà',
      speechColor: '#8ef5c8',
      lookText: "Une silhouette spectrale verdâtre qui lévite au-dessus du plancher.",
      greeting: "Bwahahaha ! Nul mortel ne volera mon trésor maudit !"
    },
    config: {
      bodyType: 'ghost', skinColor: '#74f5a8', hairStyle: 'spiky', hairColor: '#0f2f24',
      hatStyle: 'tricorn', hatColor: '#0f2922', faceExtra: 'beard_long',
      outfitStyle: 'coat', primaryColor: '#1f6f4a', secondaryColor: '#86efac', pantsColor: '#0b2920', prop: 'cutlass'
    }
  },
  {
    id: 'merchant', label: '💼 Marchand',
    meta: {
      name: 'Stanislas Bon-Affaire', archetype: 'Marchand',
      goal: 'Vendre un navire d\'occasion à n\'importe qui',
      speechColor: '#7dd3fc',
      lookText: "Sa veste à carreaux bouge plus vite que ses arguments commerciaux.",
      greeting: "Mon ami ! J'ai JUSTEMENT le bateau d'occasion dont vous rêviez !"
    },
    config: {
      bodyType: 'tall', skinColor: '#f2c6a0', hairStyle: 'bob', hairColor: '#4a2c18',
      hatStyle: 'straw', hatColor: '#d97706', faceExtra: 'mustache',
      outfitStyle: 'suit_checkered', primaryColor: '#0284c7', secondaryColor: '#facc15', pantsColor: '#1e293b', prop: 'map'
    }
  },
  {
    id: 'nomad', label: '🏜 Nomade / Sci-Fi',
    meta: {
      name: 'Kaelen des Dunes', archetype: 'Allié',
      goal: 'Préserver l\'eau sacrée et libérer le désert',
      speechColor: '#fde047',
      lookText: "Un éclaireur vêtu d'une combinaison filtrante couverte de sable fin.",
      greeting: "Marche sans rythme sur le sable, étranger, ou le désert te réclamera."
    },
    config: {
      bodyType: 'normal', skinColor: '#dfa67c', hairStyle: 'long', hairColor: '#1c1917',
      hatStyle: 'hood', hatColor: '#44403c', faceExtra: 'scar',
      outfitStyle: 'stillsuit', primaryColor: '#3f3f46', secondaryColor: '#a8a29e', pantsColor: '#27272a', prop: 'cutlass'
    }
  },
  {
    id: 'calavera', label: '💀 Calavera (Grim)',
    meta: {
      name: 'Manny Calavera', archetype: 'Agent Noir',
      goal: 'Vendre un billet de 1ère classe sur le Neuf Express',
      speechColor: '#fef3c7',
      lookText: "Un squelette en smoking impeccable tout droit sorti du Département des Morts.",
      greeting: "Ma faux ? Je la garde toujours là où mon cœur se trouvait autrefois."
    },
    config: {
      bodyType: 'calavera', skinColor: '#f7f3e6', hairStyle: 'bald', hairColor: '#1c1917',
      hatStyle: 'none', hatColor: '#1e1929', faceExtra: 'none',
      outfitStyle: 'coat', primaryColor: '#1c1917', secondaryColor: '#f8fafc', pantsColor: '#0f172a', prop: 'lantern'
    }
  },
  {
    id: 'governor', label: '👑 Gouverneure',
    meta: {
      name: 'Gouverneure Elaine', archetype: 'Alliée',
      goal: 'Défendre l\'île contre les pirates fantômes',
      speechColor: '#fca5a5',
      lookText: "Aussi redoutable au sabre qu'en diplomatie insulaire.",
      greeting: "Si tu comptes sauver l'archipel, commence par réparer ce ponton !"
    },
    config: {
      bodyType: 'normal', skinColor: '#f2c6a0', hairStyle: 'long', hairColor: '#c83e2b',
      hatStyle: 'crown', hatColor: '#d97706', faceExtra: 'none',
      outfitStyle: 'pirate', primaryColor: '#166534', secondaryColor: '#fef9c3', pantsColor: '#292524', prop: 'cutlass'
    }
  }
];

const CHARGEN_RANDOM_POOL = {
  firstNames: ['Malo', 'Morgane', 'Barnabé', 'Céleste', 'Gaspard', 'Sybille', 'Théodore', 'Roxane', 'Hector', 'Isolde', 'Paco', 'Zélie', 'Balthazar', 'Albane'],
  surnames: ['Barbe-Mousse', 'Sabre-Mou', 'du Lagon', 'Vent-Contraire', 'Boussole-Folle', 'des Brumes', 'Main-d\'Or', 'Grog-Fort', 'Longue-Vue', 'des Dunes', 'Jambe-Agile', 'Flibuste'],
  titles: ['Capitaine', 'Dame', 'Maître', 'Mousse', 'Corsaire', 'Archiviste', 'Alchimiste', 'Éclaireur', ''],
  archetypes: ['Allié', 'Mentor', 'Marchand', 'Antagoniste', 'Gardien', 'Oracle', 'Espion', 'Pirate'],
  goals: [
    "Déchiffrer la carte du Singe d'Or avant la marée haute",
    "Retrouver son perroquet qui connaît le mot de passe secret",
    "Prouver que les légendes de l'île aux Brumes sont bien réelles",
    "Vendre la dernière fiole de grog millésimé de la taverne",
    "Ouvrir le coffre scellé du gouverneur sans éveiller les gardes",
    "Échapper à la malédiction du compas inversé"
  ],
  lookTemplates: [
    "Un personnage à l'air louche mais curieusement sympathique.",
    "Quelqu'un qui semble connaître tous les secrets de cette île.",
    "On dirait un vétéran de mille aventures Point & Click.",
    "Son costume seul mériterait une énigme d'inventaire."
  ],
  greetings: [
    "Hé ! Toi là ! Tu n'aurais pas vu une clé en or traîner par ici ?",
    "Bienvenue voyageur ! Un bon conseil : examine toujours deux fois ce qui brille.",
    "J'ai entendu dire que tu cherches le trésor... On pourrait s'entendre !",
    "Ne me dérange pas, je réfléchis à un duel d'insultes mémorable.",
    "Tu as l'air d'avoir les poches pleines d'objets improbables. Montre-moi ça !"
  ],
  outfitPrimaries: ['#2b5ea8', '#9e2436', '#166534', '#6d28d9', '#b45309', '#0f766e', '#334155', '#be185d'],
  outfitSecondaries: ['#f2efe9', '#fef08a', '#cbd5e1', '#fed7aa', '#bae6fd', '#e9d5ff'],
  pantsColors: ['#2a223b', '#1e293b', '#292524', '#312e81', '#3f2e21', '#14532d'],
  speechColors: ['#ffcf6b', '#8ef5c8', '#7dd3fc', '#f0a6ff', '#fca5a5', '#fde047', '#ffffff']
};
