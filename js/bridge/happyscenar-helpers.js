/**
 * HappyMonkey — Pont Suite Happy : utilitaires de conversion.
 * Fichier : js/bridge/happyscenar-helpers.js
 */

function isHappyScenarJson(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.meta && Array.isArray(obj.scenes) && obj.scenes[0]?.walkbox) return false;
  return typeof obj.title === 'string' && (
    Array.isArray(obj.locations) ||
    Array.isArray(obj.characters) ||
    (obj.scenes && !Array.isArray(obj.scenes))
  );
}

function slugifyFlag(str, fallback = 'fait') {
  const s = String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28);
  return s || fallback;
}

function isValidMediaRef(u) {
  return typeof u === 'string' && /^(data:|https?:|blob:|assets\/)/i.test(u.trim());
}

function extractHappyVoiceFields(src) {
  const o = src || {};
  const out = {};
  if (o.voiceSample) out.voiceSample = o.voiceSample;
  if (o.voiceSampleName) out.voiceSampleName = o.voiceSampleName;
  if (o.voiceEngine) out.voiceEngine = o.voiceEngine;
  if (o.ttsVoice && typeof o.ttsVoice === 'object') out.ttsVoice = JSON.parse(JSON.stringify(o.ttsVoice));
  if (o.elevenVoiceId) out.elevenVoiceId = o.elevenVoiceId;
  if (o.styleLock) out.styleLock = o.styleLock;
  return out;
}

function mergeDialogueBlocksText(existingRaw, incomingRaw) {
  const splitBlocks = (raw) => String(raw || '')
    .split(/\n\s*\n/)
    .map(b => b.trim())
    .filter(Boolean);
  const normKey = (blk) => blk
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const baseBlocks = splitBlocks(existingRaw);
  const seen = new Set(baseBlocks.map(normKey));
  const out = baseBlocks.slice();
  splitBlocks(incomingRaw).forEach(blk => {
    const k = normKey(blk);
    if (k && !seen.has(k)) {
      seen.add(k);
      out.push(blk);
    }
  });
  return out.join('\n\n');
}

function pickBgForHappyLocation(loc, genre) {
  const s3d = (loc.s3dPreset && typeof loc.s3dPreset === 'object') ? loc.s3dPreset : {};
  const env = String(s3d.env || (typeof loc.s3dPreset === 'string' ? loc.s3dPreset : '')).toLowerCase();
  const txt = `${loc.prefix || ''} ${loc.name || ''} ${loc.description || ''} ${loc.atmosphere || ''} ${env}`.toLowerCase();
  const mood = env === 'desert' || /désert|desert|dune|sable|arrakis|arrakeen|sietch/.test(txt)
    ? 'desert'
    : (env === 'interior' || /trône|palais|bar|taverne|salle/.test(txt) ? 'tavern'
    : (env === 'cave' || /caverne|sanctuaire|falaise|roche/.test(txt) ? 'cliff' : 'dock'));

  if (isValidMediaRef(loc.image)) {
    return { bgPreset: 'custom', bgDataUrl: loc.image, lightMood: mood };
  }
  if (env === 'industrial') return { bgPreset: 'ship', bgDataUrl: '', lightMood: 'ship' };
  if (env === 'interior') return { bgPreset: 'tavern', bgDataUrl: '', lightMood: 'tavern' };
  if (env === 'cave') return { bgPreset: 'cliff', bgDataUrl: '', lightMood: 'cliff' };
  if (env === 'desert' || /désert|desert|dune|arrakis|arrakeen|oasis/.test(txt)) return { bgPreset: 'desert', bgDataUrl: '', lightMood: 'desert' };
  if (/arène|arena|ring|navire|vaisseau|bateau|pont|cabine|galion|spatial|orbit|frégate|giedi/.test(txt)) return { bgPreset: 'ship', bgDataUrl: '', lightMood: 'ship' };
  if (/caverne|sanctuaire|falaise|crête|roche|montagne|guet|sommet|colline|canyon|tour|marches/.test(txt)) return { bgPreset: 'cliff', bgDataUrl: '', lightMood: 'cliff' };
  if (/bar|taverne|sietch|salle|palais|chambre|temple|bureau|int\.|bunker|trône/.test(txt)) return { bgPreset: 'tavern', bgDataUrl: '', lightMood: 'tavern' };
  if (/plage|mer|côte|océan|île/.test(txt)) return { bgPreset: 'beach', bgDataUrl: '', lightMood: 'beach' };
  if (/jungle|forêt|foret|bois|marais|vaudou|jardin|clairière/.test(txt)) return { bgPreset: 'jungle', bgDataUrl: '', lightMood: 'beach' };
  if (genre === 'sf') return { bgPreset: 'desert', bgDataUrl: '', lightMood: 'desert' };
  return { bgPreset: 'dock', bgDataUrl: '', lightMood: 'dock' };
}

