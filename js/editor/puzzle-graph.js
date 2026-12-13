/**
 * HappyMonkey — Onglet Graphe d'énigmes (Puzzle Dependency Chart à la Ron Gilbert) & Détection de softlocks.
 * Fichier : js/editor/puzzle-graph.js
 */

const puzzleGraphState = {
  zoom: 1,
  panX: 28,
  panY: 28,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  dragOriginX: 0,
  dragOriginY: 0,
  selectedNodeId: null,
  filters: {
    scene: true,
    item: true,
    flag: true,
    interaction: true,
    onlyIssues: false
  },
  lastAnalysis: null
};

function getVerbLabelForGraph(verbId) {
  const v = (project.verbs || []).find(x => x.id === verbId);
  return v ? v.label : (verbId || 'Agir');
}

function getItemNameForGraph(itemId) {
  const it = (project.items || []).find(x => x.id === itemId);
  return it ? it.name : itemId;
}

function getSceneNameForGraph(sceneId) {
  const sc = (project.scenes || []).find(x => x.id === sceneId);
  return sc ? sc.name : sceneId;
}

function getReachableDialogueNodes(dlg) {
  const reachable = new Set();
  if (!dlg || !Array.isArray(dlg.nodes) || !dlg.nodes.length) return reachable;
  const startId = dlg.startNodeId || dlg.nodes[0].id;
  const queue = [startId];
  reachable.add(startId);
  while (queue.length) {
    const nid = queue.shift();
    const node = dlg.nodes.find(n => n.id === nid);
    if (!node) continue;
    (node.choices || []).forEach(ch => {
      if (ch.nextNodeId && ch.nextNodeId !== 'END' && !reachable.has(ch.nextNodeId)) {
        reachable.add(ch.nextNodeId);
        queue.push(ch.nextNodeId);
      }
    });
  }
  return reachable;
}

/**
 * Extracts all nodes (Scenes, Items, Flags, Interactions/Combos/Dialogues, Victory),
 * directed edges (conditions -> interaction -> effects), and runs forward reachability
 * plus softlock detection (unreachable scenes, unset flags, unobtainable items,
 * premature item consumption, deadlocked/unreachable interactions).
 */
