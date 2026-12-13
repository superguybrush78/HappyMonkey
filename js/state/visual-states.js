/**
 * HappyMonkey — États visuels conditionnels par flags (décors & hotspots).
 * Fichier : js/state/visual-states.js
 */

let editorPreviewFlags = null;

function getEditorPreviewFlags() {
  if (!editorPreviewFlags || typeof editorPreviewFlags !== 'object') {
    editorPreviewFlags = JSON.parse(JSON.stringify(project?.flags || {}));
  }
  // Ensure any newly created project flags exist in preview map without clobbering toggles
  Object.keys(project?.flags || {}).forEach(k => {
    if (!(k in editorPreviewFlags)) editorPreviewFlags[k] = !!project.flags[k];
  });
  return editorPreviewFlags;
}

function resetEditorPreviewFlags() {
  editorPreviewFlags = JSON.parse(JSON.stringify(project?.flags || {}));
  if (typeof renderSceneVisualStatesPanel === 'function') renderSceneVisualStatesPanel();
  if (typeof renderEditorCanvas === 'function') renderEditorCanvas();
}

function toggleEditorPreviewFlag(flagKey) {
  const f = getEditorPreviewFlags();
  f[flagKey] = !f[flagKey];
  if (typeof renderSceneVisualStatesPanel === 'function') renderSceneVisualStatesPanel();
  if (typeof renderEditorCanvas === 'function') renderEditorCanvas();
}

function evalVisualFlagCond(condFlag, flagsMap) {
  if (!condFlag || typeof condFlag !== 'string') return false;
  const trimmed = condFlag.trim();
  if (!trimmed) return false;
  const map = flagsMap || {};
  if (trimmed.startsWith('!')) {
    return !map[trimmed.slice(1)];
  }
  return !!map[trimmed];
}

function getEffectiveVisualFlags(overrideFlags) {
  if (overrideFlags && typeof overrideFlags === 'object') return overrideFlags;
  if (typeof appMode !== 'undefined' && appMode === 'play' && typeof playState !== 'undefined' && playState?.flags) {
    return playState.flags;
  }
  return getEditorPreviewFlags();
}

/**
 * Resolves the active background visual for a scene based on its conditional
 * `bgVisualStates` array and the current flag map (first matching rule wins).
 */
function resolveSceneVisual(scene, flagsMap) {
  if (!scene) return { bgPreset: 'dock', bgDataUrl: null, activeState: null };
  const flags = getEffectiveVisualFlags(flagsMap);
  const states = Array.isArray(scene.bgVisualStates) ? scene.bgVisualStates : [];
  for (let i = 0; i < states.length; i++) {
    const st = states[i];
    if (!st || !st.condFlag) continue;
    if (evalVisualFlagCond(st.condFlag, flags)) {
      const hasImg = !!st.bgDataUrl;
      const preset = st.bgPreset || (hasImg ? 'custom' : (scene.bgPreset || 'dock'));
      return {
        bgPreset: preset,
        bgDataUrl: preset === 'custom' ? (st.bgDataUrl || scene.bgDataUrl || null) : null,
        activeState: st
      };
    }
  }
  return {
    bgPreset: scene.bgPreset || 'dock',
    bgDataUrl: scene.bgDataUrl || null,
    activeState: null
  };
}

/**
 * Resolves the active visual appearance, visibility override, and display name
 * for a hotspot based on its conditional `visualStates` array.
 */
function resolveHotspotVisual(hotspot, flagsMap) {
  if (!hotspot) {
    return { visible: false, spriteDataUrl: null, iconSprite: '', displayName: '', activeState: null };
  }
  const flags = getEffectiveVisualFlags(flagsMap);
  const states = Array.isArray(hotspot.visualStates) ? hotspot.visualStates : [];
  for (let i = 0; i < states.length; i++) {
    const st = states[i];
    if (!st || !st.condFlag) continue;
    if (evalVisualFlagCond(st.condFlag, flags)) {
      const mode = st.mode || (st.spriteDataUrl ? 'sprite' : (st.iconSprite ? 'icon' : 'keep'));
      const displayName = (st.nameOverride && st.nameOverride.trim()) ? st.nameOverride.trim() : hotspot.name;
      if (mode === 'hidden') {
        return { visible: false, spriteDataUrl: null, iconSprite: '', displayName, activeState: st };
      }
      if (mode === 'sprite') {
        return {
          visible: true,
          spriteDataUrl: st.spriteDataUrl || hotspot.spriteDataUrl || null,
          iconSprite: st.spriteDataUrl ? '' : (hotspot.iconSprite || ''),
          displayName,
          activeState: st
        };
      }
      if (mode === 'icon') {
        return {
          visible: true,
          spriteDataUrl: null,
          iconSprite: st.iconSprite || hotspot.iconSprite || '',
          displayName,
          activeState: st
        };
      }
      return {
        visible: true,
        spriteDataUrl: hotspot.spriteDataUrl || null,
        iconSprite: hotspot.iconSprite || '',
        displayName,
        activeState: st
      };
    }
  }
  return {
    visible: hotspot.visible !== false,
    spriteDataUrl: hotspot.spriteDataUrl || null,
    iconSprite: hotspot.iconSprite || '',
    displayName: hotspot.name || '',
    activeState: null
  };
}

function isHotspotVisibleInPlay(hotspot) {
  if (!hotspot || typeof playState === 'undefined' || !playState) return false;
  if (playState.visibility && playState.visibility[hotspot.id] === false) return false;
  const resolved = resolveHotspotVisual(hotspot, playState.flags);
  if (resolved.activeState && resolved.activeState.mode === 'hidden') return false;
  return true;
}

function getHotspotDisplayName(hotspot, flagsMap) {
  if (!hotspot) return '';
  const resolved = resolveHotspotVisual(hotspot, flagsMap);
  return resolved.displayName || hotspot.name || '';
}
