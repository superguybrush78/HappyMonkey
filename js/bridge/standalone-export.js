/**
 * HappyMonkey — Export du jeu en HTML autonome.
 * Fichier : js/bridge/standalone-export.js
 */

async function exportStandaloneHtml() {
  const exportProject = await inlineLocalAssetsForExport(project);
  if (!exportProject) return;
  exportStandaloneHtmlResolved(exportProject);
}

function exportStandaloneHtmlResolved(project) {
  const slug = (project.meta.title || 'mon_jeu_point_and_click').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const safeJson = JSON.stringify(project).replace(/<\/script>/gi, '<\\/script>');
  const standalone = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escHtml(project.meta.title || 'Jeu Point & Click')}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;background:#070610;color:#ece7ff;font-family:ui-monospace,Menlo,Consolas,monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:12px}
  .cab{width:100%;max-width:900px;border:2px solid #6b4c24;border-radius:12px;overflow:hidden;background:#0b0a14;box-shadow:0 20px 50px rgba(0,0,0,.65);user-select:none}
  .top{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#17100a;border-bottom:1px solid #473018;font-size:13px;color:#ffe6a3}
  .top button{background:#2e1c0e;color:#f7d58b;border:1px solid #7d5222;border-radius:6px;padding:4px 10px;cursor:pointer;font-family:inherit;font-size:12px}
  .stage{position:relative;width:100%;aspect-ratio:320/148;background:#000;overflow:hidden}
  canvas{width:100%;height:100%;display:block;image-rendering:pixelated;cursor:crosshair}
  .hud{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;padding:10px}
  .hrow{display:flex;align-items:flex-end;justify-content:space-between;gap:8px}
  .cbtn{pointer-events:auto;display:flex;align-items:center;gap:6px;background:rgba(43,23,12,.92);color:#ffe8a3;border:2px solid #c99636;border-radius:8px;padding:6px 10px;font-family:inherit;font-weight:700;font-size:12px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.6)}
  .cbtn span.cnt{background:#c99636;color:#1a0d04;border-radius:99px;padding:1px 6px;font-size:11px}
  .cap{flex:1;text-align:center;color:#ffe89e;font-weight:700;font-size:15px;text-shadow:0 1px 0 #000,0 -1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 2px 6px rgba(0,0,0,.9)}
  .held{pointer-events:auto;margin:0 auto;display:none;align-items:center;gap:8px;background:rgba(26,16,8,.92);border:1px solid #d9a23b;color:#ffe9a6;border-radius:99px;padding:4px 12px;font-size:12px}
  .held img,.curimg img{width:20px;height:20px;image-rendering:pixelated}
  .held button{background:none;border:0;color:#ffd166;font-weight:700;cursor:pointer}
  .curimg{position:absolute;z-index:30;pointer-events:none;display:none;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:99px;background:rgba(26,16,8,.78);border:1px solid #ffe27a;align-items:center;justify-content:center}
  @keyframes cpop{0%{opacity:0;transform:translate(-50%,-50%) scale(.55) rotate(-18deg)}100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}}
  .cback{position:absolute;inset:0;z-index:20;display:none}
  .coin{position:absolute;z-index:25;width:142px;height:142px;transform:translate(-50%,-50%);display:none;animation:cpop .15s ease-out forwards}
  .disc{width:100%;height:100%;border-radius:99px;background:radial-gradient(circle at 35% 30%,#fff4b8 0%,#e7b13c 44%,#a86c16 82%,#6e4109 100%);border:3px solid #593208;box-shadow:0 10px 26px rgba(0,0,0,.8),inset 0 2px 5px rgba(255,248,200,.85);position:relative}
  .disc:before{content:"";position:absolute;inset:5px;border-radius:99px;border:1.5px dashed rgba(94,52,8,.65)}
  .mbtn{position:absolute;width:48px;height:48px;border-radius:99px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,rgba(255,244,184,.45),rgba(120,68,12,.55));border:1.5px solid rgba(92,50,8,.75);color:#3d2105;cursor:pointer;transition:transform .1s,box-shadow .1s}
  .mbtn:hover{transform:scale(1.13);background:radial-gradient(circle at 35% 30%,#fffbe0 0%,#ffd859 55%,#d9911e 100%);border-color:#fff6c2;color:#1c0d02;box-shadow:0 0 14px rgba(255,224,102,.9)}
  .clbl{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);width:max-content;max-width:280px;padding:2px 12px;border-radius:99px;background:rgba(18,11,5,.95);border:1px solid #d9a23b;color:#fff1b5;font-size:12px;font-weight:700;text-align:center;white-space:nowrap}
  .chestbg{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.66);display:none;align-items:center;justify-content:center;padding:16px}
  .chest{width:100%;max-width:520px;background:linear-gradient(180deg,#3c2112,#24130b);border:3px solid #c99636;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 18px 42px rgba(0,0,0,.85)}
  .cgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-height:220px;overflow-y:auto}
  .cslot{position:relative;background:#1f120a;border:2px solid #6b431e;border-radius:8px;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;color:#ffefc2;font-size:11px;text-align:center}
  .cslot.on{background:#5c3614;border-color:#ffe27a}
  .cslot img{width:34px;height:34px;image-rendering:pixelated}
  .cslot .scoin{position:absolute;top:3px;right:3px;width:20px;height:20px;border-radius:99px;background:#3d230e;border:1px solid #9e6a26;font-size:10px;cursor:pointer;padding:0}
  .mdlg{position:absolute;left:0;right:0;bottom:0;z-index:25;display:none;padding:20px 14px 12px;background:linear-gradient(to top,#0c0705,rgba(26,15,10,.95),transparent)}
  .mdlg-in{max-width:640px;margin:0 auto;background:rgba(27,16,10,.95);border:2px solid #b8842c;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px}
  .mdlg button{text-align:left;background:#2b170c;color:#ffefc2;border:1px solid #73451d;border-radius:6px;padding:7px 10px;font-family:inherit;font-size:13px;cursor:pointer}
  .mdlg button:hover{background:#472613;border-color:#ffd978}
  .vic{position:absolute;inset:0;z-index:35;background:rgba(0,0,0,.84);display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px}
  .vic h2{color:#f7d58b;margin:0 0 8px}
  .vic button{margin-top:12px;background:#f5c542;color:#000;border:0;border-radius:6px;padding:8px 16px;font-weight:700;cursor:pointer}
  .classic{display:none}
  .sent{background:#0e0c1b;border-top:1px solid #2b2345;border-bottom:1px solid #2b2345;padding:6px;text-align:center;color:#f5d77a;font-weight:700;font-size:14px}
  .ui{display:grid;grid-template-columns:5fr 7fr;gap:8px;padding:8px}
  .verbs{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
  .vbtn{background:#171329;color:#5ce1a0;border:1px solid #2c2447;border-radius:6px;padding:7px 4px;font-weight:700;font-family:inherit;cursor:pointer}
  .vbtn.on{background:#3b2966;color:#ffe27a;border-color:#ffe27a}
  .inv{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:5px}
  .ibtn{background:#151226;border:1px solid #2b2345;border-radius:6px;padding:5px;color:#e5e0ff;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;font-family:inherit;font-size:11px}
  .ibtn.on{background:#3b2966;border-color:#ffe27a}
  .ibtn img{width:26px;height:26px;image-rendering:pixelated}
  @keyframes kb{0%{transform:scale(1) translate(0,0)}100%{transform:scale(1.14) translate(-2%,-1.5%)}}
  @keyframes vb{0%,100%{transform:scaleY(.28)}50%{transform:scaleY(1)}}
  .pinset{position:absolute;top:10px;left:10px;z-index:28;width:142px;border-radius:10px;overflow:hidden;border:2px solid #d49d38;background:#09080f;box-shadow:0 10px 26px rgba(0,0,0,.82);display:none;pointer-events:none}
  .pinset.spk{box-shadow:0 0 0 2px #ffe078,0 10px 26px rgba(0,0,0,.85)}
  .pinset-hd{display:flex;justify-content:space-between;align-items:center;padding:3px 7px;background:rgba(20,12,7,.95);border-bottom:1px solid #593916;font-size:10px;font-weight:700;color:#ffe699}
  .pinset-m{position:relative;width:100%;aspect-ratio:4/3;background:#04040a;overflow:hidden}
  .pinset-m video,.pinset-m img{width:100%;height:100%;object-fit:cover;display:block}
  .pwave{position:absolute;right:5px;bottom:5px;display:flex;align-items:flex-end;gap:2px;padding:3px 5px;border-radius:5px;background:rgba(0,0,0,.68)}
  .pwave i{display:block;width:3px;height:11px;border-radius:2px;background:#ffd866;transform-origin:bottom;animation:vb .55s ease-in-out infinite}
  .pwave i:nth-child(2){animation-delay:.12s}.pwave i:nth-child(3){animation-delay:.25s}.pwave i:nth-child(4){animation-delay:.38s}
  .cutov{position:absolute;inset:0;z-index:34;background:#000;display:none;flex-direction:column;justify-content:space-between}
  .cutbar{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:rgba(0,0,0,.85);border-bottom:1px solid #30261a;font-size:11px;color:#ffd978;z-index:2}
  .cutbar button{background:#2d1c0e;color:#ffe69e;border:1px solid #8a5b24;border-radius:6px;padding:3px 10px;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer}
  .cutbody{position:relative;flex:1;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#05040a}
  .cutbody video{width:100%;height:100%;object-fit:contain;display:none}
  .cutsb{position:relative;width:100%;height:100%;display:none;align-items:center;justify-content:center;overflow:hidden}
  .cutsb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.75;animation:kb 6s ease-out forwards}
  .cutcard{position:relative;z-index:2;max-width:84%;padding:14px 18px;border-radius:10px;background:rgba(10,8,14,.8);border:1px solid rgba(217,162,59,.6);text-align:center}
  .cutsub{padding:10px 14px;background:rgba(0,0,0,.88);border-top:1px solid #30261a;text-align:center;color:#fff6d6;font-size:13px;font-weight:700;min-height:38px;z-index:2}
  .chhud{position:absolute;inset:0;z-index:32;pointer-events:none;display:none;flex-direction:column;justify-content:space-between}
  .chtop{display:flex;justify-content:space-between;align-items:center;padding:5px 10px;background:#000;border-bottom:1px solid #292018;font-size:10px;color:#fde68a;letter-spacing:.08em}
  .chtop button{pointer-events:auto;background:#292018;color:#fff6d6;border:1px solid #b8842c;border-radius:6px;padding:2px 9px;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer}
  .chbot{height:10%;background:#000;border-top:1px solid #292018}
</style>
</head>
<body>
<div class="cab">
  <div class="top">
<strong>${escHtml(project.meta.title || 'Jeu Point & Click')}</strong>
<div style="display:flex;gap:6px">
  <button onclick="togInset()" id="ibtn">📹 Encart: ON</button>
  <button onclick="toggleMusic()" id="mbtn">♪ Musique: ON</button>
  <button onclick="toggleVoice()" id="vbtn">🎙 Voix: ON</button>
  <button onclick="initGame()">↺ Rejouer</button>
</div>
  </div>
  <div id="stage" class="stage">
<canvas id="c" width="320" height="148"></canvas>
<div id="pinset" class="pinset">
  <div class="pinset-hd"><span id="pispk">Interlocuteur</span><span id="pimod" style="font-size:9px;opacity:.75">LIVE</span></div>
  <div class="pinset-m">
    <video id="pivid" autoplay loop muted playsinline style="display:none"></video>
    <img id="piimg" src="" alt="" style="display:none"/>
    <div id="piwav" class="pwave"><i></i><i></i><i></i><i></i></div>
  </div>
</div>
<div id="hud" class="hud">
  <div id="held" class="held"><img id="himg" src=""/><span id="htxt"></span><button onclick="clrHeld()">✕</button></div>
  <div class="hrow">
    <button class="cbtn" onclick="togChest()">🧰 Coffre <span id="ccnt" class="cnt">0</span></button>
    <div id="cap" class="cap"></div>
    <div style="width:86px"></div>
  </div>
</div>
<div id="curimg" class="curimg"><img id="cimg" src=""/></div>
<div id="cback" class="cback" onmousedown="clsCoin()"></div>
<div id="coin" class="coin" oncontextmenu="event.preventDefault();clsCoin()">
  <div class="disc">
    <button class="mbtn" style="top:9px;left:50%;margin-left:-24px" onmouseenter="hovCoin('look')" onmouseleave="hovCoin(null)" onmouseup="pickCoin('look',event)" onclick="pickCoin('look',event)" title="Regarder"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5C6.5 5 2.2 8.7 1 12c1.2 3.3 5.5 7 11 7s9.8-3.7 11-7c-1.2-3.3-5.5-7-11-7zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4z"/><circle cx="12" cy="12" r="2.2"/></svg></button>
    <button class="mbtn" style="bottom:14px;left:13px" onmouseenter="hovCoin('talk')" onmouseleave="hovCoin(null)" onmouseup="pickCoin('talk',event)" onclick="pickCoin('talk',event)" title="Parler / Goûter"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C7 2.5 3.5 6 3.5 10.6c0 2.7 1.3 5 3.2 6.3V20a1.5 1.5 0 0 0 1.5 1.5h7.6a1.5 1.5 0 0 0 1.5-1.5v-3.1c1.9-1.3 3.2-3.6 3.2-6.3C20.5 6 17 2.5 12 2.5zm-3.2 9.8a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8zm3.2 2.3-1.2-1.9h2.4L12 14.6zm3.2-2.3a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8z"/></svg></button>
    <button class="mbtn" style="bottom:14px;right:13px" onmouseenter="hovCoin('hand')" onmouseleave="hovCoin(null)" onmouseup="pickCoin('hand',event)" onclick="pickCoin('hand',event)" title="Agir / Utiliser"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M10.5 3.2a1.3 1.3 0 0 1 2.6 0v6.3h.7V4.6a1.3 1.3 0 0 1 2.6 0v5.3h.7V6.8a1.2 1.2 0 0 1 2.4 0v7.1c0 4-2.8 7.1-6.9 7.1-3.3 0-5.4-1.7-6.9-4.6l-2-3.8a1.3 1.3 0 0 1 2.2-1.4l1.9 2.2V5.2a1.3 1.3 0 0 1 2.6 0v4.3h.1V3.2z"/></svg></button>
  </div>
  <div id="clbl" class="clbl">Action</div>
</div>
<div id="chestbg" class="chestbg" onclick="if(event.target===this)clsChest()">
  <div class="chest">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #7a4b1e;padding-bottom:6px;color:#ffe394">
      <strong>🧰 COFFRE D'INVENTAIRE</strong>
      <button onclick="clsChest()" style="background:#4f2b14;color:#ffe8a3;border:1px solid #c99636;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit">✕ Fermer</button>
    </div>
    <div id="cgrid" class="cgrid"></div>
  </div>
</div>
<div id="mdlg" class="mdlg"><div class="mdlg-in"><div id="mspk" style="color:#ffd978;font-size:12px;font-weight:700"></div><div id="mch" style="display:flex;flex-direction:column;gap:5px"></div></div></div>
<div id="cutov" class="cutov">
  <div class="cutbar"><span id="cutb">🎬 CUT-SCENE</span><button onclick="skipCut()">⏭ Passer (Échap)</button></div>
  <div class="cutbody">
    <video id="cutv" playsinline></video>
    <div id="cutsb" class="cutsb"><img id="cutst" src="" alt=""/><div class="cutcard"><div id="cutt" style="color:#ffd978;font-weight:700;font-size:16px"></div><div id="cutp" style="color:#d6d0e8;font-size:11px;margin-top:6px"></div></div></div>
  </div>
  <div id="cuts" class="cutsub"></div>
</div>
<div id="chhud" class="chhud">
  <div id="chtop" class="chtop"><span id="chtit">🎭 CINÉMATIQUE</span><button id="chskp" onclick="skipCut()">⏭ Passer (Échap)</button></div>
  <div id="chbot" class="chbot"></div>
</div>
<div id="vic" class="vic"><h2 id="vt"></h2><p id="vp"></p><button onclick="initGame()">Rejouer</button></div>
  </div>
  <div id="classic" class="classic">
<div id="sent" class="sent">Aller vers...</div>
<div id="ui" class="ui"><div id="verbs" class="verbs"></div><div id="inv" class="inv"></div></div>
  </div>
</div>
<script>
const GAME_W=320,GAME_H=148;
const project=${safeJson};
const UI_STYLE=project.meta?.uiStyle||'mi3';
const IS_MI3=UI_STYLE==='mi3';
const IS_TWP=UI_STYLE==='thimbleweed';
const ART_STYLE=project.meta?.artStyle||'webgl_pbr';
const imgCache=new Map();
${syncCanvasResolution.toString()}
${getCachedImage.toString()}
${drawPixelRect.toString()}
${pointInPoly.toString()}
${nearestPointOnSegment.toString()}
${clampToWalkbox.toString()}
${calcScaleForY.toString()}
${drawBuiltInBackground.toString()}
${drawMi3HdBackground.toString()}
${drawGrim25dBackground.toString()}
${drawThimbleweedBackground.toString()}
${drawSceneBackground.toString()}
${resolveHeroCharCfg.toString()}
${resolveNpcCharCfg.toString()}
${drawMi3HdCharacter.toString()}
${drawGrim3dCharacter.toString()}
${drawThimbleweedCharacter.toString()}
${createHappyMonkeyWebGLEngine.toString()}
const HM_WEBGL=createHappyMonkeyWebGLEngine();
${createHappyMonkeySoft3DEngine.toString()}
const HM_SOFT3D=createHappyMonkeySoft3DEngine();
${drawCustomCharacterSprite.toString()}
${drawHeroSprite.toString()}
${drawNpcSprite.toString()}
${renderCharacterToDataUrl.toString()}
${renderItemIconDataUrl.toString()}
${drawSpeechText.toString()}
const MUSIC_TRACKS=${JSON.stringify(MUSIC_TRACKS)};
${resolveSceneFootstepSurface.toString()}
${resolveSceneMusicSpec.toString()}
const Sfx=(()=>{let ctx,mg,mOn=true,vOn=true,cur=null,fad=[],tmr=null,df=1,tdf=1,ft=1,av=null,nb=null;
const TH={pirate_shanty:[215,'triangle','square',.04,.02,[330,0,392,440,392,0,330,294,262,0,294,330,294,0,247,0],[110,0,165,0,110,0,165,0,131,0,196,0,147,0,196,0]],dock_night:[280,'sine','triangle',.04,.025,[220,0,262,330,0,294,247,0,196,0,247,294,0,262,220,0],[110,0,0,110,98,0,0,98,87,0,0,87,98,0,110,0]],cliff_wind:[320,'sine','sine',.035,.028,[392,0,0,440,0,392,330,0,294,0,330,0,262,0,0,0],[131,0,0,0,147,0,0,0,110,0,0,0,98,0,0,0]],voodoo_drums:[195,'sawtooth','triangle',.024,.034,[247,0,294,0,311,294,0,247,220,0,247,0,294,0,185,0],[92,92,0,92,110,0,92,0,92,92,0,123,110,0,92,0]],desert_mystic:[300,'triangle','sine',.038,.026,[294,0,311,370,0,349,311,0,294,0,247,277,294,0,0,0],[147,0,0,147,139,0,0,139,117,0,0,117,147,0,0,0]],island_breeze:[240,'triangle','sine',.038,.024,[392,440,523,0,494,440,392,0,330,392,440,0,392,330,294,0],[131,0,196,0,147,0,196,0,165,0,196,0,131,0,196,0]],high_seas:[200,'square','triangle',.028,.028,[294,0,349,440,0,392,349,330,294,0,330,349,392,0,440,0],[147,0,147,0,175,0,175,0,131,0,131,0,147,0,147,0]]};
function ec(){if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A){ctx=new A();mg=ctx.createGain();mg.gain.setValueAtTime(.7*df,ctx.currentTime);mg.connect(ctx.destination);}}if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;}
function t(f,d,ty='square',v=0.05,dl=0,dn=null){const c=ec();if(!c)return;const n=c.currentTime+dl,o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.setValueAtTime(f,n);g.gain.setValueAtTime(Math.max(.0001,v),n);g.gain.exponentialRampToValueAtTime(.0008,n+d);o.connect(g);g.connect(dn||c.destination);o.start(n);o.stop(n+d+.015);}
function nz(d,ff,ft='bandpass',v=.035,dl=0){const c=ec();if(!c)return;if(!nb){const b=c.createBuffer(1,Math.floor(c.sampleRate*.22),c.sampleRate),dt=b.getChannelData(0);for(let i=0;i<dt.length;i++)dt[i]=Math.random()*2-1;nb=b;}const n=c.currentTime+dl,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;fl.type=ft;fl.frequency.setValueAtTime(ff,n);g.gain.setValueAtTime(Math.max(.0001,v),n);g.gain.exponentialRampToValueAtTime(.0008,n+d);s.connect(fl);fl.connect(g);g.connect(c.destination);s.start(n);s.stop(n+d+.015);}
function killD(d){if(!d)return;if(d.tmr){clearInterval(d.tmr);d.tmr=null;}if(d.au){try{d.au.pause();d.au.src='';}catch(e){}d.au=null;}if(d.gn){try{d.gn.disconnect();}catch(e){}d.gn=null;}}
function appD(d){if(!d)return;const g=Math.max(0,Math.min(1,d.eg));if(d.gn&&ctx)try{d.gn.gain.setTargetAtTime(g,ctx.currentTime,.03);}catch(e){}if(d.au)d.au.volume=Math.max(0,Math.min(1,g*.7*df));}
function env(){if(tmr)return;tmr=setInterval(()=>{const n=Date.now();let act=false;if(Math.abs(tdf-df)>.01){df+=(tdf-df)*.35;if(Math.abs(tdf-df)<.015)df=tdf;act=true;}if(mg&&ctx)try{mg.gain.setTargetAtTime(.7*df,ctx.currentTime,.04);}catch(e){}const stepD=(d)=>{if(!d)return false;if(d.fd>0&&d.fe>d.fs){const p=Math.min(1,Math.max(0,(n-d.fs)/d.fd));d.eg=d.ff+(d.ft-d.ff)*p;appD(d);if(p<1)return true;d.fd=0;return false;}appD(d);return false;};if(cur&&stepD(cur))act=true;for(let i=fad.length-1;i>=0;i--){const fd=fad[i],rn=stepD(fd);if(!rn&&fd.eg<=.01){killD(fd);fad.splice(i,1);}else act=true;}if(!act&&!fad.length&&Math.abs(tdf-df)<=.01){clearInterval(tmr);tmr=null;}},35);}
function mkD(sp,ig){const c=ec();let gn=null;if(c&&mg){gn=c.createGain();gn.gain.setValueAtTime(Math.max(.0001,ig),c.currentTime);gn.connect(mg);}const d={key:sp.key,eg:ig,ff:ig,ft:ig,fs:0,fe:0,fd:0,gn,st:0,tmr:null,au:null};if(sp.mode==='custom'&&sp.url){try{const a=new Audio(sp.url);a.loop=true;a.volume=Math.max(0,Math.min(1,ig*.7*df));d.au=a;a.play().catch(()=>{});}catch(e){}}else if(sp.mode==='synth'){const th=TH[sp.trackId]||TH.pirate_shanty;d.tmr=setInterval(()=>{if(!mOn||(!cur||(cur!==d&&!fad.includes(d))))return;const m=th[5][d.st%th[5].length],b=th[6][d.st%th[6].length],dst=d.gn||mg;if(m)t(m,th[0]*.72/1000,th[1],th[3],0,dst);if(b)t(b,th[0]*.85/1000,th[2],th[4],0,dst);d.st++;},th[0]);}return d;}
function fdTo(d,tg,ms){if(!d)return;if(ms<=0){d.eg=tg;d.fd=0;appD(d);return;}d.ff=d.eg;d.ft=tg;d.fs=Date.now();d.fe=d.fs+ms;d.fd=ms;env();}
function transM(sc,ms=700){const sp=resolveSceneMusicSpec(sc);if(!mOn)return;if(sp.mode==='none'){if(cur){fad.push(cur);fdTo(cur,0,ms);cur=null;}return;}if(cur&&cur.key===sp.key)return;const pr=cur;if(pr){fad.push(pr);fdTo(pr,0,ms);}const nx=mkD(sp,pr ? 0.001 : 0.05);cur=nx;fdTo(nx,1,pr?ms:Math.min(250,ms));}
function stopV(){if(av?.au)try{av.au.pause();av.au.onended=null;}catch(e){}av=null;tdf=1;env();}
function playV(u,cb){stopV();if(!vOn||!u)return null;tdf=.28;env();const r={au:null};av=r;try{const a=new Audio(u);r.au=a;a.onended=()=>{if(av===r){av=null;tdf=1;env();if(cb)cb();}};a.onerror=a.onended;a.play().catch(()=>{});}catch(e){stopV();}return r;}
return{play:(k)=>{if(k==='blip')t(240+Math.random()*130,.03,'triangle',.03);else if(k==='coin'){t(987,.05,'triangle',.045,0);t(1318,.08,'triangle',.04,.045);}else if(k==='pickup'){t(392,.08,'square',.05,0);t(523,.08,'square',.05,.07);t(659,.14,'square',.05,.14);}else if(k==='unlock'){t(587,.07,'triangle',.06,0);t(880,.09,'triangle',.06,.08);t(1174,.18,'triangle',.05,.16);}else if(k==='chest_open'){t(185,.09,'sawtooth',.035,0);t(246,.12,'triangle',.045,.07);}else if(k==='door'){t(140,.12,'sawtooth',.04,0);t(110,.15,'sawtooth',.04,.1);}else if(k==='magic'){[523,659,784,1046].forEach((f,i)=>t(f,.11,'sine',.038,i*.055));}else if(k==='sword'){nz(.12,2400,'highpass',.05,0);t(1480,.1,'triangle',.03,.01);}else if(k==='splash'){nz(.18,650,'bandpass',.05,0);}else if(k==='paper'){nz(.1,2000,'bandpass',.038,0);}else if(k==='drink'){t(310,.06,'sine',.04,0);t(440,.08,'sine',.04,.08);}else if(k==='error'){t(160,.12,'sawtooth',.04,0);t(120,.14,'sawtooth',.04,.1);}else if(k==='fanfare'){[392,523,659,784,1046].forEach((n,i)=>t(n,.14,'square',.05,i*.11));}else t(500,.03,'square',.025);},
step:(sf,npc)=>{if(sf==='none')return;ft=-ft;const m=npc?.65:1;if(sf==='stone'){t(215+ft*18,.03,'square',.018*m);nz(.028,1280,'bandpass',.025*m);}else if(sf==='sand')nz(.055,920+ft*100,'bandpass',.025*m);else if(sf==='grass')nz(.05,1650+ft*150,'highpass',.02*m);else if(sf==='metal'){t(445+ft*30,.05,'triangle',.024*m);nz(.03,2200,'highpass',.02*m);}else{t(118+ft*10,.04,'triangle',.03*m);nz(.026,420,'lowpass',.02*m);}},
transM,playV,stopV,isV:()=>vOn,togV:()=>{vOn=!vOn;if(!vOn)stopV();return vOn;},
toggleM:(sc)=>{mOn=!mOn;if(!mOn){killD(cur);cur=null;fad.forEach(killD);fad=[];}else transM(sc,250);return mOn;}};})();
function toggleMusic(){const on=Sfx.toggleM(project.scenes.find(s=>s.id===S?.sceneId));document.getElementById('mbtn').textContent=on?'♪ Musique: ON':'♪ Musique: OFF';}
function toggleVoice(){const on=Sfx.togV();document.getElementById('vbtn').textContent=on?'🎙 Voix: ON':'🔇 Voix: OFF';}
let S=null,extTmr=null,insetOn=true,cutRes=null,cutTmr=null;
function togInset(){insetOn=!insetOn;document.getElementById('ibtn').textContent=insetOn?'📹 Encart: ON':'📹 Encart: OFF';if(!insetOn)hideInset();}
function showInset(o){
  if(!insetOn)return;
  const b=document.getElementById('pinset'),v=document.getElementById('pivid'),im=document.getElementById('piimg'),w=document.getElementById('piwav');
  if(!b)return;
  b.style.display='block';b.classList.toggle('spk',!!o.speaking);
  document.getElementById('pispk').textContent=(o.speakerName||'Interlocuteur').slice(0,18);
  w.style.display=o.speaking?'flex':'none';
  if(o.videoUrl){
im.style.display='none';v.style.display='block';
if(v.dataset.src!==o.videoUrl){v.dataset.src=o.videoUrl;v.src=o.videoUrl;}
document.getElementById('pimod').textContent=o.speaking?'VIDÉO':'PAUSE';
if(o.speaking)v.play().catch(()=>{});else v.pause();
  }else{
v.pause();v.style.display='none';im.style.display='block';
const u=o.portraitUrl||(o.charCfg?renderCharacterToDataUrl(o.charCfg,ART_STYLE):'');
if(u)im.src=u;
document.getElementById('pimod').textContent=o.portraitUrl?'PORTRAIT':'LIVE';
  }
}
function hideInset(){const b=document.getElementById('pinset'),v=document.getElementById('pivid');if(v)try{v.pause();}catch(e){}if(b){b.style.display='none';b.classList.remove('spk');}}
function skipCut(force){
  if(cutTmr){clearTimeout(cutTmr);cutTmr=null;}
  const ov=document.getElementById('cutov'),v=document.getElementById('cutv');
  if(v)try{v.pause();v.onended=null;v.onerror=null;}catch(e){}
  if(ov)ov.style.display='none';
  if(S?.ch){
    if(!force&&S.ch.cut.skippable===false)return;
    S.ch.skipped=true;
    if(S.ch.cancel){const f=S.ch.cancel;S.ch.cancel=null;f();}
    skipSp();hideInset();
    S.hero.w=false;S.hero.cb=null;
    Object.values(S.npcPos||{}).forEach(p=>{p.w=false;p.cb=null;});
    S.chFade=null;S.fade=0;
    return;
  }
  if(S)S.cut=false;
  const r=cutRes;cutRes=null;if(r)r();
}
function playCut(o){
  return new Promise(res=>{
skipCut(true);cutRes=res;if(S)S.cut=true;clsCoin();clsChest();hideInset();
const ov=document.getElementById('cutov'),v=document.getElementById('cutv'),sb=document.getElementById('cutsb'),st=document.getElementById('cutst');
ov.style.display='flex';document.getElementById('cuts').textContent=o.text||'';
const showSb=()=>{
  v.style.display='none';sb.style.display='flex';
  document.getElementById('cutb').textContent='🎬 CUT-SCENE (STORYBOARD)';
  document.getElementById('cutt').textContent=o.title||'Cut-scene';
  document.getElementById('cutp').textContent=o.prompt?'Prompt : « '+o.prompt.slice(0,165)+' »':'';
  if(o.stillUrl){st.src=o.stillUrl;st.style.display='block';}else st.style.display='none';
  cutTmr=setTimeout(skipCut,Math.max(3200,Math.min(6200,((o.text||'').length+40)*52)));
};
if(o.url){
  sb.style.display='none';v.style.display='block';
  document.getElementById('cutb').textContent='🎬 CUT-SCENE VIDÉO'+(o.title?' · '+o.title.toUpperCase():'');
  v.src=o.url;v.currentTime=0;v.onended=skipCut;v.onerror=showSb;v.play().catch(showSb);
}else showSb();
  });
}
function getNpcPos(h){return S?.npcPos?.[h.id]||{x:h.x+h.w/2,y:h.y+h.h,f:h.facing||-1,w:false,wf:0,wt:0};}
function ensNpcPos(h){if(!S.npcPos)S.npcPos={};if(!S.npcPos[h.id])S.npcPos[h.id]={x:h.x+h.w/2,y:h.y+h.h,tx:h.x+h.w/2,ty:h.y+h.h,f:h.facing||-1,spd:1.65,w:false,wf:0,wt:0,cb:null};return S.npcPos[h.id];}
function walkNpc(id,x,y,spd){return new Promise(r=>{const sc=project.scenes.find(s=>s.id===S.sceneId),h=(sc?.hotspots||[]).find(z=>z.id===id);if(!h){r();return;}const p=ensNpcPos(h),tx=Math.max(10,Math.min(GAME_W-10,+x||p.x)),ty=Math.max(40,Math.min(GAME_H-4,+y||p.y));if(Math.hypot(tx-p.x,ty-p.y)<3){p.x=tx;p.y=ty;r();return;}p.tx=tx;p.ty=ty;p.spd=+spd||1.65;p.w=true;p.cb=r;});}
function appChStep(st){
  if(!S||!st)return;
  if(st.type==='set_flag'&&st.target)S.flags[st.target]=st.value!==false;
  else if(st.type==='give_item'&&st.target){if(!S.inv.includes(st.target)){S.inv.push(st.target);drawUI();}}
  else if(st.type==='set_visible'&&st.target)S.vis[st.target]=st.value!==false;
  else if(st.type==='face'){const f=st.dir==='left'?-1:1;if(!st.target||st.target==='__hero__')S.hero.f=f;else{const sc=project.scenes.find(s=>s.id===S.sceneId),h=(sc?.hotspots||[]).find(z=>z.id===st.target);if(h)ensNpcPos(h).f=f;}}
  else if(st.type==='move'){const sc=project.scenes.find(s=>s.id===S.sceneId);if(!st.target||st.target==='__hero__'){const cl=clampToWalkbox(+st.x||S.hero.x,+st.y||S.hero.y,sc?.walkbox);S.hero.x=S.hero.tx=cl.x;S.hero.y=S.hero.ty=cl.y;S.hero.w=false;}else{const h=(sc?.hotspots||[]).find(z=>z.id===st.target);if(h){const p=ensNpcPos(h);p.x=p.tx=+st.x||p.x;p.y=p.ty=+st.y||p.y;p.w=false;}}}
  else if(st.type==='change_scene'&&st.target){const ns=project.scenes.find(s=>s.id===st.target);if(ns){S.sceneId=ns.id;S.hero.x=S.hero.tx=st.x??ns.spawn?.x??160;S.hero.y=S.hero.ty=st.y??ns.spawn?.y??124;S.hero.w=false;S.npcPos={};S.hov=null;Sfx.transM(ns,700);updSent();}}
}
async function playChoreo(idOrObj){
  const cut=typeof idOrObj==='string'?(project.cutscenes||[]).find(c=>c.id===idOrObj):idOrObj;
  if(!S||!cut||!(cut.steps||[]).length)return;
  if(S.cut)skipCut(true);
  const pb=S.busy;S.busy=true;S.cut=true;clsCoin();clsChest();hideInset();
  if(IS_MI3)document.getElementById('hud').style.display='none';
  const hud=document.getElementById('chhud');if(hud){hud.style.display=cut.letterbox===false?'none':'flex';document.getElementById('chtit').textContent='🎭 '+(cut.name||'CINÉMATIQUE');document.getElementById('chskp').style.display=cut.skippable===false?'none':'inline-block';}
  const ch={cut,skipped:false,cancel:null};S.ch=ch;
  for(let i=0;i<cut.steps.length;i++){
    if(ch.skipped){for(let j=i;j<cut.steps.length;j++)appChStep(cut.steps[j]);break;}
    const st=cut.steps[i];ch.cancel=null;
    if(st.type==='move'){
      await new Promise(r=>{ch.cancel=()=>{S.hero.w=false;S.hero.cb=null;const p=S.npcPos?.[st.target];if(p){p.w=false;p.cb=null;}r();};(!st.target||st.target==='__hero__'?walkTo(+st.x||160,+st.y||124,+st.speed||1.65):walkNpc(st.target,+st.x||160,+st.y||124,+st.speed||1.65)).then(r);});
      if(ch.skipped)appChStep(st);
    }else if(st.type==='say'&&st.text){
      const sc=project.scenes.find(s=>s.id===S.sceneId);
      const isN=st.target==='__narrator__',isH=!st.target||st.target==='__hero__';
      const h=(!isN&&!isH)?(sc?.hotspots||[]).find(z=>z.id===st.target):null;
      const p=h?getNpcPos(h):null;
      await new Promise(r=>{ch.cancel=()=>{skipSp();r();};say(st.text,isN?GAME_W/2:(isH?S.hero.x:(p?.x||160)),isN?34:(isH?S.hero.y-34:Math.max(24,(p?.y||80)-36)),st.color||(isN?'#fde68a':(isH?(project.hero.speechColor||'#fff'):(h?.speechColor||'#ffcf6b'))),isH,st.voiceUrl).then(r);});
    }else if(st.type==='sfx')Sfx.play(st.value||'click');
    else if(st.type==='wait'||st.type==='anim'){await new Promise(r=>{const t=setTimeout(r,Math.max(50,+st.durationMs||600));ch.cancel=()=>{clearTimeout(t);r();};});}
    else if(st.type==='fade'){await new Promise(r=>{const f={col:st.color==='white'?'#ffffff':'#000000',fa:st.dir==='in'?1:0,ta:st.dir==='in'?0:1,a:st.dir==='in'?1:0,t0:Date.now(),dur:Math.max(80,+st.durationMs||600),r:()=>{if(f.ta<=0&&S.chFade===f)S.chFade=null;r();}};S.fade=0;S.chFade=f;ch.cancel=()=>{if(S.chFade===f)S.chFade=null;r();};});}
    else appChStep(st);
  }
  if(hud)hud.style.display='none';S.ch=null;S.cut=false;S.chFade=null;S.busy=pb;
  if(IS_MI3&&!S.dlg)document.getElementById('hud').style.display='flex';updSent();
}
async function trigChoreo(sid){
  let played=false;
  for(const c of(project.cutscenes||[])){if(!c.triggerOnSceneEnter||c.sceneId!==sid)continue;if(c.once&&S.seenCh[c.id])continue;if(c.condFlag&&!chk(c.condFlag))continue;S.seenCh[c.id]=true;played=true;await playChoreo(c);}
  return played;
}
function vLbl(id){return project.verbs.find(v=>v.id===id)?.label||id;}
function chk(cf){if(!cf)return true;return cf.startsWith('!')?!S.flags[cf.slice(1)]:!!S.flags[cf];}
function resHand(hs){for(const v of['open','pick','use','push','pull','close']){if((hs.interactions||[]).some(r=>r.verb===v&&!r.itemId&&chk(r.condFlag)))return v;}return hs.type==='exit'?'open':'use';}
function resItemV(hs,iid){const rs=hs.interactions||[];if(rs.some(r=>r.verb==='give'&&r.itemId===iid&&chk(r.condFlag)))return'give';if(rs.some(r=>r.verb==='use'&&r.itemId===iid&&chk(r.condFlag)))return'use';return hs.type==='npc'?'give':'use';}
function initGame(){
  skipCut(true);hideInset();
  const sc=project.scenes.find(s=>s.id===project.meta.startSceneId)||project.scenes[0];
  S={sceneId:sc.id,flags:JSON.parse(JSON.stringify(project.flags||{})),inv:project.items.filter(i=>i.startOwned).map(i=>i.id),vis:{},hero:{x:sc.spawn?.x??160,y:sc.spawn?.y??124,tx:sc.spawn?.x??160,ty:sc.spawn?.y??124,f:1,yaw:0.45,spd:1.65,w:false,wf:0,wt:0,cb:null},verb:null,item:null,hov:null,hovI:null,sp:null,busy:false,fade:1,chFade:null,dlg:false,coin:null,chest:false,cut:false,ch:null,seenCuts:{},seenCh:{},npcPos:{}};
  project.scenes.forEach(s=>s.hotspots.forEach(h=>S.vis[h.id]=h.visible!==false));
  document.getElementById('hud').style.display=IS_MI3?'flex':'none';
  document.getElementById('classic').style.display=IS_MI3?'none':'block';
  if(IS_TWP){const st=document.getElementById('sent'),ui=document.getElementById('ui');if(st){st.style.background='#04080e';st.style.color='#67f0ff';st.style.borderColor='#1c4a5e';}if(ui)ui.style.background='#060a10';}
  document.getElementById('vic').style.display='none';
  document.getElementById('mdlg').style.display='none';
  clsCoin();clsChest();drawUI();Sfx.stopV();Sfx.transM(sc,250);
  if(sc.introCutsceneUrl){S.seenCuts[sc.id]=true;S.busy=true;playCut({url:sc.introCutsceneUrl,title:sc.name,text:project.meta.introLine||sc.happyDescription||'',prompt:sc.videoPrompt||sc.imagePrompt||'',stillUrl:sc.bgDataUrl||''}).then(()=>{if(S)S.busy=false;trigChoreo(sc.id);});}
  else trigChoreo(sc.id).then(p=>{if(!p&&project.meta.introLine)say(project.meta.introLine,S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);});
}
function say(txt,x,y,col,isH,vu){return new Promise(r=>{const hasV=!!(vu&&Sfx.isV());if(hasV)Sfx.playV(vu,()=>{if(S?.sp&&S.sp.r===r)skipSp();});else Sfx.play('blip');S.sp={text:txt,x:Math.max(46,Math.min(GAME_W-46,x)),y:Math.max(24,Math.min(GAME_H-22,y)),color:col,isHero:isH,exp:Date.now()+Math.max(hasV?2400:1800,Math.min(hasV?9000:5200,txt.length*58)),r};});}
function skipSp(){Sfx.stopV();if(S?.sp){const r=S.sp.r;S.sp=null;r();}}
function walkTo(x,y,spd){return new Promise(r=>{const sc=project.scenes.find(s=>s.id===S.sceneId);const cl=clampToWalkbox(x,y,sc?.walkbox);if(Math.hypot(cl.x-S.hero.x,cl.y-S.hero.y)<4){r();return;}S.hero.tx=cl.x;S.hero.ty=cl.y;S.hero.spd=+spd||1.65;S.hero.w=true;S.hero.cb=r;});}
function clrHeld(){S.item=null;S.verb=null;drawUI();}
function openCoin(kind,t,cx,cy){Sfx.play('coin');const r=document.getElementById('stage').getBoundingClientRect();const x=Math.max(82,Math.min(r.width-82,cx-r.left)),y=Math.max(78,Math.min(r.height-96,cy-r.top));S.coin={kind,target:t};const m=document.getElementById('coin');m.style.left=x+'px';m.style.top=y+'px';m.style.display='block';document.getElementById('cback').style.display='block';document.getElementById('clbl').textContent=t.name;}
function hovCoin(a){if(!S.coin)return;const{kind,target}=S.coin;let tx=target.name;if(kind==='item'){tx=a==='look'?'Examiner '+target.name:a==='talk'?'Goûter '+target.name:a==='hand'?'Prendre '+target.name:target.name;}else if(a==='look')tx=vLbl('look')+' '+target.name;else if(a==='talk')tx=(target.type==='npc'?vLbl('talk'):'Goûter / Parler à')+' '+target.name;else if(a==='hand')tx=vLbl(resHand(target))+' '+target.name;document.getElementById('clbl').textContent=tx;}
function clsCoin(){if(S)S.coin=null;document.getElementById('coin').style.display='none';document.getElementById('cback').style.display='none';}
function pickCoin(a,e){if(e)e.stopPropagation();if(!S?.coin)return;const{kind,target}=S.coin;clsCoin();if(kind==='item'){clsChest();if(a==='look')say(target.description||target.name,S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);else if(a==='talk')say('Je ne vais pas mâcher '+target.name+' !',S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);else{S.item=target.id;S.verb='use';drawUI();}return;}act(target,a==='look'?'look':a==='talk'?'talk':resHand(target),'');}
function togChest(){if(S.dlg||S.busy||S.cut)return;if(S.chest)clsChest();else{clsCoin();Sfx.play('door');S.chest=true;document.getElementById('chestbg').style.display='flex';drawUI();}}
function clsChest(){if(S)S.chest=false;clsCoin();document.getElementById('chestbg').style.display='none';drawUI();}
function clkChestI(id){if(S.item&&S.item!==id){const a=S.item;clsChest();comb(a,id);return;}if(S.item===id){clsChest();return;}Sfx.play('click');S.item=id;S.verb='use';clsChest();}
function comb(a,b){const cb=(project.combinations||[]).find(c=>(c.itemA===a&&c.itemB===b)||(c.itemA===b&&c.itemB===a));S.verb=null;S.item=null;if(cb){Sfx.play('pickup');if(cb.consume)S.inv=S.inv.filter(x=>x!==a&&x!==b);if(cb.resultItem&&!S.inv.includes(cb.resultItem))S.inv.push(cb.resultItem);if(cb.flag)S.flags[cb.flag]=true;drawUI();say(cb.reply||'Bien joué !',S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);}else{Sfx.play('error');drawUI();say('Impossible de combiner ces objets.',S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);}}
function updSent(){const it=project.items.find(x=>x.id===S.item),hh=S.hov;const cap=document.getElementById('cap');if(cap){if(S.dlg||S.chest||S.coin)cap.textContent='';else if(it)cap.textContent=hh?vLbl(resItemV(hh,it.id))+' '+it.name+(resItemV(hh,it.id)==='give'?' à ':' avec ')+hh.name:'Utiliser '+it.name+' avec...';else cap.textContent=hh?(hh.type==='exit'?'➜ '+hh.name:hh.name):'';}const v=project.verbs.find(x=>x.id===S.verb),hi=project.items.find(x=>x.id===S.hovI);let tx=!v?(hh?'Aller vers '+hh.name:hi?'Examiner '+hi.name:'Aller vers...'):(v.label+(it?' '+it.name+(v.id==='give'?' à':' avec'):'')+(hh?' '+hh.name:(hi&&hi.id!==S.item?' '+hi.name:'')));document.getElementById('sent').textContent=tx;}
function drawUI(){
  document.getElementById('ccnt').textContent=S.inv.length;
  const itObj=S.item?project.items.find(i=>i.id===S.item):null;
  document.getElementById('held').style.display=(IS_MI3&&itObj)?'flex':'none';
  document.getElementById('curimg').style.display=(IS_MI3&&itObj&&!S.chest)?'flex':'none';
  if(itObj){const u=renderItemIconDataUrl(itObj.icon,itObj.customIcon);document.getElementById('himg').src=u;document.getElementById('cimg').src=u;document.getElementById('htxt').textContent='En main : '+itObj.name;}
  document.getElementById('cgrid').innerHTML=S.inv.length?S.inv.map(id=>{const it=project.items.find(i=>i.id===id);if(!it)return'';return'<div class="cslot '+(S.item===id?'on':'')+'" onclick="clkChestI(\\''+id+'\\')" oncontextmenu="event.preventDefault();event.stopPropagation();openCoin(\\'item\\',project.items.find(i=>i.id===\\''+id+'\\'),event.clientX,event.clientY)"><button class="scoin" onclick="event.stopPropagation();openCoin(\\'item\\',project.items.find(i=>i.id===\\''+id+'\\'),event.clientX,event.clientY)">🪙</button><img src="'+renderItemIconDataUrl(it.icon,it.customIcon)+'"/><span>'+it.name+'</span></div>';}).join(''):'<div style="grid-column:1/-1;text-align:center;padding:24px;color:#a3835c;font-size:12px">Coffre vide</div>';
  document.getElementById('verbs').innerHTML=project.verbs.map(v=>'<button class="vbtn '+(S.verb===v.id?'on':'')+'" onclick="selV(\\''+v.id+'\\')">'+v.label+'</button>').join('');
  document.getElementById('inv').innerHTML=S.inv.map(id=>{const it=project.items.find(i=>i.id===id);if(!it)return'';return'<button class="ibtn '+(S.item===id?'on':'')+'" onclick="clkI(\\''+id+'\\')" onmouseenter="S.hovI=\\''+id+'\\';updSent()" onmouseleave="S.hovI=null;updSent()"><img src="'+renderItemIconDataUrl(it.icon,it.customIcon)+'"/><span>'+it.name+'</span></button>';}).join('');
  updSent();
}
function selV(id){if(S.dlg||S.cut)return;Sfx.play('click');S.verb=S.verb===id?null:id;S.item=null;drawUI();}
function clkI(id){if(S.busy||S.dlg||S.cut)return;const it=project.items.find(i=>i.id===id);if(!it)return;if(S.verb==='look'){S.verb=null;drawUI();say(it.description||it.name,S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);return;}if(S.item&&S.item!==id){comb(S.item,id);return;}Sfx.play('click');if(S.verb!=='use'&&S.verb!=='give')S.verb='use';S.item=id;drawUI();}
async function runDlg(dlg,hs){
  S.dlg=true;clsCoin();clsChest();document.getElementById('hud').style.display='none';const box=document.getElementById('mdlg');box.style.display='block';document.getElementById('mspk').textContent='💬 '+(dlg.speakerName||dlg.name);
  const nx=hs?hs.x+hs.w/2:160,ny=hs?Math.max(24,hs.y-6):50,nc=dlg.speakerColor||'#ffcf6b';
  const npcMedia={speakerName:dlg.speakerName||hs?.name||'PNJ',videoUrl:dlg.videoUrl||hs?.videoUrl||'',portraitUrl:dlg.portraitUrl||hs?.happyPortraitUrl||hs?.spriteDataUrl||'',charCfg:hs?resolveNpcCharCfg(hs.npcPreset||'captain',hs.charConfig):null};
  const heroMedia={speakerName:project.hero?.name||'Héros',videoUrl:project.hero?.videoUrl||'',portraitUrl:project.hero?.portraitUrl||'',charCfg:resolveHeroCharCfg(project.hero)};
  let nid=dlg.startNodeId||dlg.nodes[0]?.id;
  while(nid&&nid!=='END'){
const n=dlg.nodes.find(x=>x.id===nid);if(!n)break;
if(n.npcText){showInset({...npcMedia,speaking:true});await say(n.npcText,nx,ny,nc,false,n.npcVoiceUrl);}
showInset({...npcMedia,speaking:false});
const av=(n.choices||[]).filter(c=>(!c.condFlag||chk(c.condFlag))&&(!c.condItem||S.inv.includes(c.condItem)));
if(!av.length)break;
const ch=await new Promise(res=>{const mch=document.getElementById('mch');mch.innerHTML=av.map((c,i)=>'<button data-i="'+i+'">▸ '+c.text+'</button>').join('');mch.querySelectorAll('button').forEach(b=>b.onclick=()=>{mch.innerHTML='';res(av[+b.dataset.i]);});});
showInset({...heroMedia,speaking:true});
await say(ch.text,S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true,ch.heroVoiceUrl);
if(ch.setFlag)S.flags[ch.setFlag]=true;
if(ch.removeItem)S.inv=S.inv.filter(x=>x!==ch.removeItem);
if(ch.giveItem&&!S.inv.includes(ch.giveItem)){Sfx.play('pickup');S.inv.push(ch.giveItem);}
if(ch.npcReply){showInset({...npcMedia,speaking:true});await say(ch.npcReply,nx,ny,nc,false,ch.npcVoiceUrl);}
nid=ch.nextNodeId||'END';
  }
  hideInset();S.dlg=false;box.style.display='none';if(IS_MI3)document.getElementById('hud').style.display='flex';drawUI();
}
async function act(hs,vId,iId){
  S.busy=true;S.verb=null;S.item=null;drawUI();
  if(hs.walkTo)await walkTo(hs.walkTo.x,hs.walkTo.y);
  S.hero.f=(hs.x+hs.w/2)>=S.hero.x?1:-1;
  let m=(hs.interactions||[]).find(r=>r.verb===vId&&(r.itemId||'')===(iId||'')&&chk(r.condFlag));
  if(!m&&iId){const alt=vId==='give'?'use':'give';m=(hs.interactions||[]).find(r=>r.verb===alt&&r.itemId===iId&&chk(r.condFlag));}
  if(!m){Sfx.play('error');const vd=project.verbs.find(v=>v.id===vId);await say(iId?'Ça ne marche pas ensemble.':(vd?.defaultReply||'Impossible.'),S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true);S.busy=false;return;}
  if(!(m.actions||[]).some(a=>a.type==='sfx')&&hs.interactionSfx!=='none'){let auto=(hs.interactionSfx&&hs.interactionSfx!=='auto')?hs.interactionSfx:'';if(!auto){if(vId==='pickup')auto='pickup';else if(vId==='open')auto=hs.type==='exit'?'door':'chest_open';else if(vId==='use')auto=iId?'unlock':'click';else if(vId==='give')auto='coin';else if(vId==='push'||vId==='pull')auto='door';}if(auto)Sfx.play(auto);}
  for(const a of (m.actions||[])){
if(a.type==='say_hero'&&a.text)await say(a.text,S.hero.x,S.hero.y-34,project.hero.speechColor||'#fff',true,a.voiceUrl);
else if(a.type==='say_npc'&&a.text){
  const d=hs.dialogueId?(project.dialogues||[]).find(x=>x.id===hs.dialogueId):null;
  showInset({speakerName:d?.speakerName||hs.name,videoUrl:d?.videoUrl||hs.videoUrl||'',portraitUrl:d?.portraitUrl||hs.happyPortraitUrl||hs.spriteDataUrl||'',charCfg:resolveNpcCharCfg(hs.npcPreset||'captain',hs.charConfig),speaking:true});
  await say(a.text,hs.x+hs.w/2,Math.max(24,hs.y-6),hs.speechColor||'#ffcf6b',false,a.voiceUrl);
  hideInset();
}
else if(a.type==='play_choreo'&&a.target)await playChoreo(a.target);
else if(a.type==='play_cutscene'){
  const sc=project.scenes.find(s=>s.id===S.sceneId);
  await playCut({url:a.videoUrl||'',title:a.title||sc?.name||'Cut-scene',text:a.text||'',prompt:a.prompt||sc?.videoPrompt||sc?.imagePrompt||'',stillUrl:sc?.bgDataUrl||''});
}
else if(a.type==='give_item'&&a.target){if(!S.inv.includes(a.target)){S.inv.push(a.target);drawUI();}}
else if(a.type==='remove_item'&&a.target){S.inv=S.inv.filter(x=>x!==a.target);drawUI();}
else if(a.type==='set_flag'&&a.target)S.flags[a.target]=a.value!==false;
else if(a.type==='set_visible'&&a.target)S.vis[a.target]=a.value!==false;
else if(a.type==='sfx')Sfx.play(a.value||'click');
else if(a.type==='change_scene'&&a.target){const ns=project.scenes.find(s=>s.id===a.target);if(ns){S.sceneId=ns.id;S.hero.x=a.x??ns.spawn?.x??160;S.hero.y=a.y??ns.spawn?.y??124;S.hero.tx=S.hero.x;S.hero.ty=S.hero.y;S.npcPos={};S.fade=1;S.hov=null;Sfx.transM(ns,700);updSent();if(ns.introCutsceneUrl&&!S.seenCuts[ns.id]){S.seenCuts[ns.id]=true;await playCut({url:ns.introCutsceneUrl,title:ns.name,text:ns.happyDescription||'',prompt:ns.videoPrompt||ns.imagePrompt||'',stillUrl:ns.bgDataUrl||''});}await trigChoreo(ns.id);}}
else if(a.type==='dialogue'&&a.target){const d=project.dialogues.find(x=>x.id===a.target);if(d)await runDlg(d,hs);}
else if(a.type==='victory'){document.getElementById('vt').textContent=a.title||'Victoire !';document.getElementById('vp').textContent=a.text||'';document.getElementById('vic').style.display='flex';break;}
  }
  S.busy=false;
}
const stg=document.getElementById('stage'),cv=document.getElementById('c'),cx=cv.getContext('2d');
if(ART_STYLE!=='retro_pixel')cv.style.imageRendering='auto';
function gp(e){const r=cv.getBoundingClientRect();return{x:Math.round((e.clientX-r.left)*(GAME_W/r.width)),y:Math.round((e.clientY-r.top)*(GAME_H/r.height))};}
stg.onmousemove=e=>{if(S?.item&&IS_MI3&&!S.chest){const r=stg.getBoundingClientRect(),ci=document.getElementById('curimg');ci.style.left=(e.clientX-r.left)+'px';ci.style.top=(e.clientY-r.top)+'px';}};
cv.onmousemove=e=>{if(S.chest||S.coin||S.cut)return;const sc=project.scenes.find(s=>s.id===S.sceneId);const p=gp(e);let f=null;for(let i=sc.hotspots.length-1;i>=0;i--){const h=sc.hotspots[i];if(S.vis[h.id]!==false&&p.x>=h.x&&p.x<=h.x+h.w&&p.y>=h.y&&p.y<=h.y+h.h){f=h;break;}}S.hov=f;updSent();};
cv.oncontextmenu=e=>{e.preventDefault();if(S.sp){skipSp();return;}if(S.cut){if(!S.ch)skipCut();return;}if(S.dlg)return;if(IS_MI3){if(S.coin){clsCoin();return;}if(S.item){clrHeld();return;}if(!S.busy)togChest();return;}if(S.busy||!S.hov)return;act(S.hov,S.hov.type==='npc'?'talk':S.hov.type==='exit'?'open':'look','');};
cv.onmousedown=e=>{if(e.button!==0)return;if(S.sp){skipSp();return;}if(S.cut){if(!S.ch)skipCut();return;}if(S.busy||S.dlg||S.chest)return;const p=gp(e);if(IS_MI3){if(S.coin){clsCoin();return;}if(S.item){if(S.hov)act(S.hov,resItemV(S.hov,S.item),S.item);else walkTo(p.x,p.y);return;}if(S.hov&&S.hov.type==='exit'){clearTimeout(extTmr);let op=false;const tx=e.clientX,ty=e.clientY,hs=S.hov;extTmr=setTimeout(()=>{op=true;openCoin('hotspot',hs,tx,ty);},220);const up=()=>{clearTimeout(extTmr);window.removeEventListener('mouseup',up);if(!op&&!S.coin&&!S.busy)act(hs,resHand(hs),'');};window.addEventListener('mouseup',up);return;}if(S.hov){openCoin('hotspot',S.hov,e.clientX,e.clientY);return;}walkTo(p.x,p.y);return;}if(S.hov&&(S.verb||S.hov.type==='exit')){act(S.hov,S.verb||'open',S.item||'');return;}if(S.hov){walkTo(S.hov.walkTo?.x??p.x,S.hov.walkTo?.y??p.y);return;}S.verb=null;S.item=null;drawUI();walkTo(p.x,p.y);};
window.onkeydown=e=>{if(e.key==='Escape'){if(S.cut)skipCut();else if(S.coin)clsCoin();else if(S.chest)clsChest();else if(S.item)clrHeld();}else if((e.key==='i'||e.key==='I')&&IS_MI3&&!S.dlg&&!S.busy&&!S.cut)togChest();};
function loop(){
  const mult=syncCanvasResolution(cv,GAME_W,GAME_H,ART_STYLE);
  cx.imageSmoothingEnabled=ART_STYLE!=='retro_pixel';const now=Date.now(),sc=project.scenes.find(s=>s.id===S.sceneId);
  if(S.hero.w){const dx=S.hero.tx-S.hero.x,dy=S.hero.ty-S.hero.y,d=Math.hypot(dx,dy),sp=S.hero.spd||1.65;if(d<=sp){S.hero.x=S.hero.tx;S.hero.y=S.hero.ty;S.hero.w=false;S.hero.wf=0;S.hero.spd=1.65;const cb=S.hero.cb;S.hero.cb=null;if(cb)cb();}else{S.hero.x+=dx/d*sp;S.hero.y+=dy/d*sp;if(Math.abs(dx)>.2)S.hero.f=dx>=0?1:-1;let df=Math.atan2(dx,dy)-(S.hero.yaw||0);while(df>Math.PI)df-=Math.PI*2;while(df<-Math.PI)df+=Math.PI*2;S.hero.yaw=(S.hero.yaw||0)+df*0.22;if(++S.hero.wt%6===0){S.hero.wf++;Sfx.step(resolveSceneFootstepSurface(sc),false);}}}
  Object.values(S.npcPos||{}).forEach(p=>{if(!p.w)return;const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),sp=p.spd||1.65;if(d<=sp){p.x=p.tx;p.y=p.ty;p.w=false;p.wf=0;const cb=p.cb;p.cb=null;if(cb)cb();}else{p.x+=dx/d*sp;p.y+=dy/d*sp;if(Math.abs(dx)>.2)p.f=dx>=0?1:-1;if(++p.wt%6===0){p.wf++;Sfx.step(resolveSceneFootstepSurface(sc),true);}}});
  if(S.sp&&now>=S.sp.exp)skipSp();
  cx.save();cx.scale(mult,mult);
  if(ART_STYLE==='webgl_pbr'){
const ugl=HM_WEBGL.ok,ch=[];
sc.hotspots.forEach(h=>{if(S.vis[h.id]===false)return;if(h.type==='npc'&&!h.spriteDataUrl){const np=getNpcPos(h);ch.push({x:np.x,y:np.y,scale:calcScaleForY(np.y,sc),yaw:Math.atan2(S.hero.x-np.x,Math.max(12,S.hero.y-np.y+26)),walkFrame:np.w?Math.max(1,np.wf):0,talking:S.sp&&!S.sp.isHero,cfg:resolveNpcCharCfg(h.npcPreset||'captain',h.charConfig)});}});
ch.push({x:S.hero.x,y:S.hero.y,scale:calcScaleForY(S.hero.y,sc),yaw:S.hero.yaw,walkFrame:S.hero.wf,talking:S.sp&&S.sp.isHero,cfg:resolveHeroCharCfg(project.hero)});
if(sc.bgPreset==='custom'&&sc.bgDataUrl){drawSceneBackground(cx,sc,now,'grim_25d');if(ugl){const glCv=HM_WEBGL.renderCharactersOverlay(ch,now,cv.width,cv.height,GAME_W,GAME_H,sc.happyLightMood||'desert');if(glCv)cx.drawImage(glCv,0,0,GAME_W,GAME_H);}else HM_SOFT3D.renderCharactersOverlay(cx,ch,now,GAME_W,GAME_H,sc.happyLightMood||'desert');}
else{if(ugl){const glCv=HM_WEBGL.renderScene(sc.bgPreset||'dock',ch,now,cv.width,cv.height,GAME_W,GAME_H);if(glCv)cx.drawImage(glCv,0,0,GAME_W,GAME_H);}else HM_SOFT3D.renderScene(cx,sc.bgPreset||'dock',ch,now,GAME_W,GAME_H);}
sc.hotspots.forEach(h=>{if(S.vis[h.id]===false)return;if(h.spriteDataUrl){const im=getCachedImage(h.spriteDataUrl);if(im&&im.complete)cx.drawImage(im,h.x,h.y,h.w,h.h);}else if(h.type!=='npc'&&h.iconSprite){const im=getCachedImage(renderItemIconDataUrl(h.iconSprite));if(im&&im.complete)cx.drawImage(im,h.x,h.y,h.w,h.h);}});
  }else{
drawSceneBackground(cx,sc,now,ART_STYLE);
const dr=[];
sc.hotspots.forEach(h=>{if(S.vis[h.id]===false)return;if(h.type==='npc'){const np=getNpcPos(h);dr.push({y:np.y,fn:()=>drawNpcSprite(cx,np.x,np.y,calcScaleForY(np.y,sc),h.npcPreset||'captain',np.f,now,S.sp&&!S.sp.isHero,h.spriteDataUrl,h.charConfig,ART_STYLE,(ART_STYLE==='grim_25d'||ART_STYLE==='webgl_pbr')?Math.atan2(S.hero.x-np.x,Math.max(12,S.hero.y-np.y+26)):undefined,sc.bgPreset,h.spriteAnim,null,np.w?Math.max(1,np.wf):0)});}else if(h.spriteDataUrl)dr.push({y:h.y+h.h,fn:()=>{const im=getCachedImage(h.spriteDataUrl);if(im&&im.complete)cx.drawImage(im,h.x,h.y,h.w,h.h);}});else if(h.iconSprite)dr.push({y:h.y+h.h,fn:()=>{const im=getCachedImage(renderItemIconDataUrl(h.iconSprite));if(im&&im.complete)cx.drawImage(im,h.x,h.y,h.w,h.h);}});});
dr.push({y:S.hero.y,fn:()=>drawHeroSprite(cx,S.hero.x,S.hero.y,calcScaleForY(S.hero.y,sc),S.hero.f,S.hero.wf,S.sp&&S.sp.isHero,project.hero,ART_STYLE,S.hero.yaw,sc.bgPreset)});
dr.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
  }
  if(S.hov&&!S.dlg&&!S.chest&&!S.cut){cx.strokeStyle='rgba(255,226,122,0.5)';cx.lineWidth=1;cx.strokeRect(S.hov.x+.5,S.hov.y+.5,S.hov.w-1,S.hov.h-1);}
  if(S.sp)drawSpeechText(cx,S.sp,ART_STYLE);
  if(S.chFade){const f=S.chFade,t=Math.min(1,Math.max(0,(now-f.t0)/Math.max(1,f.dur)));f.a=f.fa+(f.ta-f.fa)*t;if(f.a>.005){cx.save();cx.globalAlpha=f.a;cx.fillStyle=f.col;cx.fillRect(0,0,GAME_W,GAME_H);cx.restore();}if(t>=1&&f.r){const d=f.r;f.r=null;d();}}
  else if(S.fade>0){cx.fillStyle='rgba(0,0,0,'+S.fade.toFixed(2)+')';cx.fillRect(0,0,GAME_W,GAME_H);S.fade=Math.max(0,S.fade-.06);}
  cx.restore();
  requestAnimationFrame(loop);
}
initGame();loop();
<\/script>
</body>
</html>`;

  const blob = new Blob([standalone], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${slug}.html`;
  a.click();
  showToast(`Jeu autonome « ${slug}.html » exporté !`);
}

function exportTauriPackageConfig() {
  const slug = (project.meta.title || 'mon_jeu_point_and_click').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'happymonkey-game';
  const conf = {
    $schema: 'https://schema.tauri.app/config/2',
    productName: project.meta.title || 'HappyMonkey Game',
    version: '1.0.0',
    identifier: `com.happymonkey.${slug.replace(/[^a-z0-9]/g, '') || 'game'}`,
    build: {
      frontendDist: './dist'
    },
    app: {
      windows: [{
        title: project.meta.title || 'HappyMonkey Game',
        width: 1280,
        height: 740,
        resizable: true,
        fullscreen: false
      }],
      security: { csp: null }
    },
    bundle: {
      active: true,
      targets: 'all'
    }
  };
  const blob = new Blob([JSON.stringify(conf, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'tauri.conf.json';
  a.click();
  showToast('📦 Configuration « tauri.conf.json » exportée !');
}