function analyzePuzzleDependencyGraph(proj) {
  const p = proj || project;
  const nodes = new Map();
  const edges = [];
  const issues = [];

  const startSceneId = (p.meta && p.meta.startSceneId && (p.scenes || []).some(s => s.id === p.meta.startSceneId))
    ? p.meta.startSceneId
    : (p.scenes?.[0]?.id || null);

  const addNode = (node) => {
    if (!nodes.has(node.id)) {
      nodes.set(node.id, Object.assign({ issues: [], reachable: false, layer: 0 }, node));
    }
    return nodes.get(node.id);
  };

  const addEdge = (from, to, kind, label) => {
    const key = `${from}->${to}|${kind}|${label || ''}`;
    if (!edges.some(e => e.key === key)) {
      edges.push({ key, from, to, kind, label: label || '', isIssue: false });
    }
  };

  // 1. Register Scenes
  const hotspotSceneMap = new Map();
  const hotspotMap = new Map();
  (p.scenes || []).forEach(sc => {
    addNode({
      id: `scene:${sc.id}`,
      type: 'scene',
      refId: sc.id,
      title: sc.name || sc.id,
      subtitle: sc.id === startSceneId ? '★ Scène de départ' : `${(sc.hotspots || []).length} éléments`,
      isStart: sc.id === startSceneId
    });
    (sc.hotspots || []).forEach(hs => {
      hotspotSceneMap.set(hs.id, sc.id);
      hotspotMap.set(hs.id, hs);
    });
  });

  // 2. Register Inventory Items
  (p.items || []).forEach(it => {
    addNode({
      id: `item:${it.id}`,
      type: 'item',
      refId: it.id,
      title: it.name || it.id,
      subtitle: it.startOwned ? '🎒 Possédé au départ' : 'Objet à obtenir',
      isStart: Boolean(it.startOwned)
    });
  });

  // 3. Register Declared Flags
  const initialTrueFlags = new Set();
  Object.entries(p.flags || {}).forEach(([k, val]) => {
    if (val === true) initialTrueFlags.add(k);
    addNode({
      id: `flag:${k}`,
      type: 'flag',
      refId: k,
      title: k,
      subtitle: val ? 'Départ : VRAI' : 'Départ : FAUX',
      isStart: Boolean(val)
    });
  });

  const ensureFlagNode = (flagKey) => {
    const clean = String(flagKey || '').replace(/^!/, '').trim();
    if (!clean) return null;
    if (!nodes.has(`flag:${clean}`)) {
      addNode({
        id: `flag:${clean}`,
        type: 'flag',
        refId: clean,
        title: clean,
        subtitle: 'Flag non déclaré',
        isStart: false,
        undeclared: true
      });
    }
    return `flag:${clean}`;
  };

  // Collect structured puzzle operations for both graph edges and reachability simulation
  const ops = []; // { id, kind, sceneId, hotspotId, dialogueId, comboIdx, title, subtitle, reqItems[], reqFlagsTrue[], reqFlagsFalse[], giveItems[], removeItems[], setFlagsTrue[], setFlagsFalse[], showHotspots[], hideHotspots[], changeScenes[], opensDialogues[], victory }

  // 4. Hotspot Interactions
  (p.scenes || []).forEach(sc => {
    (sc.hotspots || []).forEach(hs => {
      (hs.interactions || []).forEach((rule, rIdx) => {
        const actions = Array.isArray(rule.actions) ? rule.actions : [];
        const giveItems = [];
        const removeItems = [];
        const setFlagsTrue = [];
        const setFlagsFalse = [];
        const showHotspots = [];
        const hideHotspots = [];
        const changeScenes = [];
        const opensDialogues = [];
        let victory = false;

        const collectChoreoEffects = (cutId) => {
          const cut = (p.cutscenes || []).find(c => c.id === cutId);
          if (!cut || !Array.isArray(cut.steps)) return;
          cut.steps.forEach(st => {
            if (!st || !st.type) return;
            if (st.type === 'give_item' && st.target) giveItems.push(st.target);
            else if (st.type === 'set_flag' && st.target) {
              if (st.value === false) setFlagsFalse.push(st.target);
              else setFlagsTrue.push(st.target);
            } else if (st.type === 'set_visible' && st.target) {
              if (st.value === false) hideHotspots.push(st.target);
              else showHotspots.push(st.target);
            } else if (st.type === 'change_scene' && st.target) changeScenes.push(st.target);
          });
        };

        actions.forEach(act => {
          if (!act || !act.type) return;
          if (act.type === 'give_item' && act.target) giveItems.push(act.target);
          else if (act.type === 'remove_item' && act.target) removeItems.push(act.target);
          else if (act.type === 'set_flag' && act.target) {
            if (act.value === false) setFlagsFalse.push(act.target);
            else setFlagsTrue.push(act.target);
          } else if (act.type === 'set_visible' && act.target) {
            if (act.value === false) hideHotspots.push(act.target);
            else showHotspots.push(act.target);
          } else if (act.type === 'change_scene' && act.target) changeScenes.push(act.target);
          else if (act.type === 'dialogue' && act.target) opensDialogues.push(act.target);
          else if (act.type === 'play_choreo' && act.target) collectChoreoEffects(act.target);
          else if (act.type === 'victory') victory = true;
        });

        const hasLogic = Boolean(
          rule.itemId || rule.condFlag ||
          giveItems.length || removeItems.length ||
          setFlagsTrue.length || setFlagsFalse.length ||
          showHotspots.length || changeScenes.length ||
          opensDialogues.length || victory
        );
        if (!hasLogic) return;

        const reqItems = rule.itemId ? [rule.itemId] : [];
        const reqFlagsTrue = [];
        const reqFlagsFalse = [];
        if (rule.condFlag) {
          if (rule.condFlag.startsWith('!')) reqFlagsFalse.push(rule.condFlag.slice(1));
          else reqFlagsTrue.push(rule.condFlag);
        }

        const verbLbl = getVerbLabelForGraph(rule.verb);
        const title = rule.itemId
          ? `${verbLbl} ${getItemNameForGraph(rule.itemId)} → ${hs.name}`
          : `${verbLbl} ${hs.name}`;

        const opId = `op:hs:${sc.id}:${hs.id}:${rIdx}`;
        ops.push({
          id: opId,
          kind: 'hotspot_rule',
          sceneId: sc.id,
          hotspotId: hs.id,
          initiallyVisible: hs.visible !== false,
          title,
          subtitle: `Scène : ${sc.name}`,
          reqItems, reqFlagsTrue, reqFlagsFalse,
          giveItems, removeItems, setFlagsTrue, setFlagsFalse,
          showHotspots, hideHotspots, changeScenes, opensDialogues, victory
        });
      });
    });
  });

  // 4b. Scene-entry Choreographed Cutscenes with stateful effects
  (p.cutscenes || []).forEach(cut => {
    if (!cut || !cut.triggerOnSceneEnter || !cut.sceneId) return;
    const giveItems = [];
    const setFlagsTrue = [];
    const setFlagsFalse = [];
    const showHotspots = [];
    const hideHotspots = [];
    const changeScenes = [];
    (cut.steps || []).forEach(st => {
      if (!st || !st.type) return;
      if (st.type === 'give_item' && st.target) giveItems.push(st.target);
      else if (st.type === 'set_flag' && st.target) {
        if (st.value === false) setFlagsFalse.push(st.target);
        else setFlagsTrue.push(st.target);
      } else if (st.type === 'set_visible' && st.target) {
        if (st.value === false) hideHotspots.push(st.target);
        else showHotspots.push(st.target);
      } else if (st.type === 'change_scene' && st.target) changeScenes.push(st.target);
    });
    if (!giveItems.length && !setFlagsTrue.length && !setFlagsFalse.length && !showHotspots.length && !changeScenes.length) return;
    const reqFlagsTrue = [];
    const reqFlagsFalse = [];
    if (cut.condFlag) {
      if (cut.condFlag.startsWith('!')) reqFlagsFalse.push(cut.condFlag.slice(1));
      else reqFlagsTrue.push(cut.condFlag);
    }
    ops.push({
      id: `op:cut:${cut.id}`,
      kind: 'hotspot_rule',
      sceneId: cut.sceneId,
      hotspotId: null,
      initiallyVisible: true,
      title: `🎭 Cinématique : ${cut.name}`,
      subtitle: `Entrée scène : ${getSceneNameForGraph(cut.sceneId)}`,
      reqItems: [], reqFlagsTrue, reqFlagsFalse,
      giveItems, removeItems: [], setFlagsTrue, setFlagsFalse,
      showHotspots, hideHotspots, changeScenes, opensDialogues: [], victory: false
    });
  });

  // 5. Dialogue Choices with Puzzle Logic (conditions or effects)
  const dialogueHostScenes = new Map(); // dlgId -> Set<sceneId>
  ops.forEach(op => {
    op.opensDialogues.forEach(did => {
      if (!dialogueHostScenes.has(did)) dialogueHostScenes.set(did, new Set());
      dialogueHostScenes.get(did).add(op.sceneId);
    });
  });
  (p.scenes || []).forEach(sc => {
    (sc.hotspots || []).forEach(hs => {
      if (hs.dialogueId) {
        if (!dialogueHostScenes.has(hs.dialogueId)) dialogueHostScenes.set(hs.dialogueId, new Set());
        dialogueHostScenes.get(hs.dialogueId).add(sc.id);
      }
    });
  });

  (p.dialogues || []).forEach(dlg => {
    const reachNodes = getReachableDialogueNodes(dlg);
    const hostScenes = Array.from(dialogueHostScenes.get(dlg.id) || []);
    (dlg.nodes || []).forEach((node, nIdx) => {
      const nodeReachableInTree = reachNodes.has(node.id);
      (node.choices || []).forEach((ch, cIdx) => {
        const hasLogic = Boolean(ch.condFlag || ch.condItem || ch.setFlag || ch.giveItem || ch.removeItem);
        if (!hasLogic) return;
        const reqItems = ch.condItem ? [ch.condItem] : [];
        const reqFlagsTrue = [];
        const reqFlagsFalse = [];
        if (ch.condFlag) {
          if (ch.condFlag.startsWith('!')) reqFlagsFalse.push(ch.condFlag.slice(1));
          else reqFlagsTrue.push(ch.condFlag);
        }
        const opId = `op:dlg:${dlg.id}:${node.id}:${cIdx}`;
        ops.push({
          id: opId,
          kind: 'dialogue_choice',
          dialogueId: dlg.id,
          dialogueNodeReachable: nodeReachableInTree,
          sceneId: hostScenes[0] || null,
          hostSceneIds: hostScenes,
          title: `💬 ${dlg.speakerName || dlg.name} : « ${(ch.text || '').slice(0, 32)}${(ch.text || '').length > 32 ? '…' : ''} »`,
          subtitle: `Dialogue · Nœud #${nIdx + 1}`,
          reqItems, reqFlagsTrue, reqFlagsFalse,
          giveItems: ch.giveItem ? [ch.giveItem] : [],
          removeItems: ch.removeItem ? [ch.removeItem] : [],
          setFlagsTrue: ch.setFlag ? [ch.setFlag] : [],
          setFlagsFalse: [],
          showHotspots: [], hideHotspots: [], changeScenes: [], opensDialogues: [], victory: false
        });
      });
    });
  });

  // 6. Inventory Combinations
  (p.combinations || []).forEach((cb, idx) => {
    if (!cb.itemA || !cb.itemB) return;
    const opId = `op:combo:${cb.id || idx}`;
    ops.push({
      id: opId,
      kind: 'combination',
      comboIdx: idx,
      sceneId: null,
      title: `⚗️ ${getItemNameForGraph(cb.itemA)} + ${getItemNameForGraph(cb.itemB)}`,
      subtitle: cb.consume ? 'Combinaison (consomme A & B)' : 'Combinaison d\'inventaire',
      reqItems: [cb.itemA, cb.itemB],
      reqFlagsTrue: [], reqFlagsFalse: [],
      giveItems: cb.resultItem ? [cb.resultItem] : [],
      removeItems: cb.consume ? [cb.itemA, cb.itemB] : [],
      setFlagsTrue: cb.flag ? [cb.flag] : [],
      setFlagsFalse: [],
      showHotspots: [], hideHotspots: [], changeScenes: [], opensDialogues: [], victory: false
    });
  });

  // Build Interaction / Victory nodes and all Condition -> Interaction -> Effect edges
  ops.forEach(op => {
    // Skip pure dialogue-opening rules if we want cleaner graph? No — keep them if they open a dialogue with logic OR connect scenes/flags/items!
    const isPureDlgOpener = op.kind === 'hotspot_rule' &&
      op.opensDialogues.length > 0 &&
      !op.reqItems.length && !op.reqFlagsTrue.length && !op.reqFlagsFalse.length &&
      !op.giveItems.length && !op.removeItems.length && !op.setFlagsTrue.length &&
      !op.changeScenes.length && !op.victory;

    if (isPureDlgOpener) {
      // We still keep op in simulation for reachability, but only show its dialogue choices as cleaner puzzle nodes!
      op.hiddenInGraph = true;
      return;
    }

    addNode({
      id: op.id,
      type: 'interaction',
      subType: op.kind,
      sceneId: op.sceneId,
      hotspotId: op.hotspotId || null,
      dialogueId: op.dialogueId || null,
      comboIdx: op.comboIdx ?? null,
      title: op.title,
      subtitle: op.subtitle
    });

    if (op.sceneId && nodes.has(`scene:${op.sceneId}`)) {
      addEdge(`scene:${op.sceneId}`, op.id, 'in_scene', 'dans');
    }
    op.reqItems.forEach(iid => {
      if (nodes.has(`item:${iid}`)) addEdge(`item:${iid}`, op.id, 'req_item', 'requiert');
    });
    op.reqFlagsTrue.forEach(fk => {
      const fid = ensureFlagNode(fk);
      if (fid) addEdge(fid, op.id, 'req_flag', 'si VRAI');
    });
    op.reqFlagsFalse.forEach(fk => {
      const fid = ensureFlagNode(fk);
      if (fid) addEdge(fid, op.id, 'req_flag_neg', 'si FAUX');
    });
    op.giveItems.forEach(iid => {
      if (nodes.has(`item:${iid}`)) addEdge(op.id, `item:${iid}`, 'give_item', 'donne');
    });
    op.removeItems.forEach(iid => {
      if (nodes.has(`item:${iid}`)) addEdge(op.id, `item:${iid}`, 'consume_item', 'consomme');
    });
    op.setFlagsTrue.forEach(fk => {
      const fid = ensureFlagNode(fk);
      if (fid) addEdge(op.id, fid, 'set_flag', 'active');
    });
    op.changeScenes.forEach(sid => {
      if (nodes.has(`scene:${sid}`)) addEdge(op.id, `scene:${sid}`, 'unlock_scene', 'mène vers');
    });
    if (op.victory) {
      const vid = 'victory:end';
      addNode({
        id: vid,
        type: 'victory',
        title: '🏆 Victoire / Fin du jeu',
        subtitle: p.meta?.title || 'Objectif final'
      });
      addEdge(op.id, vid, 'victory', 'gagne');
    }
  });

  // =========================================================================
  // MONOTONIC FORWARD REACHABILITY SIMULATION (Fixed-Point)
  // =========================================================================
  const reachScenes = new Set();
  if (startSceneId) reachScenes.add(startSceneId);

  const reachItems = new Set();
  (p.items || []).forEach(it => { if (it.startOwned) reachItems.add(it.id); });

  const reachFlagsTrue = new Set(initialTrueFlags);
  const reachFlagsFalse = new Set();
  Object.entries(p.flags || {}).forEach(([k, v]) => { if (!v) reachFlagsFalse.add(k); });
  nodes.forEach(n => {
    if (n.type === 'flag' && !initialTrueFlags.has(n.refId)) reachFlagsFalse.add(n.refId);
  });

  const visibleHotspots = new Set();
  hotspotMap.forEach((hs, hid) => { if (hs.visible !== false) visibleHotspots.add(hid); });

  const reachableDialogues = new Set();
  const reachableOps = new Set();

  // Monotonic first-unlock wave per node (strictly acyclic left-to-right puzzle progression)
  const unlockWave = new Map();
  if (startSceneId) unlockWave.set(`scene:${startSceneId}`, 0);
  (p.items || []).forEach(it => { if (it.startOwned) unlockWave.set(`item:${it.id}`, 0); });
  initialTrueFlags.forEach(fk => unlockWave.set(`flag:${fk}`, 0));

  const recordWave = (nid, w) => {
    if (!unlockWave.has(nid)) unlockWave.set(nid, w);
  };

  let changed = true;
  let iter = 0;
  while (changed && iter < 80) {
    changed = false;
    iter++;

    const readyThisWave = [];
    ops.forEach(op => {
      if (reachableOps.has(op.id)) return;

      // Check scene/hotspot/dialogue access
      if (op.kind === 'hotspot_rule') {
        if (!reachScenes.has(op.sceneId)) return;
        if (!visibleHotspots.has(op.hotspotId)) return;
      } else if (op.kind === 'dialogue_choice') {
        if (!op.dialogueNodeReachable) return;
        const canTalk = reachableDialogues.has(op.dialogueId) ||
          (op.hostSceneIds || []).some(sid => reachScenes.has(sid) &&
            (p.scenes.find(s => s.id === sid)?.hotspots || []).some(h => h.dialogueId === op.dialogueId && visibleHotspots.has(h.id)));
        if (!canTalk) return;
      }

      // Check item & flag conditions
      const itemsOk = op.reqItems.every(iid => reachItems.has(iid));
      const flagsTrueOk = op.reqFlagsTrue.every(fk => reachFlagsTrue.has(fk));
      const flagsFalseOk = op.reqFlagsFalse.every(fk => reachFlagsFalse.has(fk));
      if (!itemsOk || !flagsTrueOk || !flagsFalseOk) return;

      // Compute op wave from max prerequisite wave
      let maxPrereqWave = 0;
      if (op.sceneId && unlockWave.has(`scene:${op.sceneId}`)) {
        maxPrereqWave = Math.max(maxPrereqWave, unlockWave.get(`scene:${op.sceneId}`));
      }
      if (op.kind === 'dialogue_choice' && (op.hostSceneIds || []).length) {
        const hostWaves = op.hostSceneIds.filter(sid => unlockWave.has(`scene:${sid}`)).map(sid => unlockWave.get(`scene:${sid}`));
        if (hostWaves.length) maxPrereqWave = Math.max(maxPrereqWave, Math.min(...hostWaves));
      }
      op.reqItems.forEach(iid => {
        if (unlockWave.has(`item:${iid}`)) maxPrereqWave = Math.max(maxPrereqWave, unlockWave.get(`item:${iid}`));
      });
      op.reqFlagsTrue.forEach(fk => {
        if (unlockWave.has(`flag:${fk}`)) maxPrereqWave = Math.max(maxPrereqWave, unlockWave.get(`flag:${fk}`));
      });

      readyThisWave.push({ op, opWave: maxPrereqWave + 1 });
    });

    readyThisWave.forEach(({ op, opWave }) => {
      reachableOps.add(op.id);
      recordWave(op.id, opWave);
      changed = true;

      const outWave = opWave + 1;
      op.giveItems.forEach(iid => {
        if (!reachItems.has(iid)) { reachItems.add(iid); recordWave(`item:${iid}`, outWave); changed = true; }
      });
      op.setFlagsTrue.forEach(fk => {
        if (!reachFlagsTrue.has(fk)) { reachFlagsTrue.add(fk); recordWave(`flag:${fk}`, outWave); changed = true; }
      });
      op.setFlagsFalse.forEach(fk => {
        if (!reachFlagsFalse.has(fk)) { reachFlagsFalse.add(fk); changed = true; }
      });
      op.showHotspots.forEach(hid => {
        if (!visibleHotspots.has(hid)) { visibleHotspots.add(hid); changed = true; }
      });
      op.changeScenes.forEach(sid => {
        if (!reachScenes.has(sid)) { reachScenes.add(sid); recordWave(`scene:${sid}`, outWave); changed = true; }
      });
      op.opensDialogues.forEach(did => {
        if (!reachableDialogues.has(did)) { reachableDialogues.add(did); changed = true; }
      });
    });
  }

  // Mark reachability on graph nodes
  nodes.forEach(n => {
    if (n.type === 'scene') n.reachable = reachScenes.has(n.refId);
    else if (n.type === 'item') n.reachable = reachItems.has(n.refId);
    else if (n.type === 'flag') n.reachable = reachFlagsTrue.has(n.refId) || initialTrueFlags.has(n.refId);
    else if (n.type === 'interaction') n.reachable = reachableOps.has(n.id);
    else if (n.type === 'victory') n.reachable = ops.some(o => o.victory && reachableOps.has(o.id));
  });

  // =========================================================================
  // SOFTLOCK & IMPASSE DETECTION
  // =========================================================================
  const registerIssue = (issue) => {
    issues.push(issue);
    (issue.nodeIds || []).forEach(nid => {
      const node = nodes.get(nid);
      if (node) node.issues.push(issue);
    });
  };

  // SOFTLOCK 1: Unreachable Scenes (Scène inaccessible)
  (p.scenes || []).forEach(sc => {
    if (!reachScenes.has(sc.id)) {
      registerIssue({
        id: `issue:scene:${sc.id}`,
        code: 'unreachable_scene',
        severity: 'error',
        title: `Scène inaccessible : « ${sc.name} »`,
        detail: `Aucun chemin atteignable (action « Changer de scène ») ne mène à « ${sc.name} » depuis la scène de départ « ${getSceneNameForGraph(startSceneId)} ».`,
        nodeIds: [`scene:${sc.id}`],
        jump: { tab: 'scenes', sceneId: sc.id }
      });
    }
  });

  // SOFTLOCK 2: Required Flag Never Activated (Flag requis jamais activé)
  const requiredTrueFlags = new Map(); // flagKey -> [op]
  const flagSetters = new Map(); // flagKey -> [op]
  ops.forEach(op => {
    op.reqFlagsTrue.forEach(fk => {
      if (!requiredTrueFlags.has(fk)) requiredTrueFlags.set(fk, []);
      requiredTrueFlags.get(fk).push(op);
    });
    op.setFlagsTrue.forEach(fk => {
      if (!flagSetters.has(fk)) flagSetters.set(fk, []);
      flagSetters.get(fk).push(op);
    });
  });

  requiredTrueFlags.forEach((consumers, fk) => {
    const setters = flagSetters.get(fk) || [];
    const reachableSetters = setters.filter(s => reachableOps.has(s.id));
    if (!initialTrueFlags.has(fk) && setters.length === 0) {
      const affectedNodes = [`flag:${fk}`, ...consumers.filter(c => !c.hiddenInGraph).map(c => c.id)];
      registerIssue({
        id: `issue:flag_never_set:${fk}`,
        code: 'unset_flag',
        severity: 'error',
        title: `Flag requis jamais activé : « ${fk} »`,
        detail: `Utilisé comme condition par ${consumers.length} interaction(s) (${consumers.map(c => c.title).slice(0, 2).join(', ')}), mais aucune règle, dialogue ni combinaison n'active « ${fk} ».`,
        nodeIds: affectedNodes,
        jump: consumers[0]?.sceneId ? { tab: 'scenes', sceneId: consumers[0].sceneId, hotspotId: consumers[0].hotspotId } : { tab: 'settings' }
      });
      edges.forEach(e => { if (e.from === `flag:${fk}` && e.kind === 'req_flag') e.isIssue = true; });
    } else if (!initialTrueFlags.has(fk) && reachableSetters.length === 0) {
      const affectedNodes = [`flag:${fk}`, ...consumers.filter(c => !c.hiddenInGraph).map(c => c.id)];
      registerIssue({
        id: `issue:flag_deadlock:${fk}`,
        code: 'deadlocked_flag',
        severity: 'error',
        title: `Flag bloqué (boucle / prérequis impossible) : « ${fk} »`,
        detail: `Le flag « ${fk} » possède ${setters.length} activateur(s), mais aucun n'est atteignable depuis le départ (dépendance circulaire ou scène verrouillée).`,
        nodeIds: affectedNodes,
        jump: setters[0]?.sceneId ? { tab: 'scenes', sceneId: setters[0].sceneId, hotspotId: setters[0].hotspotId } : { tab: 'settings' }
      });
      edges.forEach(e => { if (e.from === `flag:${fk}` && e.kind === 'req_flag') e.isIssue = true; });
    }
  });

  // SOFTLOCK 3: Required Item Unobtainable (Objet requis introuvable)
  const itemConsumers = new Map(); // itemId -> [op] (ops that require this item)
  const itemDestroyers = new Map(); // itemId -> [op] (ops that remove/consume this item)
  const itemProducers = new Map(); // itemId -> [op]
  ops.forEach(op => {
    op.reqItems.forEach(iid => {
      if (!itemConsumers.has(iid)) itemConsumers.set(iid, []);
      itemConsumers.get(iid).push(op);
    });
    op.removeItems.forEach(iid => {
      if (!itemDestroyers.has(iid)) itemDestroyers.set(iid, []);
      itemDestroyers.get(iid).push(op);
    });
    op.giveItems.forEach(iid => {
      if (!itemProducers.has(iid)) itemProducers.set(iid, []);
      itemProducers.get(iid).push(op);
    });
  });

  itemConsumers.forEach((consumers, iid) => {
    const it = (p.items || []).find(x => x.id === iid);
    const producers = itemProducers.get(iid) || [];
    if (!it?.startOwned && !reachItems.has(iid)) {
      const reason = producers.length === 0
        ? `Aucun hotspot, dialogue ni combinaison ne donne « ${getItemNameForGraph(iid)} ».`
        : `Les actions donnant « ${getItemNameForGraph(iid)} » sont inatteignables depuis le départ.`;
      registerIssue({
        id: `issue:item_unobtainable:${iid}`,
        code: 'unobtainable_item',
        severity: 'error',
        title: `Objet requis introuvable : « ${getItemNameForGraph(iid)} »`,
        detail: `${reason} Requis par : ${consumers.map(c => c.title).slice(0, 2).join(', ')}.`,
        nodeIds: [`item:${iid}`, ...consumers.filter(c => !c.hiddenInGraph).map(c => c.id)],
        jump: { tab: 'items' }
      });
      edges.forEach(e => { if (e.from === `item:${iid}` && e.kind === 'req_item') e.isIssue = true; });
    }
  });

  // SOFTLOCK 4: Premature Item Consumption (Objet consommé trop tôt)
  // If an item is consumed by opA, and ALSO required by another opB (distinct from opA)
  // and opA is NOT strictly guarded by a flag produced after opB, the player can softlock by consuming the item early!
  itemDestroyers.forEach((destroyers, iid) => {
    const consumers = itemConsumers.get(iid) || [];
    const otherConsumers = consumers.filter(c => !destroyers.some(d => d.id === c.id));
    if (!otherConsumers.length) return;

    destroyers.forEach(dest => {
      // Check if every otherConsumer sets a flag that dest requires (safe ordering)
      const unprotected = otherConsumers.filter(other => {
        const otherFlags = new Set(other.setFlagsTrue || []);
        const destWaitsForOther = (dest.reqFlagsTrue || []).some(fk => otherFlags.has(fk));
        // Also safe if both are mutually exclusive on the exact same flag? Still risky unless ordered
        return !destWaitsForOther;
      });
      if (unprotected.length > 0) {
        const affectedNodes = [
          `item:${iid}`,
          ...(dest.hiddenInGraph ? [] : [dest.id]),
          ...unprotected.filter(u => !u.hiddenInGraph).map(u => u.id)
        ];
        registerIssue({
          id: `issue:premature_consume:${iid}:${dest.id}`,
          code: 'premature_consumption',
          severity: 'warning',
          title: `Softlock potentiel : « ${getItemNameForGraph(iid)} » consommé trop tôt`,
          detail: `« ${dest.title} » détruit/consomme « ${getItemNameForGraph(iid)} », mais cet objet est aussi requis ailleurs (${unprotected.map(u => u.title).slice(0, 2).join(', ')}) sans condition d'ordre préalable.`,
          nodeIds: affectedNodes,
          jump: dest.sceneId ? { tab: 'scenes', sceneId: dest.sceneId, hotspotId: dest.hotspotId } : (dest.dialogueId ? { tab: 'dialogues', dialogueId: dest.dialogueId } : { tab: 'items' })
        });
        edges.forEach(e => {
          if (e.from === dest.id && e.to === `item:${iid}` && e.kind === 'consume_item') e.isIssue = true;
        });
      }
    });
  });

  // SOFTLOCK 5: Unreachable Victory or Unreachable Puzzle Interaction
  const victoryNode = nodes.get('victory:end');
  if (victoryNode && !victoryNode.reachable) {
    registerIssue({
      id: 'issue:victory_unreachable',
      code: 'unreachable_victory',
      severity: 'error',
      title: 'Fin du jeu (Victoire) inatteignable',
      detail: 'Aucune chaîne d\'actions valide depuis la scène de départ ne permet de déclencher l\'action Victoire.',
      nodeIds: ['victory:end'],
      jump: { tab: 'scenes', sceneId: startSceneId }
    });
  }

  // =========================================================================
  // ACYCLIC WAVE LAYER ASSIGNMENT (Ron Gilbert Left-to-Right Flow)
  // =========================================================================
  // Every reachable node uses its monotonic first-unlock wave (immune to scene
  // navigation cycles!). Unreachable nodes sit at wave 0 (resources) or just
  // right of their prerequisites (blocked interactions).
  let maxLayer = 0;
  nodes.forEach((n, id) => {
    if (n.type === 'victory') return;
    if (unlockWave.has(id)) {
      n.layer = unlockWave.get(id);
    } else if (n.type === 'interaction') {
      let best = 0;
      edges.forEach(e => {
        if (e.to === id && unlockWave.has(e.from)) {
          best = Math.max(best, unlockWave.get(e.from));
        }
      });
      n.layer = best + 1;
    } else {
      n.layer = 0;
    }
    if (n.layer > maxLayer) maxLayer = n.layer;
  });
  if (victoryNode) {
    victoryNode.layer = maxLayer + 1;
  }

  const stats = {
    scenes: (p.scenes || []).length,
    items: (p.items || []).length,
    flags: Array.from(nodes.values()).filter(n => n.type === 'flag').length,
    interactions: Array.from(nodes.values()).filter(n => n.type === 'interaction').length,
    edges: edges.length,
    issues: issues.length,
    criticalIssues: issues.filter(i => i.severity === 'error').length,
    warningIssues: issues.filter(i => i.severity === 'warning').length
  };

  return { nodes, edges, issues, stats, startSceneId };
}