function pickNpcPresetForHappyChar(ch, idx) {
  const txt = `${ch.archetype || ''} ${ch.name || ''} ${ch.psychProfile || ''}`.toLowerCase();
  if (/mentor|sage|ermite|guide|maître|maitre|ancien|chef|stilgar/.test(txt)) return 'hermit';
  if (/antagoniste|ombre|méchant|baron|fantôme|ennemi|tyran|harkonnen|feyd/.test(txt)) return 'ghost';
  if (/oracle|mystique|prêtresse|sorcière|mère|bene|jessica|proph/.test(txt)) return 'voodoo';
  if (/marchand|héraut|messager|commerçant|espion|princesse|irulan/.test(txt)) return 'merchant';
  if (/animal|oiseau|perroquet|compagnon/.test(txt)) return 'parrot';
  const fallback = ['captain', 'hermit', 'merchant', 'voodoo', 'ghost'];
  return fallback[idx % fallback.length];
}

function pickIconForHappyItem(it) {
  const txt = `${it.name || ''} ${it.category || ''} ${it.description || ''}`.toLowerCase();
  if (/lame|sabre|épée|epee|dague|krys|arme|couteau|pistolet/.test(txt)) return 'sword';
  if (/clé|cle|badge|code|accès|serrure|pass/.test(txt)) return 'key';
  if (/carte|plan|journal|livre|lettre|parchemin|document|dossier/.test(txt)) return 'map';
  if (/eau|grog|potion|fiole|bouteille|élixir|poison|boisson/.test(txt)) return 'bottle';
  if (/pelle|pioche|outil|marteleur|thumper/.test(txt)) return 'shovel';
  if (/lanterne|lampe|torche|lumière/.test(txt)) return 'lantern';
  if (/corde|grappin|crochet|câble|cable/.test(txt)) return 'rope';
  if (/pièce|piece|or|crédit|argent|monnaie/.test(txt)) return 'coin';
  return 'gem';
}

function extractScreenplayLinesByChar(hsScenes, characters) {
  const byCharId = {};
  const allBeats = [];
  if (hsScenes && typeof hsScenes === 'object' && !Array.isArray(hsScenes)) {
    Object.keys(hsScenes).sort((a, b) => Number(a) - Number(b)).forEach(stepKey => {
      const arr = hsScenes[stepKey];
      if (Array.isArray(arr)) arr.forEach(b => allBeats.push({ ...b, _step: stepKey }));
    });
  }
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
  allBeats.forEach(beat => {
    if (!beat.dialogue) return;
    const blocks = String(beat.dialogue).split(/\n\s*\n/);
    blocks.forEach(blk => {
      const lines = blk.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) return;
      const rawSpeaker = lines[0].replace(/\(.*?\)/g, '').trim();
      const speech = lines.slice(1).join(' ').trim();
      if (!rawSpeaker || !speech) return;
      const ns = norm(rawSpeaker);
      const matched = (characters || []).find(c => {
        const nc = norm(c.name);
        return nc === ns || nc.includes(ns) || ns.includes(nc.split(' ')[0]);
      });
      if (matched) {
        if (!byCharId[matched.id]) byCharId[matched.id] = [];
        byCharId[matched.id].push(speech);
      }
    });
  });
  return { byCharId, allBeats };
}
