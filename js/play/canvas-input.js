/**
 * HappyMonkey — Playtest : événements du canevas de jeu.
 * Fichier : js/play/canvas-input.js
 */

function initPlayCanvasEvents() {
  const stage = document.getElementById('play-stage');
  const canvas = document.getElementById('play-canvas');

  stage.addEventListener('mousemove', e => {
    if (!playState || appMode !== 'play') return;
    // Move floating held item cursor badge
    if (playState.selectedItem && getUiStyle() === 'mi3' && !playState.chestOpen) {
      const r = stage.getBoundingClientRect();
      const cur = document.getElementById('mi3-cursor-item');
      cur.style.left = `${e.clientX - r.left}px`;
      cur.style.top = `${e.clientY - r.top}px`;
    }
  });

  canvas.addEventListener('mousemove', e => {
    if (!playState || appMode !== 'play' || playState.chestOpen || playState.coin || playState.cutsceneActive) return;
    const sc = project.scenes.find(s => s.id === playState.sceneId);
    if (!sc) return;
    const p = getCanvasCoords(canvas, e);
    p.x += Math.round(playState.cameraX || 0);
    let found = null;
    for (let i = sc.hotspots.length - 1; i >= 0; i--) {
      const h = sc.hotspots[i];
      if (typeof isHotspotVisibleInPlay === 'function' ? !isHotspotVisibleInPlay(h) : playState.visibility[h.id] === false) continue;
      const hx = (h.type === 'npc' && playState.npcPos?.[h.id]) ? playState.npcPos[h.id].x - h.w / 2 : h.x;
      const hy = (h.type === 'npc' && playState.npcPos?.[h.id]) ? playState.npcPos[h.id].y - h.h : h.y;
      if (p.x >= hx && p.x <= hx + h.w && p.y >= hy && p.y <= hy + h.h) {
        found = h; break;
      }
    }
    playState.hoveredTarget = found;
    updatePlaySentence();
  });

  canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (!playState || playState.dialogue) return;
    if (playState.speech) { skipCurrentSpeech(); return; }
    if (playState.cutsceneActive) return;

    if (getUiStyle() === 'mi3') {
      if (playState.coin) { closeMi3Coin(); return; }
      if (playState.selectedItem) { clearHeldItem(); return; }
      if (!playState.busy) toggleMi3Chest();
      return;
    }

    if (playState.busy) return;
    const hs = playState.hoveredTarget;
    if (!hs) return;
    const smartVerb = getUiStyle() === 'thimbleweed'
      ? resolveTwpSmartVerb(hs)
      : (hs.type === 'npc' ? 'talk' : hs.type === 'exit' ? 'open' : 'look');
    executeInteraction(hs, smartVerb, '');
  });

  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0 || !playState || appMode !== 'play') return;
    if (playState.speech) { skipCurrentSpeech(); return; }
    if (playState.cutsceneActive || playState.busy || playState.dialogue || playState.chestOpen) return;

    const p = getCanvasCoords(canvas, e);
    p.x += Math.round(playState.cameraX || 0);
    const hs = playState.hoveredTarget;

    // MONKEY ISLAND 3 INTERACTION FLOW
    if (getUiStyle() === 'mi3') {
      if (playState.coin) { closeMi3Coin(); return; }

      // Holding an inventory item -> use / give on hotspot
      if (playState.selectedItem) {
        if (hs) {
          const vId = resolveMi3ItemVerb(hs, playState.selectedItem);
          executeInteraction(hs, vId, playState.selectedItem);
        } else {
          walkHeroTo(p.x, p.y);
        }
        return;
      }

      // Clicking an exit: quick click transitions immediately, hold-click opens Gold Coin!
      if (hs && hs.type === 'exit') {
        clearTimeout(mi3ExitHoldTimer);
        const cx = e.clientX, cy = e.clientY;
        let coinOpened = false;
        mi3ExitHoldTimer = setTimeout(() => {
          coinOpened = true;
          openMi3Coin('hotspot', hs, cx, cy);
        }, 220);
        const onUp = () => {
          clearTimeout(mi3ExitHoldTimer);
          window.removeEventListener('mouseup', onUp);
          if (!coinOpened && playState && !playState.coin && !playState.busy) {
            executeInteraction(hs, resolveMi3HandVerb(hs), '');
          }
        };
        window.addEventListener('mouseup', onUp);
        return;
      }

      // Clicking any object or NPC -> open Monkey Island 3 Gold Doubloon Coin!
      if (hs) {
        openMi3Coin('hotspot', hs, e.clientX, e.clientY);
        return;
      }

      // Clicking empty floor -> walk freely
      walkHeroTo(p.x, p.y);
      return;
    }

    // MODERN 2-CLICK FLOW (Left = smart action/walk, Right = look)
    if (getUiStyle() === 'modern_2click') {
      if (playState.selectedItem) {
        if (hs) {
          executeInteraction(hs, resolveMi3ItemVerb(hs, playState.selectedItem), playState.selectedItem);
        } else {
          walkHeroTo(p.x, p.y);
        }
        return;
      }
      if (hs) {
        executeInteraction(hs, resolveTwpSmartVerb(hs), '');
      } else {
        walkHeroTo(p.x, p.y);
      }
      return;
    }

    // CLASSIC MI1-2 & THIMBLEWEED PARK 9-VERB INTERACTION FLOW
    if (hs && (playState.selectedVerb || hs.type === 'exit')) {
      const verb = playState.selectedVerb || (hs.type === 'exit' ? 'open' : 'look');
      executeInteraction(hs, verb, playState.selectedItem || '');
      return;
    }
    if (hs && !playState.selectedVerb) {
      const dst = hs.walkTo || { x: p.x, y: p.y };
      walkHeroTo(dst.x, dst.y);
      return;
    }
    playState.selectedVerb = null;
    playState.selectedItem = null;
    renderPlayVerbs();
    renderPlayInventory();
    updatePlaySentence();
    walkHeroTo(p.x, p.y);
  });

  window.addEventListener('keydown', e => {
    if (appMode !== 'play' || !playState) return;
    if (e.key === 'Escape') {
      if (playState.cutsceneActive) skipActiveCutscene();
      else if (playState.coin) closeMi3Coin();
      else if (playState.chestOpen) closeMi3Chest();
      else if (playState.selectedItem) clearHeldItem();
    } else if ((e.key === 'i' || e.key === 'I' || e.key === 'Tab') && getUiStyle() === 'mi3') {
      if (!playState.dialogue && !playState.busy) {
        e.preventDefault();
        toggleMi3Chest();
      }
    }
  });
}