function updatePuzzleTabBadge(analysis) {
  const badge = document.getElementById('tab-puzzles-badge');
  if (!badge) return;
  const a = analysis || analyzePuzzleDependencyGraph(project);
  if (a.stats.issues === 0) {
    badge.textContent = '✓';
    badge.className = 'ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#065f46] text-[#ecfdf5] border border-[#10b981]';
  } else {
    badge.textContent = `${a.stats.issues} ⚠`;
    badge.className = 'ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#991b1b] text-[#fef2f2] border border-[#ef4444]';
  }
}

function renderPuzzleGraphTab() {
  const analysis = analyzePuzzleDependencyGraph(project);
  puzzleGraphState.lastAnalysis = analysis;
  updatePuzzleTabBadge(analysis);

  renderPuzzleGraphToolbarStats(analysis);
  renderPuzzleGraphSvg(analysis);
  renderPuzzleGraphSidebar(analysis);
}

function renderPuzzleGraphToolbarStats(analysis) {
  const el = document.getElementById('pdc-stats-strip');
  if (!el) return;
  const s = analysis.stats;
  const healthBadge = s.issues === 0
    ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#064e3b] text-[#ecfdf5] border border-[#10b981]">✅ Aucun softlock détecté</span>`
    : `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#7f1d1d] text-[#fef2f2] border border-[#ef4444]">⚠️ ${s.issues} impasse${s.issues > 1 ? 's' : ''} potentielle${s.issues > 1 ? 's' : ''}</span>`;
  el.innerHTML = `
    ${healthBadge}
    <span class="px-2 py-0.5 rounded bg-[var(--background)] border border-[var(--border)] text-[11px] font-mono">🗺 ${s.scenes} scènes</span>
    <span class="px-2 py-0.5 rounded bg-[var(--background)] border border-[var(--border)] text-[11px] font-mono">🎒 ${s.items} objets</span>
    <span class="px-2 py-0.5 rounded bg-[var(--background)] border border-[var(--border)] text-[11px] font-mono">🚩 ${s.flags} flags</span>
    <span class="px-2 py-0.5 rounded bg-[var(--background)] border border-[var(--border)] text-[11px] font-mono">⚙ ${s.interactions} règles</span>
  `;

  // Sync filter buttons
  document.querySelectorAll('[data-pdc-filter]').forEach(btn => {
    const k = btn.dataset.pdcFilter;
    const on = Boolean(puzzleGraphState.filters[k]);
    btn.className = on
      ? 'px-2 py-1 rounded text-[11px] font-semibold border bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
      : 'px-2 py-1 rounded text-[11px] font-medium border bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)]';
  });

  const zLbl = document.getElementById('pdc-zoom-label');
  if (zLbl) zLbl.textContent = `${Math.round(puzzleGraphState.zoom * 100)}%`;
}

