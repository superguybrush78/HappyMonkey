/**
 * HappyMonkey — Projet de démonstration jouable par défaut.
 * Fichier : js/data/demo-project.js
 */

function createDemoProject() {
  return {
    meta: {
      title: "Le Secret du Singe d'Or",
      introLine: "Bienvenue sur l'Île de Mêlée ! Trouvez le légendaire Singe d'Or.",
      startSceneId: 'scene_dock',
      uiStyle: 'mi3',
      artStyle: 'webgl_pbr'
    },
    hero: {
      name: 'Guybrush',
      speechColor: '#ffffff',
      hairColor: '#f2c94c',
      coatColor: '#2b5ea8',
      pantsColor: '#262038'
    },
    verbs: [
      { id: 'give',  label: 'Donner',    defaultReply: "Je préfère garder ça pour l'instant." },
      { id: 'open',  label: 'Ouvrir',    defaultReply: "Ça ne semble pas pouvoir s'ouvrir." },
      { id: 'close', label: 'Fermer',    defaultReply: "C'est déjà fermé, ou ça ne se ferme pas." },
      { id: 'pick',  label: 'Prendre',   defaultReply: "Je ne peux pas emporter ça dans mes poches." },
      { id: 'look',  label: 'Regarder',  defaultReply: "Rien d'extraordinaire à signaler." },
      { id: 'talk',  label: 'Parler à',  defaultReply: "Je doute fort que ça me réponde." },
      { id: 'use',   label: 'Utiliser',  defaultReply: "Je ne vois pas comment utiliser ça ainsi." },
      { id: 'push',  label: 'Pousser',   defaultReply: "Ça ne bouge pas d'un pouce." },
      { id: 'pull',  label: 'Tirer',     defaultReply: "Inutile de tirer dessus." }
    ],
    flags: {
      caisse_ouverte: false,
      coffre_ouvert: false,
      capitaine_content: false,
      tresor_localise: false,
      duel_gagne: false,
      tresor_trouve: false
    },
    items: [
      { id: 'item_key', name: 'Clé rouillée', icon: 'key', description: "Une vieille clé en fer rouillé trouvée dans la caisse du quai.", startOwned: false },
      { id: 'item_grog', name: 'Chope de Grog', icon: 'grog', description: "Un grog mousseux qui dissout probablement les coques de navires.", startOwned: false },
      { id: 'item_map', name: 'Carte au trésor', icon: 'map', description: "Elle indique clairement une croix (X) au sommet de la Falaise du Guet !", startOwned: false },
      { id: 'item_shovel', name: 'Vieille pelle', icon: 'shovel', description: "Solide et prête à creuser. Aucun trésor ne lui résiste.", startOwned: false },
      { id: 'item_chicken', name: 'Poulet à poulie', icon: 'chicken', description: "Un poulet en caoutchouc avec une poulie au milieu. Culte !", startOwned: false }
    ],
    combinations: [
      {
        id: 'combo_1',
        itemA: 'item_map',
        itemB: 'item_shovel',
        resultItem: '',
        consume: false,
        flag: 'tresor_localise',
        reply: "J'ai la carte ET la pelle ! Direction la Croix (X) sur la Falaise du Guet !"
      }
    ],
    dialogues: [
      {
        id: 'dlg_captain',
        name: 'Capitaine Barbe-Mousse',
        speakerName: 'Capitaine Barbe-Mousse',
        speakerColor: '#ffcf6b',
        startNodeId: 'n_root',
        nodes: [
          {
            id: 'n_root',
            npcText: "Ohé moussaillon ! Qu'est-ce qui t'amène au Scumm Bar ?",
            choices: [
              {
                id: 'c1',
                text: "Je cherche le légendaire Singe d'Or !",
                npcReply: "Ha ! Ma carte au trésor est enfermée dans le coffre là-bas. J'ai fait tomber la clé dans une caisse sur le quai !",
                nextNodeId: 'n_root',
                condFlag: '', condItem: '', setFlag: '', giveItem: ''
              },
              {
                id: 'c2',
                text: "Comment devient-on un vrai pirate ?",
                npcReply: "Il faut réussir les trois épreuves : le duel d'insultes, la chasse au trésor et boire un grog sans fondre !",
                nextNodeId: 'n_root',
                condFlag: '', condItem: '', setFlag: '', giveItem: ''
              },
              {
                id: 'c3',
                text: "Tenez, je vous offre cette chope de Grog !",
                npcReply: "Mille sabords, merci ! Prends ce poulet en caoutchouc avec une poulie au milieu, ça porte bonheur.",
                nextNodeId: 'n_root',
                condFlag: '!capitaine_content', condItem: 'item_grog', setFlag: 'capitaine_content', giveItem: 'item_chicken', removeItem: 'item_grog'
              },
              {
                id: 'c4',
                text: "À plus tard, Capitaine.",
                npcReply: "Bon vent, jeune pirate !",
                nextNodeId: 'END',
                condFlag: '', condItem: '', setFlag: '', giveItem: ''
              }
            ]
          }
        ]
      },
      {
        id: 'dlg_hermit',
        name: "L'Ermite du Guet",
        speakerName: "L'Ermite du Guet",
        speakerColor: '#8ef5c8',
        startNodeId: 'n_hermit_root',
        nodes: [
          {
            id: 'n_hermit_root',
            npcText: "Hmph ! Encore un apprenti pirate sur ma falaise...",
            choices: [
              {
                id: 'hc1',
                text: "Que représente cette croix dans le sable ?",
                npcReply: "Un trésor enfoui, bien sûr ! Mais creuser sans carte au trésor porte malheur. Ma pelle est posée juste à côté.",
                nextNodeId: 'n_hermit_root',
                condFlag: '', condItem: '', setFlag: '', giveItem: ''
              },
              {
                id: 'hc2',
                text: "En garde ! Je vous défie au duel d'insultes !",
                npcReply: "Oh oui ? Eh bien : « Tu te bats comme un fermier ! »",
                nextNodeId: 'n_duel',
                condFlag: '!duel_gagne', condItem: '', setFlag: '', giveItem: ''
              },
              {
                id: 'hc3',
                text: "J'ai la carte au trésor du Capitaine !",
                npcReply: "Impressionnant ! Utilise la pelle sur la croix (X) pour déterrer le Singe d'Or !",
                nextNodeId: 'n_hermit_root',
                condFlag: '', condItem: 'item_map', setFlag: 'tresor_localise', giveItem: ''
              },
              {
                id: 'hc4',
                text: "Je vous laisse méditer.",
                npcReply: "Garde l'œil sur l'horizon...",
                nextNodeId: 'END',
                condFlag: '', condItem: '', setFlag: '', giveItem: ''
              }
            ]
          },
          {
            id: 'n_duel',
            npcText: "Voyons ta riposte à : « Tu te bats comme un fermier ! »",
            choices: [
              {
                id: 'hd1',
                text: "« Ça tombe bien, tu te bats comme une vache ! »",
                npcReply: "Argh ! Touche ! Tu as l'étoffe d'un véritable maître pirate !",
                nextNodeId: 'n_hermit_root',
                condFlag: '', condItem: '', setFlag: 'duel_gagne', giveItem: ''
              },
              {
                id: 'hd2',
                text: "« Euh... C'est celui qui dit qui y est ? »",
                npcReply: "Pitoyable ! Reviens quand tu auras révisé tes classiques !",
                nextNodeId: 'n_hermit_root',
                condFlag: '', condItem: '', setFlag: '', giveItem: ''
              }
            ]
          }
        ]
      }
    ],
    scenes: [
      {
        id: 'scene_dock',
        name: 'Le Quai de Mêlée',
        bgPreset: 'dock',
        bgDataUrl: '',
        musicTrack: 'dock_night',
        footstepSurface: 'wood',
        spawn: { x: 112, y: 128 },
        walkScale: { min: 0.75, max: 1.15 },
        walkbox: [
          { x: 18, y: 108 }, { x: 306, y: 108 }, { x: 312, y: 144 }, { x: 10, y: 144 }
        ],
        hotspots: [
          {
            id: 'hs_bar_door', name: 'Porte du Scumm Bar', type: 'exit',
            x: 19, y: 60, w: 28, h: 48, walkTo: { x: 34, y: 112 }, visible: true,
            interactions: [
              { id: 'r1', verb: 'open', itemId: '', condFlag: '', actions: [
                { type: 'sfx', value: 'door' },
                { type: 'change_scene', target: 'scene_tavern', x: 222, y: 124 }
              ]},
              { id: 'r2', verb: 'use', itemId: '', condFlag: '', actions: [
                { type: 'sfx', value: 'door' },
                { type: 'change_scene', target: 'scene_tavern', x: 222, y: 124 }
              ]},
              { id: 'r3', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "C'est l'entrée du célèbre Scumm Bar. On entend des chants de pirates à l'intérieur !" }
              ]}
            ]
          },
          {
            id: 'hs_poster', name: 'Affiche de LeChuck', type: 'object',
            x: 96, y: 64, w: 18, h: 22, walkTo: { x: 105, y: 110 }, visible: true,
            interactions: [
              { id: 'r4', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "« AVIS DE RECHERCHE : Le Pirate Fantôme LeChuck. » Mieux vaut ne pas le croiser." }
              ]},
              { id: 'r5', verb: 'pick', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Elle est clouée avec des clous de cercueil. Impossible à décoller." }
              ]}
            ]
          },
          {
            id: 'hs_crate', name: 'Caisse en bois', type: 'object',
            x: 133, y: 86, w: 24, h: 22, walkTo: { x: 145, y: 112 }, visible: true,
            interactions: [
              { id: 'r6', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Une caisse en bois un peu entrouverte sur le quai." }
              ]},
              { id: 'r7', verb: 'open', itemId: '', condFlag: '!caisse_ouverte', actions: [
                { type: 'sfx', value: 'pickup' },
                { type: 'set_flag', target: 'caisse_ouverte', value: true },
                { type: 'give_item', target: 'item_key' },
                { type: 'say_hero', text: "Tiens ! Il y avait une vieille clé rouillée cachée dedans !" }
              ]},
              { id: 'r8', verb: 'open', itemId: '', condFlag: 'caisse_ouverte', actions: [
                { type: 'say_hero', text: "Elle est vide maintenant, à part quelques copeaux humides." }
              ]}
            ]
          },
          {
            id: 'hs_lantern', name: 'Lanterne de quai', type: 'object',
            x: 168, y: 56, w: 14, h: 24, walkTo: { x: 174, y: 110 }, visible: true,
            interactions: [
              { id: 'r9', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Sa flamme vacille doucement dans la brise marine." }
              ]}
            ]
          },
          {
            id: 'hs_path_cliff', name: 'Sentier vers la Falaise', type: 'exit',
            x: 282, y: 70, w: 36, h: 52, walkTo: { x: 294, y: 116 }, visible: true,
            interactions: [
              { id: 'r10', verb: 'use', itemId: '', condFlag: '', actions: [
                { type: 'change_scene', target: 'scene_cliff', x: 32, y: 126 }
              ]},
              { id: 'r11', verb: 'open', itemId: '', condFlag: '', actions: [
                { type: 'change_scene', target: 'scene_cliff', x: 32, y: 126 }
              ]},
              { id: 'r12', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Ce sentier grimpe jusqu'à la Falaise du Guet." }
              ]}
            ]
          }
        ]
      },
      {
        id: 'scene_tavern',
        name: 'Le Scumm Bar',
        bgPreset: 'tavern',
        bgDataUrl: '',
        musicTrack: 'pirate_shanty',
        footstepSurface: 'wood',
        spawn: { x: 222, y: 124 },
        walkScale: { min: 0.8, max: 1.15 },
        walkbox: [
          { x: 24, y: 102 }, { x: 294, y: 102 }, { x: 306, y: 144 }, { x: 14, y: 144 }
        ],
        hotspots: [
          {
            id: 'hs_captain', name: 'Capitaine Barbe-Mousse', type: 'npc',
            npcPreset: 'captain', facing: -1, speechColor: '#ffcf6b', dialogueId: 'dlg_captain',
            x: 164, y: 74, w: 22, h: 38, walkTo: { x: 140, y: 114 }, visible: true,
            interactions: [
              { id: 'rc1', verb: 'talk', itemId: '', condFlag: '', actions: [
                { type: 'dialogue', target: 'dlg_captain' }
              ]},
              { id: 'rc2', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "C'est le Capitaine Barbe-Mousse. Il a l'air d'en savoir long sur les trésors de l'île." }
              ]},
              { id: 'rc3', verb: 'give', itemId: 'item_grog', condFlag: '!capitaine_content', actions: [
                { type: 'remove_item', target: 'item_grog' },
                { type: 'set_flag', target: 'capitaine_content', value: true },
                { type: 'sfx', value: 'pickup' },
                { type: 'give_item', target: 'item_chicken' },
                { type: 'say_npc', text: "Mille sabords, un vrai grog ! Tiens, prends ce poulet en caoutchouc avec une poulie !" }
              ]}
            ]
          },
          {
            id: 'hs_grog', name: 'Chope de Grog', type: 'object',
            x: 100, y: 52, w: 18, h: 18, walkTo: { x: 108, y: 106 }, visible: true,
            interactions: [
              { id: 'rg1', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Une chope de grog bien verte et fumante posée sur le comptoir." }
              ]},
              { id: 'rg2', verb: 'pick', itemId: '', condFlag: '', actions: [
                { type: 'sfx', value: 'pickup' },
                { type: 'give_item', target: 'item_grog' },
                { type: 'set_visible', target: 'hs_grog', value: false },
                { type: 'say_hero', text: "Hop ! En espérant qu'elle ne fasse pas fondre ma poche." }
              ]}
            ]
          },
          {
            id: 'hs_chest', name: 'Coffre verrouillé', type: 'object',
            x: 248, y: 100, w: 38, h: 26, walkTo: { x: 234, y: 124 }, visible: true,
            interactions: [
              { id: 'rch1', verb: 'look', itemId: '', condFlag: '!coffre_ouvert', actions: [
                { type: 'say_hero', text: "Un gros coffre de pirate verrouillé par un cadenas rouillé." }
              ]},
              { id: 'rch2', verb: 'look', itemId: '', condFlag: 'coffre_ouvert', actions: [
                { type: 'say_hero', text: "Le coffre est ouvert et désormais vide." }
              ]},
              { id: 'rch3', verb: 'open', itemId: '', condFlag: '!coffre_ouvert', actions: [
                { type: 'sfx', value: 'error' },
                { type: 'say_hero', text: "Fermé à clé ! Il faudrait trouver la clé du Capitaine." }
              ]},
              { id: 'rch4', verb: 'use', itemId: 'item_key', condFlag: '!coffre_ouvert', actions: [
                { type: 'sfx', value: 'unlock' },
                { type: 'remove_item', target: 'item_key' },
                { type: 'set_flag', target: 'coffre_ouvert', value: true },
                { type: 'give_item', target: 'item_map' },
                { type: 'say_hero', text: "CLIC ! Le coffre s'ouvre... Hourra ! J'ai trouvé la Carte au Trésor !" }
              ]}
            ]
          },
          {
            id: 'hs_tavern_exit', name: 'Porte vers le Quai', type: 'exit',
            x: 286, y: 42, w: 28, h: 58, walkTo: { x: 286, y: 112 }, visible: true,
            interactions: [
              { id: 're1', verb: 'open', itemId: '', condFlag: '', actions: [
                { type: 'sfx', value: 'door' },
                { type: 'change_scene', target: 'scene_dock', x: 36, y: 116 }
              ]},
              { id: 're2', verb: 'use', itemId: '', condFlag: '', actions: [
                { type: 'sfx', value: 'door' },
                { type: 'change_scene', target: 'scene_dock', x: 36, y: 116 }
              ]}
            ]
          }
        ]
      },
      {
        id: 'scene_cliff',
        name: 'La Falaise du Guet',
        bgPreset: 'cliff',
        bgDataUrl: '',
        musicTrack: 'cliff_wind',
        footstepSurface: 'stone',
        spawn: { x: 36, y: 126 },
        walkScale: { min: 0.7, max: 1.15 },
        walkbox: [
          { x: 16, y: 102 }, { x: 304, y: 102 }, { x: 310, y: 144 }, { x: 10, y: 144 }
        ],
        hotspots: [
          {
            id: 'hs_hermit', name: "L'Ermite du Guet", type: 'npc',
            npcPreset: 'hermit', facing: -1, speechColor: '#8ef5c8', dialogueId: 'dlg_hermit',
            x: 148, y: 80, w: 24, h: 38, walkTo: { x: 116, y: 120 }, visible: true,
            interactions: [
              { id: 'rh1', verb: 'talk', itemId: '', condFlag: '', actions: [
                { type: 'dialogue', target: 'dlg_hermit' }
              ]},
              { id: 'rh2', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Un mystérieux ermite qui scrute la mer auprès de son feu de camp." }
              ]}
            ]
          },
          {
            id: 'hs_shovel', name: 'Vieille pelle', type: 'object',
            iconSprite: 'shovel',
            x: 84, y: 104, w: 18, h: 18, walkTo: { x: 92, y: 122 }, visible: true,
            interactions: [
              { id: 'rs1', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Une bonne vieille pelle plantée près du feu." }
              ]},
              { id: 'rs2', verb: 'pick', itemId: '', condFlag: '', actions: [
                { type: 'sfx', value: 'pickup' },
                { type: 'give_item', target: 'item_shovel' },
                { type: 'set_visible', target: 'hs_shovel', value: false },
                { type: 'say_hero', text: "Je prends la pelle ! Un vrai pirate ne sort jamais sans sa pelle." }
              ]}
            ]
          },
          {
            id: 'hs_xspot', name: 'Croix dans le sable (X)', type: 'object',
            x: 218, y: 114, w: 42, h: 22, walkTo: { x: 204, y: 126 }, visible: true,
            interactions: [
              { id: 'rx1', verb: 'look', itemId: '', condFlag: '', actions: [
                { type: 'say_hero', text: "Un grand X tracé dans la terre. Si ce n'est pas un emplacement de trésor, je mange mon tricorne !" }
              ]},
              { id: 'rx2', verb: 'use', itemId: 'item_map', condFlag: '', actions: [
                { type: 'set_flag', target: 'tresor_localise', value: true },
                { type: 'say_hero', text: "La carte correspond au millimètre ! Le Singe d'Or est juste sous mes pieds. Il ne manque plus qu'une pelle." }
              ]},
              { id: 'rx3', verb: 'use', itemId: 'item_shovel', condFlag: 'coffre_ouvert', actions: [
                { type: 'set_flag', target: 'tresor_trouve', value: true },
                { type: 'sfx', value: 'fanfare' },
                { type: 'say_hero', text: "CLANG ! J'ai touché quelque chose... C'est le légendaire Singe d'Or !" },
                { type: 'victory', title: "Le Secret du Singe d'Or résolu !", text: "Bravo pirate ! Vous avez retrouvé le trésor légendaire de l'Île de Mêlée. Créez maintenant vos propres scènes, énigmes et dialogues dans HappyMonkey ou importez un scénario HappyScenar / HappyForge !" }
              ]},
              { id: 'rx4', verb: 'use', itemId: 'item_shovel', condFlag: '!coffre_ouvert', actions: [
                { type: 'say_hero', text: "Mieux vaut d'abord mettre la main sur la carte au trésor du Capitaine avant de creuser partout !" }
              ]}
            ]
          },
          {
            id: 'hs_cliff_back', name: 'Sentier vers le Quai', type: 'exit',
            x: 2, y: 94, w: 24, h: 38, walkTo: { x: 24, y: 122 }, visible: true,
            interactions: [
              { id: 'rb1', verb: 'use', itemId: '', condFlag: '', actions: [
                { type: 'change_scene', target: 'scene_dock', x: 282, y: 120 }
              ]},
              { id: 'rb2', verb: 'open', itemId: '', condFlag: '', actions: [
                { type: 'change_scene', target: 'scene_dock', x: 282, y: 120 }
              ]}
            ]
          }
        ]
      }
    ],
    cutscenes: [
      {
        id: 'cut_intro_quai',
        name: "Arrivée sur le Quai de Mêlée",
        sceneId: 'scene_dock',
        triggerOnSceneEnter: false,
        once: true,
        condFlag: '',
        letterbox: true,
        skippable: true,
        steps: [
          { id: 'st_i1', type: 'fade', color: 'black', dir: 'in', durationMs: 700 },
          { id: 'st_i2', type: 'sfx', value: 'fanfare' },
          { id: 'st_i3', type: 'move', target: '__hero__', x: 158, y: 126, speed: 1.65 },
          { id: 'st_i4', type: 'anim', target: '__hero__', cycleId: 'look', durationMs: 650 },
          { id: 'st_i5', type: 'say', target: '__hero__', text: "Enfin sur l'Île de Mêlée ! Le Scumm Bar est juste là... et ce mystérieux Singe d'Or ne va pas se trouver tout seul.", color: '' },
          { id: 'st_i6', type: 'face', target: '__hero__', dir: 'right' }
        ]
      }
    ]
  };
}