function renderPuzzleGraphSvg(analysis) {
  const container = document.getElementById('pdc-svg-stage');
  if (!container) return;

  const f = puzzleGraphState.filters;
  const visibleNodes = Array.from(analysis.nodes.values()).filter(n => {
    if (f.onlyIssues && n.issues.length === 0) return false;
    if (n.type === 'victory') return true;
    return f[n.type] !== false;
  });

  if (visibleNodes.length === 0) {
    container.innerHTML = `
      <div class="h-full flex items-center justify-center p-8 text-center text-xs text-[var(--muted-foreground)]">
        ${f.onlyIssues ? '✅ Aucun nœud en situation de softlock ! Désactivez le filtre « Softlocks uniquement » pour afficher tout le graphe.' : 'Aucun nœud d\'énigme à afficher avec les filtres actifs.'}
      </div>`;
    return;
  }

  // Group nodes by layer & sort neatly by type inside each column
  const typeOrder = { scene: 0, item: 1, flag: 2, interaction: 3, victory: 4 };
  const cols = new Map();
  visibleNodes.forEach(n => {
    if (!cols.has(n.layer)) cols.set(n.layer, []);
    cols.get(n.layer).push(n);
  });
  const sortedLayers = Array.from(cols.keys()).sort((a, b) => a - b);

  const NODE_W = 204;
  const NODE_H = 58;
  const COL_GAP = 84;
  const ROW_GAP = 18;
  const PAD_X = 36;
  const PAD_Y = 38;

  const posMap = new Map();
  let maxH = 0;
  sortedLayers.forEach((layerNum, colIdx) => {
    const list = cols.get(layerNum).sort((a, b) => (typeOrder[a.type] - typeOrder[b.type]) || a.title.localeCompare(b.title));
    const colH = list.length * (NODE_H + ROW_GAP);
    if (colH > maxH) maxH = colH;
    list.forEach((n, rowIdx) => {
      posMap.set(n.id, {
        x: PAD_X + colIdx * (NODE_W + COL_GAP),
        y: PAD_Y + rowIdx * (NODE_H + ROW_GAP)
      });
    });
  });

  const worldW = Math.max(820, PAD_X * 2 + sortedLayers.length * (NODE_W + COL_GAP));
  const worldH = Math.max(520, PAD_Y * 2 + maxH);
  puzzleGraphState.worldW = worldW;
  puzzleGraphState.worldH = worldH;

  const selId = puzzleGraphState.selectedNodeId;
  const selRelated = new Set();
  if (selId) {
    selRelated.add(selId);
    analysis.edges.forEach(e => {
      if (e.from === selId) selRelated.add(e.to);
      if (e.to === selId) selRelated.add(e.from);
    });
  }

  const nodeStyle = {
    scene:       { fill: '#1e1b4b', stroke: '#818cf8', badge: '#4f46e5', icon: '🗺', label: 'SCÈNE' },
    item:        { fill: '#2c1d0a', stroke: '#f59e0b', badge: '#d97706', icon: '🎒', label: 'OBJET' },
    flag:        { fill: '#0b2922', stroke: '#10b981', badge: '#059669', icon: '🚩', label: 'FLAG' },
    interaction: { fill: '#1f2937', stroke: '#94a3b8', badge: '#475569', icon: '⚙',  label: 'RÈGLE' },
    victory:     { fill: '#3b2404', stroke: '#facc15', badge: '#ca8a04', icon: '🏆', label: 'VICTOIRE' }
  };

  const edgeColorMap = {
    in_scene:     '#6366f1',
    req_item:     '#f59e0b',
    req_flag:     '#10b981',
    req_flag_neg: '#a855f7',
    give_item:    '#fbbf24',
    consume_item: '#ef4444',
    set_flag:     '#34d399',
    unlock_scene: '#38bdf8',
    victory:      '#facc15'
  };

  // Column headers
  const colHeadersSvg = sortedLayers.map((layerNum, colIdx) => {
    const cx = PAD_X + colIdx * (NODE_W + COL_GAP) + NODE_W / 2;
    const lbl = colIdx === 0 ? 'DÉPART' : (colIdx === sortedLayers.length - 1 ? 'OBJECTIF / FIN' : `ÉTAPE ${colIdx}`);
    return `<text x="${cx}" y="20" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="#94a3b8" letter-spacing="1.2">${lbl}</text>`;
  }).join('');

  // Edges SVG
  const edgesSvg = analysis.edges.map(e => {
    const p1 = posMap.get(e.from);
    const p2 = posMap.get(e.to);
    if (!p1 || !p2) return '';
    const x1 = p1.x + NODE_W;
    const y1 = p1.y + NODE_H / 2;
    const x2 = p2.x;
    const y2 = p2.y + NODE_H / 2;
    const dx = Math.max(36, Math.abs(x2 - x1) * 0.48);
    const pathD = x2 >= x1
      ? `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
      : `M ${x1} ${y1} C ${x1 + 56} ${y1 - 44}, ${x2 - 56} ${y2 - 44}, ${x2} ${y2}`;

    const isBackward = x2 < x1;
    const isHighlighted = selId && (e.from === selId || e.to === selId);
    const dimmed = selId && !isHighlighted;
    const stroke = e.isIssue ? '#ef4444' : (edgeColorMap[e.kind] || '#64748b');
    const dash = (e.kind === 'consume_item' || e.kind === 'req_flag_neg' || e.isIssue || isBackward) ? 'stroke-dasharray="5 3"' : '';
    const opacity = dimmed ? '0.14' : (isHighlighted || e.isIssue ? '0.96' : (isBackward ? '0.24' : '0.68'));
    const width = isHighlighted || e.isIssue ? '2.4' : (isBackward ? '1.2' : '1.6');
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - (isBackward ? 26 : 5);

    return `
      <g opacity="${opacity}">
        <path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${width}" ${dash} marker-end="url(#pdc-arrow-${e.isIssue ? 'err' : 'std'})"/>
        ${(isHighlighted || e.isIssue || e.kind === 'consume_item') && e.label
          ? `<text x="${mx}" y="${my}" text-anchor="middle" font-family="monospace" font-size="9" font-weight="700" fill="${stroke}">${escHtml(e.label)}</text>`
          : ''}
      </g>
    `;
  }).join('');

  // Nodes SVG
  const nodesSvg = visibleNodes.map(n => {
    const pos = posMap.get(n.id);
    if (!pos) return '';
    const st = nodeStyle[n.type] || nodeStyle.interaction;
    const hasErr = n.issues.some(i => i.severity === 'error');
    const hasWarn = !hasErr && n.issues.length > 0;
    const isSel = n.id === selId;
    const dimmed = selId && !selRelated.has(n.id);
    const stroke = hasErr ? '#ef4444' : (hasWarn ? '#f97316' : (isSel ? '#ffffff' : st.stroke));
    const strokeW = (hasErr || hasWarn || isSel) ? 2.6 : 1.5;
    const titleClip = n.title.length > 26 ? n.title.slice(0, 25) + '…' : n.title;
    const subClip = (n.subtitle || '').length > 30 ? n.subtitle.slice(0, 29) + '…' : (n.subtitle || '');

    return `
      <g class="pdc-node cursor-pointer" data-node-id="${escHtml(n.id)}" transform="translate(${pos.x}, ${pos.y})" opacity="${dimmed ? '0.28' : '1'}" onclick="selectPuzzleGraphNode('${escHtml(n.id)}')">
        <rect width="${NODE_W}" height="${NODE_H}" rx="8" fill="${st.fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
        <rect x="0" y="0" width="6" height="${NODE_H}" rx="3" fill="${hasErr ? '#ef4444' : (hasWarn ? '#f97316' : st.badge)}"/>
        <text x="14" y="16" font-family="monospace" font-size="9" font-weight="700" fill="${st.stroke}">${st.icon} ${st.label}${n.isStart ? ' · ★' : ''}</text>
        ${n.issues.length > 0
          ? `<rect x="${NODE_W - 44}" y="5" width="38" height="15" rx="7" fill="${hasErr ? '#dc2626' : '#ea580c'}"/>
             <text x="${NODE_W - 25}" y="15.5" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="800" fill="#ffffff">⚠ ${n.issues.length}</text>`
          : ''}
        <text x="14" y="34" font-family="sans-serif" font-size="11.5" font-weight="700" fill="#f8fafc">${escHtml(titleClip)}</text>
        <text x="14" y="49" font-family="sans-serif" font-size="9.5" fill="#94a3b8">${escHtml(subClip)}</text>
      </g>
    `;
  }).join('');

  container.innerHTML = `
    <svg id="pdc-svg-root" width="100%" height="100%" viewBox="0 0 ${worldW} ${worldH}" xmlns="http://www.w3.org/2000/svg" class="block w-full h-full select-none">
      <defs>
        <pattern id="pdc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" stroke-width="1"/>
        </pattern>
        <marker id="pdc-arrow-std" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#94a3b8"/>
        </marker>
        <marker id="pdc-arrow-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#ef4444"/>
        </marker>
      </defs>
      <rect width="100%" height="100%" fill="url(#pdc-grid)"/>
      <g id="pdc-viewport" transform="translate(${puzzleGraphState.panX}, ${puzzleGraphState.panY}) scale(${puzzleGraphState.zoom})">
        ${colHeadersSvg}
        ${edgesSvg}
        ${nodesSvg}
      </g>
    </svg>
  `;

  // Wire mouse pan & wheel zoom on SVG background
  const svg = document.getElementById('pdc-svg-root');
  if (svg) {
    svg.onmousedown = (ev) => {
      if (ev.target.closest('.pdc-node')) return;
      puzzleGraphState.dragging = true;
      puzzleGraphState.dragStartX = ev.clientX;
      puzzleGraphState.dragStartY = ev.clientY;
      puzzleGraphState.dragOriginX = puzzleGraphState.panX;
      puzzleGraphState.dragOriginY = puzzleGraphState.panY;
      svg.style.cursor = 'grabbing';
    };
    svg.onmousemove = (ev) => {
      if (!puzzleGraphState.dragging) return;
      puzzleGraphState.panX = puzzleGraphState.dragOriginX + (ev.clientX - puzzleGraphState.dragStartX);
      puzzleGraphState.panY = puzzleGraphState.dragOriginY + (ev.clientY - puzzleGraphState.dragStartY);
      const vp = document.getElementById('pdc-viewport');
      if (vp) vp.setAttribute('transform', `translate(${puzzleGraphState.panX}, ${puzzleGraphState.panY}) scale(${puzzleGraphState.zoom})`);
    };
    svg.onwheel = (ev) => {
      ev.preventDefault();
      zoomPuzzleGraph(ev.deltaY < 0 ? 0.12 : -0.12);
    };
    const endDrag = () => {
      puzzleGraphState.dragging = false;
      if (svg) svg.style.cursor = 'grab';
    };
    svg.onmouseup = endDrag;
    svg.onmouseleave = endDrag;
    svg.style.cursor = 'grab';
  }
}

function renderPuzzleGraphSidebar(analysis) {
  const issuesBox = document.getElementById('pdc-issues-list');
  const selBox = document.getElementById('pdc-node-inspector');

  if (issuesBox) {
    if (!analysis.issues.length) {
      issuesBox.innerHTML = `
        <div class="p-3 rounded-lg border border-[#10b981] bg-[#064e3b] text-xs space-y-1">
          <div class="font-bold text-[#6ee7b7]">✅ Aucun softlock détecté !</div>
          <p class="text-[11px] text-[#d1fae5] leading-snug">Toutes les scènes sont accessibles, chaque flag requis est activable et aucun objet n'est consommé prématurément.</p>
        </div>`;
    } else {
      issuesBox.innerHTML = analysis.issues.map((iss, idx) => {
        const isErr = iss.severity === 'error';
        const cardCls = isErr
          ? 'border-[#ef4444] bg-[#450a0a]'
          : 'border-[#f59e0b] bg-[#451a03]';
        const titleCls = isErr ? 'text-[#fca5a5]' : 'text-[#fcd34d]';
        const bodyCls = isErr ? 'text-[#fee2e2]' : 'text-[#fef3c7]';
        const firstNodeId = iss.nodeIds?.[0] || '';
        return `
          <div class="p-2.5 rounded-lg border ${cardCls} text-xs space-y-1.5" data-softlock-code="${escHtml(iss.code)}">
            <div class="font-bold ${titleCls}">${isErr ? '🔴' : '🟠'} ${escHtml(iss.title)}</div>
            <p class="text-[11px] ${bodyCls} leading-snug">${escHtml(iss.detail)}</p>
            <div class="flex flex-wrap gap-1.5 pt-0.5">
              ${firstNodeId ? `<button type="button" onclick="selectPuzzleGraphNode('${escHtml(firstNodeId)}')" class="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--border)] hover:border-[var(--primary)]">🎯 Surligner</button>` : ''}
              <button type="button" onclick="jumpToPuzzleIssue(${idx})" class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90">✏️ Corriger</button>
            </div>
          </div>`;
      }).join('');
    }
  }

  if (selBox) {
    const node = puzzleGraphState.selectedNodeId ? analysis.nodes.get(puzzleGraphState.selectedNodeId) : null;
    if (!node) {
      selBox.innerHTML = '<p class="text-xs text-[var(--muted-foreground)] italic">Cliquez sur un nœud du graphe pour inspecter ses conditions entrantes et ses effets sortants.</p>';
      return;
    }
    const incoming = analysis.edges.filter(e => e.to === node.id);
    const outgoing = analysis.edges.filter(e => e.from === node.id);
    const fmtEdgeList = (list, dir) => list.length
      ? list.map(e => {
          const other = analysis.nodes.get(dir === 'in' ? e.from : e.to);
          return `<button type="button" onclick="selectPuzzleGraphNode('${escHtml(other?.id || '')}')" class="w-full text-left px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)] hover:border-[var(--primary)] text-[11px] flex items-center justify-between gap-1">
            <span class="truncate">${escHtml(other?.title || '?')}</span>
            <span class="font-mono text-[10px] text-[var(--muted-foreground)] shrink-0">${escHtml(e.label)}</span>
          </button>`;
        }).join('')
      : '<p class="text-[11px] text-[var(--muted-foreground)] italic">Aucune</p>';

    selBox.innerHTML = `
      <div class="space-y-2.5 text-xs">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="font-bold text-sm">${escHtml(node.title)}</div>
            <div class="text-[11px] text-[var(--muted-foreground)]">${escHtml(node.subtitle || '')} · ${node.reachable ? '✅ Atteignable' : '🔴 Bloqué / Inatteignable'}</div>
          </div>
          <button type="button" onclick="selectPuzzleGraphNode(null)" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]">✕</button>
        </div>
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Conditions / Provenance (${incoming.length})</div>
          <div class="space-y-1">${fmtEdgeList(incoming, 'in')}</div>
        </div>
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Effets / Débloque (${outgoing.length})</div>
          <div class="space-y-1">${fmtEdgeList(outgoing, 'out')}</div>
        </div>
        <button type="button" onclick="jumpToPuzzleNode('${escHtml(node.id)}')" class="w-full px-2.5 py-1.5 rounded font-semibold bg-[var(--secondary)] border border-[var(--primary)] text-[var(--foreground)] hover:opacity-90">
          ✏️ Ouvrir cet élément dans l'éditeur
        </button>
      </div>
    `;
  }
}

function togglePuzzleGraphFilter(key) {
  puzzleGraphState.filters[key] = !puzzleGraphState.filters[key];
  renderPuzzleGraphTab();
}

function selectPuzzleGraphNode(nodeId) {
  puzzleGraphState.selectedNodeId = (puzzleGraphState.selectedNodeId === nodeId) ? null : nodeId;
  if (puzzleGraphState.lastAnalysis) {
    renderPuzzleGraphSvg(puzzleGraphState.lastAnalysis);
    renderPuzzleGraphSidebar(puzzleGraphState.lastAnalysis);
  }
}

function zoomPuzzleGraph(delta) {
  if (delta === 0) {
    puzzleGraphState.zoom = 1;
    puzzleGraphState.panX = 24;
    puzzleGraphState.panY = 24;
  } else {
    puzzleGraphState.zoom = Math.max(0.45, Math.min(2.0, +(puzzleGraphState.zoom + delta).toFixed(2)));
  }
  if (puzzleGraphState.lastAnalysis) {
    renderPuzzleGraphToolbarStats(puzzleGraphState.lastAnalysis);
    renderPuzzleGraphSvg(puzzleGraphState.lastAnalysis);
  }
}

function jumpToPuzzleIssue(idx) {
  const iss = puzzleGraphState.lastAnalysis?.issues?.[idx];
  if (!iss || !iss.jump) return;
  const j = iss.jump;
  if (j.tab === 'scenes' && j.sceneId) {
    activeSceneId = j.sceneId;
    selectedHotspotId = j.hotspotId || null;
    setEditorTab('scenes');
  } else if (j.tab === 'dialogues') {
    if (j.dialogueId) activeDialogueId = j.dialogueId;
    setEditorTab('dialogues');
  } else if (j.tab) {
    setEditorTab(j.tab);
  }
}

function jumpToPuzzleNode(nodeId) {
  const n = puzzleGraphState.lastAnalysis?.nodes?.get(nodeId);
  if (!n) return;
  if (n.type === 'scene') {
    activeSceneId = n.refId;
    selectedHotspotId = null;
    setEditorTab('scenes');
  } else if (n.type === 'item') {
    setEditorTab('items');
  } else if (n.type === 'flag') {
    setEditorTab('settings');
  } else if (n.type === 'interaction') {
    if (n.dialogueId) {
      activeDialogueId = n.dialogueId;
      setEditorTab('dialogues');
    } else if (n.sceneId) {
      activeSceneId = n.sceneId;
      selectedHotspotId = n.hotspotId || null;
      setEditorTab('scenes');
    } else {
      setEditorTab('items');
    }
  }
}

function exportPuzzleGraphSvg() {
  const svg = document.getElementById('pdc-svg-root');
  if (!svg) return;
  const str = new XMLSerializer().serializeToString(svg);
  const blob = new Blob([str], { type: 'image/svg+xml;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const slug = (project.meta?.title || 'enigmes').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  a.download = `${slug}_graphe_enigmes.svg`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  showToast('🧩 Graphe d\'énigmes exporté en .svg !');
}
