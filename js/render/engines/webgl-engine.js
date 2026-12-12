/**
 * HappyMonkey — Moteur WebGL PBR 3D temps réel et chargeur .GLB (glTF 2.0).
 * Fichier : js/render/engines/webgl-engine.js
 */

// =========================================================================
// HAPPYMONKEY REAL-TIME WEBGL PBR 3D ENGINE + NATIVE .GLB (glTF 2.0) LOADER
// 100% Self-Contained, Zero CDN Dependencies, Offline & Artifact Compatible
// =========================================================================
function createHappyMonkeyWebGLEngine() {
  const state = {
    ok: false,
    error: '',
    renderer: '',
    contextKind: '',
    camSmoothX: 0,
    camSmoothZ: 0,
    canvas: null,
    gl: null,
    prog: null,
    glowProg: null,
    loc: null,
    glowLoc: null,
    textures: {},
    meshes: {},
    rawMeshes: {},
    glbCache: new Map(),
    extUint: null
  };

  // ---- MATRIX4 & VECTOR MATH (COLUMN-MAJOR) ----
  function m4Ident() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }
  function m4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return o;
  }
  function m4Trans(x, y, z) {
    const m = m4Ident();
    m[12] = x; m[13] = y; m[14] = z;
    return m;
  }
  function m4Scale(x, y, z) {
    const m = m4Ident();
    m[0] = x; m[5] = y; m[10] = z;
    return m;
  }
  function m4RotX(a) {
    const m = m4Ident(), c = Math.cos(a), s = Math.sin(a);
    m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
    return m;
  }
  function m4RotY(a) {
    const m = m4Ident(), c = Math.cos(a), s = Math.sin(a);
    m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
    return m;
  }
  function m4RotZ(a) {
    const m = m4Ident(), c = Math.cos(a), s = Math.sin(a);
    m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
    return m;
  }
  function m4FromQuat(qx, qy, qz, qw) {
    const m = m4Ident();
    const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
    const xx = qx * x2, xy = qx * y2, xz = qx * z2;
    const yy = qy * y2, yz = qy * z2, zz = qz * z2;
    const wx = qw * x2, wy = qw * y2, wz = qw * z2;
    m[0] = 1 - (yy + zz); m[1] = xy + wz; m[2] = xz - wy;
    m[4] = xy - wz; m[5] = 1 - (xx + zz); m[6] = yz + wx;
    m[8] = xz + wy; m[9] = yz - wx; m[10] = 1 - (xx + yy);
    return m;
  }
  function m4TRS(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    let m = m4Trans(tx, ty, tz);
    if (ry) m = m4Mul(m, m4RotY(ry));
    if (rx) m = m4Mul(m, m4RotX(rx));
    if (rz) m = m4Mul(m, m4RotZ(rz));
    if (sx !== 1 || sy !== 1 || sz !== 1) m = m4Mul(m, m4Scale(sx, sy, sz));
    return m;
  }
  function m4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2), nf = 1 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f;
    m[10] = (far + near) * nf; m[11] = -1;
    m[14] = 2 * far * near * nf;
    return m;
  }
  function m4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let rl = Math.hypot(zx, zy, zz) || 1; zx /= rl; zy /= rl; zz /= rl;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    rl = Math.hypot(xx, xy, xz) || 1; xx /= rl; xy /= rl; xz /= rl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    m[15] = 1;
    return m;
  }
  function m4Invert(m) {
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return m4Ident();
    det = 1 / det;
    const out = new Float32Array(16);
    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  }
  function m4NormalMat3(m) {
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    const out = new Float32Array(9);
    if (!det) { out[0] = out[4] = out[8] = 1; return out; }
    det = 1 / det;
    out[0] = b01 * det;
    out[1] = (-a22 * a01 + a02 * a21) * det;
    out[2] = (a12 * a01 - a02 * a11) * det;
    out[3] = b11 * det;
    out[4] = (a22 * a00 - a02 * a20) * det;
    out[5] = (-a12 * a00 + a02 * a10) * det;
    out[6] = b21 * det;
    out[7] = (-a21 * a00 + a01 * a20) * det;
    out[8] = (a11 * a00 - a01 * a10) * det;
    return out;
  }
  function hexToVec3(hex) {
    const s = (hex || '#888888').replace('#', '');
    const n = parseInt(s.length === 3 ? s.split('').map(ch => ch + ch).join('') : s, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function mixVec3(a, b, f) {
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  // ---- SHADER SOURCES (WEBGL 1 GLSL ES 1.00 — COOK-TORRANCE PBR) ----
  const PBR_VS = `
    precision highp float;
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUV;
    attribute vec3 aCol;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    uniform mat3 uNormalMat;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUV;
    varying vec3 vColor;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(uNormalMat * aNorm);
      vUV = aUV;
      vColor = aCol;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `;

  const PBR_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUV;
    varying vec3 vColor;

    uniform vec3 uCamPos;
    uniform vec4 uBaseColor;
    uniform vec4 uPbr;        // x: metallic, y: roughness, z: bumpStr, w: sss
    uniform vec3 uEmissive;
    uniform vec4 uTexParams;  // x: useTex, y: uvScaleX, z: uvScaleY, w: receiveShadows
    uniform vec4 uFog;        // xyz: fogColor, w: fogDensity
    uniform vec3 uAmbTop;
    uniform vec3 uAmbBot;
    uniform vec3 uSunDir;
    uniform vec3 uSunCol;
    uniform vec3 uPtPos[4];
    uniform vec3 uPtCol[4];
    uniform float uPtRad[4];
    uniform vec4 uCharShadow[4]; // x, z, radius, active
    uniform float uClipY;
    uniform float uReflFade;
    uniform sampler2D uTex;

    const float PI = 3.14159265;

    float distGGX(vec3 N, vec3 H, float r) {
      float a = r * r;
      float a2 = a * a;
      float ndh = max(dot(N, H), 0.0);
      float denom = ndh * ndh * (a2 - 1.0) + 1.0;
      return a2 / (PI * denom * denom + 0.0001);
    }
    float geomSchlick(float ndv, float r) {
      float k = (r + 1.0) * (r + 1.0) * 0.125;
      return ndv / (ndv * (1.0 - k) + k + 0.0001);
    }
    vec3 fresnelSchlick(float cosT, vec3 F0) {
      float f = clamp(1.0 - cosT, 0.0, 1.0);
      float f2 = f * f;
      return F0 + (1.0 - F0) * (f2 * f2 * f);
    }
    vec3 evalLight(vec3 N, vec3 V, vec3 L, vec3 rad, vec3 albedo, float met, float rough, vec3 F0, float sss) {
      vec3 H = normalize(L + V);
      float ndl = max(dot(N, L), 0.0);
      float ndv = max(dot(N, V), 0.001);
      float D = distGGX(N, H, rough);
      float G = geomSchlick(ndv, rough) * geomSchlick(ndl, rough);
      vec3 F = fresnelSchlick(max(dot(H, V), 0.0), F0);
      vec3 spec = (D * G * F) / (4.0 * ndv * ndl + 0.001);
      vec3 kD = (vec3(1.0) - F) * (1.0 - met);
      // Soft wrap + warm skin subsurface scatter near terminator (strict GLSL safe: no pow(neg))
      float rawDot = dot(N, L);
      float wrap = max(0.0, (rawDot + sss * 0.6) / (1.0 + sss * 0.6));
      float dS = (rawDot - 0.12) * 3.0;
      vec3 sssCol = vec3(1.0, 0.34, 0.18) * sss * exp(-(dS * dS)) * 0.45;
      return (kD * albedo / PI * (ndl + sss * wrap * 0.25) + spec * ndl + sssCol * albedo) * rad;
    }

    void main() {
      if (uClipY != 0.0 && vWorldPos.y * uClipY < -0.004) discard;

      vec2 uv = vUV * uTexParams.yz;
      vec4 texCol = uTexParams.x > 0.5 ? texture2D(uTex, uv) : vec4(1.0);
      vec3 albedo = pow(max(clamp(uBaseColor.rgb * vColor * texCol.rgb, 0.0, 1.0), vec3(0.0001)), vec3(2.2));
      float alpha = uBaseColor.a * texCol.a;

      vec3 N = normalize(vNormal);
      if (!gl_FrontFacing) N = -N;

      // Procedural tangent-space micro-bump from texture luminance (pure WebGL1!)
      if (uTexParams.x > 0.5 && uPbr.z > 0.001) {
        float eps = 0.0035;
        float hC = dot(texCol.rgb, vec3(0.299, 0.587, 0.114));
        float hR = dot(texture2D(uTex, uv + vec2(eps, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
        float hU = dot(texture2D(uTex, uv + vec2(0.0, eps)).rgb, vec3(0.299, 0.587, 0.114));
        vec3 upRef = abs(N.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        N = normalize(N + (T * (hC - hR) + B * (hC - hU)) * uPbr.z * 7.2);
      }

      vec3 V = normalize(uCamPos - vWorldPos);
      float met = clamp(uPbr.x, 0.0, 1.0);
      float rough = clamp(uPbr.y, 0.05, 1.0);
      float sss = uPbr.w;
      vec3 F0 = mix(vec3(0.04), albedo, met);

      // Analytical soft character contact AO + directional cast shadow on floor
      float floorShadow = 1.0;
      if (uTexParams.w > 0.5) {
        vec2 ldir = normalize(vec2(uSunDir.x, uSunDir.z) + vec2(0.0001));
        for (int i = 0; i < 4; i++) {
          if (uCharShadow[i].w > 0.5) {
            vec2 d = vWorldPos.xz - uCharShadow[i].xy;
            float rad = uCharShadow[i].z;
            float ao = smoothstep(rad * 0.15, rad * 0.95, length(d));
            // Cast ellipse stretched away from key light
            vec2 shifted = d + ldir * (rad * 0.95);
            float along = dot(shifted, ldir);
            float perp = length(shifted - ldir * along);
            float castD = length(vec2(along * 0.52, perp * 1.15));
            float csh = smoothstep(rad * 0.25, rad * 1.35, castD);
            floorShadow = min(floorShadow, mix(0.22, 1.0, min(ao, mix(0.42, 1.0, csh))));
          }
        }
        if (uTexParams.w > 1.5) {
          float sa = clamp((1.0 - floorShadow) * 0.80, 0.0, 0.74);
          if (sa < 0.01) discard;
          gl_FragColor = vec4(0.02, 0.01, 0.03, sa);
          return;
        }
      }

      // Directional Key Light
      vec3 Lo = evalLight(N, V, normalize(uSunDir), uSunCol, albedo, met, rough, F0, sss) * floorShadow;

      // 4 Real-Time Dynamic Point Lights (candles, neon, lamps, character lantern/follow-spot!)
      for (int i = 0; i < 4; i++) {
        float rad = uPtRad[i];
        if (rad > 0.01) {
          vec3 toL = uPtPos[i] - vWorldPos;
          float dist = length(toL);
          float att = clamp(1.0 - dist / rad, 0.0, 1.0);
          att = att * att / (1.0 + 0.13 * dist * dist);
          if (att > 0.001) {
            Lo += evalLight(N, V, toL / max(dist, 0.001), uPtCol[i] * att, albedo, met, rough, F0, sss);
          }
        }
      }

      // Hemisphere IBL Ambient + Specular Environment Reflection + Dramatic Rim Grazing
      float hemi = N.y * 0.5 + 0.5;
      vec3 ambCol = mix(uAmbBot, uAmbTop, hemi);
      vec3 R = reflect(-V, N);
      vec3 envSpec = mix(uAmbBot * 0.85, uAmbTop * 1.95 + uSunCol * 0.42, clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
      float ndv = max(dot(N, V), 0.0);
      float fEnv = clamp(1.0 - ndv, 0.0, 1.0);
      float fEnv2 = fEnv * fEnv;
      vec3 Fenv = F0 + (max(vec3(1.0 - rough), F0) - F0) * (fEnv2 * fEnv2 * fEnv);
      vec3 rimGlow = (uAmbTop * 1.2 + uSunCol * 0.35) * (fEnv2 * fEnv2) * (0.28 * (1.0 - rough * 0.4));
      vec3 ambient = (ambCol * albedo * (1.0 - met * 0.75) + envSpec * Fenv * (1.0 - rough * 0.68) + rimGlow) * mix(0.48, 1.0, floorShadow);

      vec3 col = ambient + Lo + (uTexParams.x > 0.5 ? uEmissive * texCol.rgb : uEmissive);

      // Reflection vertical attenuation fade (for glossy planar mirror pass)
      if (uReflFade > 0.5) {
        float rf = clamp(1.0 - abs(vWorldPos.y) * 0.22, 0.14, 1.0);
        col *= rf * 0.84;
      }

      // Exponential Atmospheric Depth Fog (strict GLSL safe when uFog.w == 0)
      if (uFog.w > 0.0001) {
        float camDist = length(uCamPos - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(max(camDist * uFog.w, 0.0001), 1.65));
        vec3 fogLin = pow(max(uFog.rgb, vec3(0.0001)), vec3(2.2));
        col = mix(col, fogLin, clamp(fogAmt, 0.0, 0.92));
      }

      // ACES Filmic Tone Mapping + Gamma Correction
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(max(clamp(col, 0.0, 1.0), vec3(0.0001)), vec3(1.0 / 2.2));
      gl_FragColor = vec4(col, alpha);
    }
  `;

  // Additive Volumetric Glow / Halo / Light Beam Shader
  const GLOW_VS = `
    precision highp float;
    attribute vec3 aPos;
    attribute vec2 aUV;
    uniform mat4 uMVP;
    varying vec2 vUV;
    void main() {
      vUV = aUV;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `;
  const GLOW_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
    varying vec2 vUV;
    uniform vec4 uColor;
    uniform float uMode; // 0: radial halo, 1: volumetric cone beam
    void main() {
      float a = 0.0;
      if (uMode < 0.5) {
        float d = length(vUV * 2.0 - 1.0);
        float base = clamp(1.0 - d, 0.0, 1.0);
        a = base > 0.0001 ? pow(base, 2.3) : 0.0;
      } else {
        float edge = clamp(1.0 - abs(vUV.x * 2.0 - 1.0), 0.0, 1.0);
        float vert = clamp(1.0 - vUV.y, 0.0, 1.0);
        a = (edge > 0.0001 && vert > 0.0001) ? (pow(edge, 1.6) * pow(vert, 1.35)) : 0.0;
      }
      gl_FragColor = vec4(uColor.rgb, uColor.a * a);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || 'unknown shader error';
      state.error = 'Shader ' + (type === gl.VERTEX_SHADER ? 'VS' : 'FS') + ': ' + log.slice(0, 120);
      console.error('HM_WEBGL shader error:', log);
      return null;
    }
    return sh;
  }
  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(p) || 'unknown link error';
      state.error = 'Program link: ' + log.slice(0, 120);
      console.error('HM_WEBGL link error:', log);
      return null;
    }
    return p;
  }

  // ---- PROCEDURAL HIGH-RES PBR TEXTURES ----
  function makeTextureFromCanvas(gl, cv, repeat = true) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    const isPOT = (cv.width & (cv.width - 1)) === 0 && (cv.height & (cv.height - 1)) === 0;
    if (isPOT && repeat) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  function buildProceduralTextures(gl) {
    function mkCv(w, h, fn) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      fn(c.getContext('2d'), w, h);
      return c;
    }
    // Deterministic pseudo-random for crisp repeatable textures
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    // 1. Polished Veined Black & Gold Art Déco Marble (Club Calavera floor)
    state.textures.marble = makeTextureFromCanvas(gl, mkCv(512, 512, (c, w, h) => {
      c.fillStyle = '#180a10'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 65; i++) {
        const x = rnd() * w, y = rnd() * h, r = 24 + rnd() * 75;
        const g = c.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, i % 3 === 0 ? 'rgba(62,28,36,0.28)' : 'rgba(26,12,20,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // Golden & cream marble veins
      for (let v = 0; v < 26; v++) {
        c.strokeStyle = v % 3 === 0 ? 'rgba(218,168,68,0.26)' : 'rgba(130,90,98,0.16)';
        c.lineWidth = 0.7 + rnd() * 1.6;
        c.beginPath();
        let px = rnd() * w, py = rnd() * h;
        c.moveTo(px, py);
        for (let s = 0; s < 14; s++) {
          px += (rnd() - 0.35) * 48; py += (rnd() - 0.35) * 48;
          c.lineTo(px, py);
        }
        c.stroke();
      }
      // Crisp golden brass marble tile inlay joints (2x2 tiles)
      c.strokeStyle = 'rgba(230,180,68,0.55)'; c.lineWidth = 3;
      c.strokeRect(1.5, 1.5, w - 3, h - 3);
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    }));

    // 2. Lacquered Mahogany Wood Grain
    state.textures.mahogany = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#3b1519'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        const v = Math.sin(y * 0.14) * 14 + (rnd() - 0.5) * 18;
        c.fillStyle = `rgb(${Math.max(20, Math.round(66 + v))},${Math.max(8, Math.round(23 + v * 0.45))},${Math.max(10, Math.round(24 + v * 0.4))})`;
        c.fillRect(0, y, w, 2);
      }
      // Subtle vertical Art Déco fluted ribs
      for (let x = 0; x < w; x += 32) {
        c.fillStyle = 'rgba(0,0,0,0.34)'; c.fillRect(x, 0, 3, h);
        c.fillStyle = 'rgba(240,185,80,0.16)'; c.fillRect(x + 3, 0, 2, h);
      }
    }));

    // 3. Woven Crimson Velvet Fabric
    state.textures.velvet = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#8b1a2b'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4500; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,140,155,0.08)' : 'rgba(25,4,8,0.16)';
        c.fillRect(rnd() * w, rnd() * h, 2, 4);
      }
      for (let x = 0; x < w; x += 6) {
        c.fillStyle = 'rgba(255,200,200,0.04)'; c.fillRect(x, 0, 1, h);
      }
    }));

    // 4. Wet Weathered Harbor Timber Planks
    state.textures.wetwood = makeTextureFromCanvas(gl, mkCv(512, 512, (c, w, h) => {
      c.fillStyle = '#2d231c'; c.fillRect(0, 0, w, h);
      const planks = 8;
      const ph = h / planks;
      for (let p = 0; p < planks; p++) {
        const y0 = p * ph;
        const tone = 38 + Math.round((rnd() - 0.5) * 18);
        c.fillStyle = `rgb(${tone + 12},${tone + 2},${tone - 6})`;
        c.fillRect(0, y0 + 2, w, ph - 3);
        for (let g = 0; g < 18; g++) {
          c.fillStyle = rnd() > 0.5 ? 'rgba(255,225,190,0.05)' : 'rgba(0,0,0,0.18)';
          c.fillRect(0, y0 + 2 + rnd() * (ph - 4), w, 1 + rnd() * 2);
        }
        // Plank seam & rusty nails
        c.fillStyle = '#0c0907'; c.fillRect(0, y0, w, 3);
        const splitX = ((p * 173 + 90) % (w - 40)) + 20;
        c.fillRect(splitX, y0, 3, ph);
        c.fillStyle = '#181310';
        [splitX - 10, splitX + 12].forEach(nx => {
          c.beginPath(); c.arc(nx, y0 + ph * 0.3, 2.2, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(nx, y0 + ph * 0.72, 2.2, 0, Math.PI * 2); c.fill();
        });
      }
    }));

    // 5. Moonlit Carved Coastal Stone
    state.textures.stone = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#2d3748'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) {
        const v = 35 + Math.round(rnd() * 48);
        c.fillStyle = `rgba(${v},${v + 8},${v + 18},0.35)`;
        c.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 28, 4 + rnd() * 14);
      }
      for (let i = 0; i < 30; i++) {
        c.strokeStyle = 'rgba(8,12,20,0.45)'; c.lineWidth = 1.2;
        c.beginPath();
        const sx = rnd() * w, sy = rnd() * h;
        c.moveTo(sx, sy); c.lineTo(sx + (rnd() - 0.5) * 60, sy + (rnd() - 0.5) * 24); c.stroke();
      }
    }));

    // 6. Tropical Sand Ripples
    state.textures.sand = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#b99764'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) {
        const wave = Math.sin(y * 0.22) * 14;
        c.fillStyle = `rgb(${Math.round(182 + wave)},${Math.round(148 + wave * 0.85)},${Math.round(98 + wave * 0.6)})`;
        c.fillRect(0, y, w, 3);
      }
      for (let i = 0; i < 3000; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,244,210,0.16)' : 'rgba(92,68,36,0.14)';
        c.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }));

    // 7. Tailored Cloth / Linen Weave (Neutral white-gray so uBaseColor tints cleanly!)
    state.textures.fabric = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        c.fillStyle = 'rgba(0,0,0,0.065)'; c.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 4) {
        c.fillStyle = 'rgba(0,0,0,0.055)'; c.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 2000; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
        c.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }));

    // 8. Pebbled Leather Grain (Neutral tintable)
    state.textures.leather = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#e2dcd4'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800; i++) {
        const x = rnd() * w, y = rnd() * h, r = 1.5 + rnd() * 3.5;
        c.fillStyle = rnd() > 0.45 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.08)';
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    }));

    // 9. Neon "CLUB CALAVERA" Art Déco Signboard Texture (512x128)
    state.textures.neon_club = makeTextureFromCanvas(gl, mkCv(512, 128, (c, w, h) => {
      c.fillStyle = '#070204'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ff6b8b'; c.lineWidth = 7;
      c.shadowColor = '#f43f5e'; c.shadowBlur = 14;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = '#fff5f7';
      c.font = 'bold 46px Georgia, serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('CLUB CALAVERA', w / 2, h / 2 + 2);
    }), false);

    // 9b. Smoked Bronze Art Déco Sunburst Mirror Texture (512x256)
    state.textures.artdeco_mirror = makeTextureFromCanvas(gl, mkCv(512, 256, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h, 20, w / 2, h * 0.7, w * 0.58);
      g.addColorStop(0, '#5a3318');
      g.addColorStop(0.55, '#261214');
      g.addColorStop(1, '#10060a');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(245,197,66,0.42)'; c.lineWidth = 2;
      for (let i = -8; i <= 8; i++) {
        c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2 + i * 52, 0); c.stroke();
      }
      [110, 165, 220].forEach((r, idx) => {
        c.strokeStyle = idx === 2 ? 'rgba(245,197,66,0.75)' : 'rgba(220,165,55,0.40)';
        c.lineWidth = idx === 2 ? 4 : 2;
        c.beginPath(); c.arc(w / 2, h, r, Math.PI, 0); c.stroke();
      });
      c.strokeStyle = 'rgba(245,197,66,0.65)'; c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
    }), false);

    // 10. Ocean Waves Specular Texture
    state.textures.water = makeTextureFromCanvas(gl, mkCv(256, 256, (c, w, h) => {
      c.fillStyle = '#0d2238'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        const x = rnd() * w, y = rnd() * h, rw = 16 + rnd() * 44;
        c.fillStyle = rnd() > 0.45 ? 'rgba(130,195,245,0.16)' : 'rgba(4,12,24,0.28)';
        c.fillRect(x, y, rw, 2 + rnd() * 3);
      }
    }));

    // 11. White default
    state.textures.white = makeTextureFromCanvas(gl, mkCv(4, 4, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    }));
  }

  // ---- SMOOTH 3D MESH BUILDERS ----
  function uploadMesh(gl, data, storeRawName) {
    if (storeRawName) state.rawMeshes[storeRawName] = data;
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.pos), gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.norm), gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.uv), gl.STATIC_DRAW);

    let colBuf = null;
    if (data.col) {
      colBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.col), gl.STATIC_DRAW);
    }

    const useUint32 = data.idx.length > 0 && (data.pos.length / 3) > 65535 && !!state.extUint;
    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, useUint32 ? new Uint32Array(data.idx) : new Uint16Array(data.idx), gl.STATIC_DRAW);

    return {
      posBuf, normBuf, uvBuf, colBuf, idxBuf,
      count: data.idx.length,
      idxType: useUint32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT
    };
  }

  function computeSmoothNormals(pos, idx) {
    const norm = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) {
      const i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
      const ax = pos[i1] - pos[i0], ay = pos[i1 + 1] - pos[i0 + 1], az = pos[i1 + 2] - pos[i0 + 2];
      const bx = pos[i2] - pos[i0], by = pos[i2 + 1] - pos[i0 + 1], bz = pos[i2 + 2] - pos[i0 + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      norm[i0] += nx; norm[i0 + 1] += ny; norm[i0 + 2] += nz;
      norm[i1] += nx; norm[i1 + 1] += ny; norm[i1 + 2] += nz;
      norm[i2] += nx; norm[i2 + 1] += ny; norm[i2 + 2] += nz;
    }
    for (let i = 0; i < norm.length; i += 3) {
      const l = Math.hypot(norm[i], norm[i + 1], norm[i + 2]) || 1;
      norm[i] /= l; norm[i + 1] /= l; norm[i + 2] /= l;
    }
    return norm;
  }

  // Smooth N-segment Lathe Solid with analytic smooth vertex normals
  function buildLatheData(rings, segs = 24, capTop = true, capBot = true) {
    const pos = [], uv = [], idx = [];
    const rows = rings.length;
    const minY = rings[0][0], maxY = rings[rows - 1][0], hSpan = Math.max(0.001, maxY - minY);
    for (let r = 0; r < rows; r++) {
      const [ry, rx, rz, zs = 0, xs = 0] = rings[r];
      const v = (ry - minY) / hSpan;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const px = xs + Math.sin(ang) * rx;
        const pz = zs + Math.cos(ang) * rz;
        pos.push(px, ry, pz);
        uv.push(i / segs, v);
      }
    }
    const stride = segs + 1;
    for (let r = 0; r < rows - 1; r++) {
      for (let i = 0; i < segs; i++) {
        const a = r * stride + i, b = a + 1, c = (r + 1) * stride + i, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    const norm = Array.from(computeSmoothNormals(pos, idx));
    // Weld seam normals (i=0 and i=segs) so shading across UV seam is 100% invisible!
    for (let r = 0; r < rows; r++) {
      const i0 = (r * stride) * 3, i1 = (r * stride + segs) * 3;
      const nx = norm[i0] + norm[i1], ny = norm[i0 + 1] + norm[i1 + 1], nz = norm[i0 + 2] + norm[i1 + 2];
      const l = Math.hypot(nx, ny, nz) || 1;
      norm[i0] = norm[i1] = nx / l; norm[i0 + 1] = norm[i1 + 1] = ny / l; norm[i0 + 2] = norm[i1 + 2] = nz / l;
    }
    // Caps
    if (capTop && rings[rows - 1][1] > 0.005) {
      const [ry, rx, rz, zs = 0, xs = 0] = rings[rows - 1];
      const cIdx = pos.length / 3;
      pos.push(xs, ry, zs); norm.push(0, 1, 0); uv.push(0.5, 0.5);
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        pos.push(xs + Math.sin(ang) * rx, ry, zs + Math.cos(ang) * rz);
        norm.push(0, 1, 0);
        uv.push(0.5 + Math.sin(ang) * 0.5, 0.5 + Math.cos(ang) * 0.5);
      }
      for (let i = 0; i < segs; i++) idx.push(cIdx, cIdx + 1 + i, cIdx + 2 + i);
    }
    if (capBot && rings[0][1] > 0.005) {
      const [ry, rx, rz, zs = 0, xs = 0] = rings[0];
      const cIdx = pos.length / 3;
      pos.push(xs, ry, zs); norm.push(0, -1, 0); uv.push(0.5, 0.5);
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        pos.push(xs + Math.sin(ang) * rx, ry, zs + Math.cos(ang) * rz);
        norm.push(0, -1, 0);
        uv.push(0.5 + Math.sin(ang) * 0.5, 0.5 + Math.cos(ang) * 0.5);
      }
      for (let i = 0; i < segs; i++) idx.push(cIdx, cIdx + 2 + i, cIdx + 1 + i);
    }
    return { pos, norm, uv, idx };
  }

  function buildSphereData(rx = 1, ry = 1, rz = 1, segU = 20, segV = 14) {
    const pos = [], norm = [], uv = [], idx = [];
    for (let v = 0; v <= segV; v++) {
      const phi = (v / segV) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let u = 0; u <= segU; u++) {
        const th = (u / segU) * Math.PI * 2;
        const nx = sp * Math.sin(th), ny = cp, nz = sp * Math.cos(th);
        pos.push(nx * rx, ny * ry, nz * rz);
        const nl = Math.hypot(nx / rx, ny / ry, nz / rz) || 1;
        norm.push((nx / rx) / nl, (ny / ry) / nl, (nz / rz) / nl);
        uv.push(u / segU, v / segV);
      }
    }
    const st = segU + 1;
    for (let v = 0; v < segV; v++) {
      for (let u = 0; u < segU; u++) {
        const a = v * st + u, b = a + 1, c = (v + 1) * st + u, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    return { pos, norm, uv, idx };
  }

  function buildBoxData(w = 1, h = 1, d = 1) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const faces = [
      { n: [0, 0, 1],  v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
      { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] },
      { n: [1, 0, 0],  v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
      { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] },
      { n: [0, 1, 0],  v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]] },
      { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]] }
    ];
    const pos = [], norm = [], uv = [], idx = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      const uvs = [[0, 1], [1, 1], [1, 0], [0, 0]];
      for (let i = 0; i < 4; i++) {
        pos.push(f.v[i][0], f.v[i][1], f.v[i][2]);
        norm.push(f.n[0], f.n[1], f.n[2]);
        uv.push(uvs[i][0], uvs[i][1]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return { pos, norm, uv, idx };
  }

  function buildPlaneData(w = 1, d = 1) {
    const hw = w / 2, hd = d / 2;
    return {
      pos: [-hw, 0, hd, hw, 0, hd, hw, 0, -hd, -hw, 0, -hd],
      norm: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      uv: [0, 1, 1, 1, 1, 0, 0, 0],
      idx: [0, 1, 2, 0, 2, 3]
    };
  }

  function buildQuadData() {
    return {
      pos: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
      norm: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      uv: [0, 1, 1, 1, 1, 0, 0, 0],
      idx: [0, 1, 2, 0, 2, 3]
    };
  }

  function buildCurtainData(w = 3.2, h = 6.2, folds = 6, amp = 0.24) {
    const segX = 48, segY = 10;
    const pos = [], uv = [], idx = [];
    for (let y = 0; y <= segY; y++) {
      const vy = y / segY;
      for (let x = 0; x <= segX; x++) {
        const vx = x / segX;
        const px = (vx - 0.5) * w;
        const py = vy * h;
        const pz = Math.sin(vx * folds * Math.PI * 2) * amp * (0.65 + 0.35 * (1 - vy));
        pos.push(px, py, pz);
        uv.push(vx * 2, vy * 2);
      }
    }
    const st = segX + 1;
    for (let y = 0; y < segY; y++) {
      for (let x = 0; x < segX; x++) {
        const a = y * st + x, b = a + 1, c = (y + 1) * st + x, d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    return { pos, norm: Array.from(computeSmoothNormals(pos, idx)), uv, idx };
  }

  function buildCoreMeshes(gl) {
    const M = state.meshes;
    M.box = uploadMesh(gl, buildBoxData(1, 1, 1), 'box');
    M.plane = uploadMesh(gl, buildPlaneData(1, 1), 'plane');
    M.quad = uploadMesh(gl, buildQuadData(), 'quad');
    M.sphere = uploadMesh(gl, buildSphereData(1, 1, 1, 22, 14), 'sphere');
    M.cyl = uploadMesh(gl, buildLatheData([[0, 1, 1], [1, 1, 1]], 20), 'cyl');
    M.curtain = uploadMesh(gl, buildCurtainData(3.4, 6.4, 6, 0.26));

    // High-poly smooth liquor bottle (for Club Calavera shelves!)
    M.bottle = uploadMesh(gl, buildLatheData([
      [0, 0.14, 0.14], [0.42, 0.15, 0.15], [0.56, 0.12, 0.12],
      [0.64, 0.055, 0.055], [0.84, 0.05, 0.05], [0.88, 0.06, 0.06]
    ], 18));

    // High-poly 24-segment Sculpted Human Head (chin -> jaw -> cheek -> temple -> dome!)
    M.headHuman = uploadMesh(gl, buildLatheData([
      [0.00, 0.075, 0.088, 0.028],
      [0.05, 0.138, 0.155, 0.022],
      [0.13, 0.175, 0.192, 0.012],
      [0.23, 0.186, 0.205, 0.005],
      [0.33, 0.180, 0.200, -0.002],
      [0.41, 0.142, 0.160, -0.008],
      [0.46, 0.072, 0.082, -0.010],
      [0.48, 0.010, 0.012, -0.010]
    ], 24, true, true), 'headHuman');

    // High-poly 24-segment Remastered Manny Calavera Skull Cranium + Jaw
    M.headCalavera = uploadMesh(gl, buildLatheData([
      [0.00, 0.110, 0.122, 0.030],
      [0.08, 0.184, 0.202, 0.018],
      [0.18, 0.196, 0.214, 0.008],
      [0.29, 0.202, 0.222, -0.004],
      [0.38, 0.162, 0.178, -0.012],
      [0.44, 0.074, 0.082, -0.014],
      [0.46, 0.012, 0.014, -0.014]
    ], 24, true, true), 'headCalavera');
    M.jawCalavera = uploadMesh(gl, buildLatheData([
      [0.00, 0.078, 0.095, 0.010],
      [0.06, 0.112, 0.128, 0.008],
      [0.13, 0.120, 0.132, 0.002]
    ], 18, true, true), 'jawCalavera');

    // Smooth 24-segment Sculpted Coat / Pirate Torso (flared hem -> waist -> broad chest -> collar)
    M.torsoCoat = uploadMesh(gl, buildLatheData([
      [0.00, 0.315, 0.232],
      [0.22, 0.242, 0.188],
      [0.39, 0.212, 0.168],
      [0.64, 0.278, 0.208],
      [0.85, 0.318, 0.222],
      [0.95, 0.268, 0.190],
      [1.00, 0.148, 0.126]
    ], 24, true, true), 'torsoCoat');

    M.torsoStd = uploadMesh(gl, buildLatheData([
      [0.00, 0.235, 0.182],
      [0.20, 0.218, 0.172],
      [0.48, 0.296, 0.212],
      [0.64, 0.262, 0.188],
      [0.70, 0.148, 0.126]
    ], 24, true, true), 'torsoStd');

    M.robeSkirt = uploadMesh(gl, buildLatheData([
      [0.00, 0.385, 0.292],
      [0.26, 0.335, 0.258],
      [0.58, 0.272, 0.215],
      [0.88, 0.225, 0.182]
    ], 24, true, true), 'robeSkirt');

    M.ghostTail = uploadMesh(gl, buildLatheData([
      [0.00, 0.025, 0.025, -0.12],
      [0.22, 0.140, 0.120, -0.05],
      [0.48, 0.235, 0.185, -0.01],
      [0.76, 0.268, 0.205, 0.00],
      [0.90, 0.235, 0.182, 0.00]
    ], 24, true, true), 'ghostTail');

    // Smooth Anatomical Limbs & Sculpted Leather Boot
    M.limb = uploadMesh(gl, buildLatheData([
      [0.00, 0.068, 0.072],
      [0.50, 0.086, 0.090],
      [1.00, 0.105, 0.108]
    ], 18, true, true), 'limb');

    M.boot = uploadMesh(gl, buildLatheData([
      [0.00, 0.088, 0.168, 0.035],
      [0.05, 0.092, 0.174, 0.028],
      [0.10, 0.082, 0.118, -0.018],
      [0.19, 0.076, 0.082, -0.032],
      [0.24, 0.084, 0.088, -0.032]
    ], 18, true, true), 'boot');

    // Smooth Hair Cap, Ponytail, Long Hair
    M.hairCap = uploadMesh(gl, buildLatheData([
      [0.00, 0.205, 0.218],
      [0.08, 0.210, 0.222],
      [0.16, 0.186, 0.198],
      [0.22, 0.130, 0.142],
      [0.25, 0.055, 0.062]
    ], 24, true, false), 'hairCap');
    M.ponytail = uploadMesh(gl, buildLatheData([
      [0.00, 0.025, 0.028, -0.07],
      [0.15, 0.078, 0.082, -0.03],
      [0.32, 0.082, 0.086, 0.00],
      [0.42, 0.052, 0.055, 0.03]
    ], 16, true, true), 'ponytail');
    M.longHair = uploadMesh(gl, buildLatheData([
      [0.00, 0.220, 0.125, -0.05],
      [0.24, 0.238, 0.150, -0.02],
      [0.48, 0.220, 0.195, 0.04]
    ], 20, true, true), 'longHair');

    // Smooth Hats (Tricorn 3-point rolled brim + smooth 24-seg crown, Voodoo, Hood, Plume)
    M.tricornBrim = uploadMesh(gl, buildLatheData([
      [0.00, 0.42, 0.42], [0.09, 0.46, 0.46]
    ], 3, true, true), 'tricornBrim');
    M.hatCrown = uploadMesh(gl, buildLatheData([
      [0.00, 0.235, 0.245], [0.14, 0.208, 0.218], [0.21, 0.088, 0.092]
    ], 24, true, true), 'hatCrown');
    M.plume = uploadMesh(gl, buildLatheData([
      [0.00, 0.028, 0.036], [0.12, 0.078, 0.095, -0.03, -0.06],
      [0.26, 0.084, 0.102, -0.06, -0.12], [0.36, 0.026, 0.035, -0.09, -0.16]
    ], 14, true, true), 'plume');
    M.voodooTop = uploadMesh(gl, buildLatheData([
      [0.00, 0.215, 0.215], [0.12, 0.222, 0.222], [0.40, 0.275, 0.275]
    ], 24, true, true), 'voodooTop');
    M.hood = uploadMesh(gl, buildLatheData([
      [0.00, 0.295, 0.265], [0.24, 0.285, 0.278, -0.02],
      [0.48, 0.248, 0.262, -0.05], [0.60, 0.090, 0.115, -0.10]
    ], 24, true, true), 'hood');
    M.beard = uploadMesh(gl, buildLatheData([
      [0.00, 0.048, 0.044, 0.03], [0.18, 0.148, 0.112, 0.02], [0.35, 0.185, 0.130, 0.01]
    ], 18, true, true), 'beard');
    M.nose = uploadMesh(gl, buildLatheData([
      [0.00, 0.028, 0.036], [0.05, 0.034, 0.048, 0.012], [0.11, 0.018, 0.022, -0.010]
    ], 12, true, true), 'nose');
  }

  // ---- INIT WEBGL CONTEXT ----
  function init() {
    if (state.ok && state.gl && !state.gl.isContextLost()) return true;
    state.ok = false;
    state.error = '';
    try {
      const cv = state.canvas || document.createElement('canvas');
      cv.width = 960; cv.height = 444;
      const opts = { antialias: true, alpha: true, premultipliedAlpha: false, depth: true, preserveDrawingBuffer: true };
      let gl = null;
      let kind = '';
      const kinds = ['webgl2', 'webgl', 'experimental-webgl'];
      for (let i = 0; i < kinds.length && !gl; i++) {
        try { gl = cv.getContext(kinds[i], opts); if (gl) kind = kinds[i]; } catch (e) {}
      }
      for (let i = 0; i < kinds.length && !gl; i++) {
        try { gl = cv.getContext(kinds[i]); if (gl) kind = kinds[i]; } catch (e) {}
      }
      if (!gl) {
        state.error = 'Contexte WebGL refusé par ce navigateur ou cet aperçu';
        return false;
      }
      state.canvas = cv;
      state.gl = gl;
      state.contextKind = kind;
      try {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        state.renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || kind);
      } catch (e) {
        state.renderer = kind;
      }
      cv.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        state.ok = false;
        state.error = 'Contexte GPU perdu';
      }, false);
      state.extUint = kind === 'webgl2' ? true : gl.getExtension('OES_element_index_uint');
      state.prog = createProgram(gl, PBR_VS, PBR_FS);
      state.glowProg = createProgram(gl, GLOW_VS, GLOW_FS);
      if (!state.prog || !state.glowProg) {
        if (!state.error) state.error = 'Compilation des shaders PBR échouée';
        return false;
      }

      const uLoc = (name, alt) => gl.getUniformLocation(state.prog, name) || (alt ? gl.getUniformLocation(state.prog, alt) : null);
      state.loc = {
        aPos: gl.getAttribLocation(state.prog, 'aPos'),
        aNorm: gl.getAttribLocation(state.prog, 'aNorm'),
        aUV: gl.getAttribLocation(state.prog, 'aUV'),
        aCol: gl.getAttribLocation(state.prog, 'aCol'),
        uMVP: uLoc('uMVP'),
        uModel: uLoc('uModel'),
        uNormalMat: uLoc('uNormalMat'),
        uCamPos: uLoc('uCamPos'),
        uBaseColor: uLoc('uBaseColor'),
        uPbr: uLoc('uPbr'),
        uEmissive: uLoc('uEmissive'),
        uTexParams: uLoc('uTexParams'),
        uFog: uLoc('uFog'),
        uAmbTop: uLoc('uAmbTop'),
        uAmbBot: uLoc('uAmbBot'),
        uSunDir: uLoc('uSunDir'),
        uSunCol: uLoc('uSunCol'),
        uPtPos: uLoc('uPtPos[0]', 'uPtPos'),
        uPtCol: uLoc('uPtCol[0]', 'uPtCol'),
        uPtRad: uLoc('uPtRad[0]', 'uPtRad'),
        uCharShadow: uLoc('uCharShadow[0]', 'uCharShadow'),
        uClipY: uLoc('uClipY'),
        uReflFade: uLoc('uReflFade'),
        uTex: uLoc('uTex')
      };
      state.glowLoc = {
        aPos: gl.getAttribLocation(state.glowProg, 'aPos'),
        aUV: gl.getAttribLocation(state.glowProg, 'aUV'),
        uMVP: gl.getUniformLocation(state.glowProg, 'uMVP'),
        uColor: gl.getUniformLocation(state.glowProg, 'uColor'),
        uMode: gl.getUniformLocation(state.glowProg, 'uMode')
      };

      buildProceduralTextures(gl);
      buildCoreMeshes(gl);
      state.ok = true;
      return true;
    } catch (err) {
      state.error = err?.message || String(err);
      console.warn('HM_WEBGL init fallback:', err);
      return false;
    }
  }

  // ---- DRAW CALL HELPER ----
  let curVP = m4Ident();
  let curMirror = null;

  function drawMesh(mesh, modelMat, opts) {
    const gl = state.gl, L = state.loc;
    const m = curMirror ? m4Mul(curMirror, modelMat) : modelMat;
    const mvp = m4Mul(curVP, m);
    const nMat = m4NormalMat3(m);

    gl.uniformMatrix4fv(L.uMVP, false, mvp);
    gl.uniformMatrix4fv(L.uModel, false, m);
    gl.uniformMatrix3fv(L.uNormalMat, false, nMat);

    const col = opts.color || [1, 1, 1];
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    gl.uniform4f(L.uBaseColor, col[0], col[1], col[2], alpha);
    gl.uniform4f(L.uPbr, opts.metallic || 0, opts.roughness !== undefined ? opts.roughness : 0.65, opts.bump || 0, opts.sss || 0);
    const em = opts.emissive || [0, 0, 0];
    gl.uniform3f(L.uEmissive, em[0], em[1], em[2]);

    const texObj = opts.tex ? (typeof opts.tex === 'string' ? state.textures[opts.tex] : opts.tex) : null;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texObj || state.textures.white);
    gl.uniform1i(L.uTex, 0);
    gl.uniform4f(L.uTexParams, texObj ? 1 : 0, opts.uvX || 1, opts.uvY || 1, opts.shadowOnly ? 2 : (opts.receiveShadows ? 1 : 0));

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(L.aPos);
    gl.vertexAttribPointer(L.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
    gl.enableVertexAttribArray(L.aNorm);
    gl.vertexAttribPointer(L.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
    gl.enableVertexAttribArray(L.aUV);
    gl.vertexAttribPointer(L.aUV, 2, gl.FLOAT, false, 0, 0);

    if (mesh.colBuf) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colBuf);
      gl.enableVertexAttribArray(L.aCol);
      gl.vertexAttribPointer(L.aCol, 3, gl.FLOAT, false, 0, 0);
    } else {
      gl.disableVertexAttribArray(L.aCol);
      gl.vertexAttrib3f(L.aCol, 1, 1, 1);
    }

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.idxType, 0);
  }

  function drawGlowBillboard(wx, wy, wz, w, h, color4, mode, rotZ, camPos) {
    const gl = state.gl, G = state.glowLoc, M = state.meshes.quad;
    let m = m4Trans(wx, wy, wz);
    if (mode < 0.5) {
      // Face camera yaw
      const ang = Math.atan2(camPos[0] - wx, camPos[2] - wz);
      m = m4Mul(m, m4RotY(ang));
    }
    if (rotZ) m = m4Mul(m, m4RotZ(rotZ));
    m = m4Mul(m, m4Scale(w, h, 1));
    gl.uniformMatrix4fv(G.uMVP, false, m4Mul(curVP, m));
    gl.uniform4f(G.uColor, color4[0], color4[1], color4[2], color4[3]);
    gl.uniform1f(G.uMode, mode);
    gl.bindBuffer(gl.ARRAY_BUFFER, M.posBuf);
    gl.enableVertexAttribArray(G.aPos);
    gl.vertexAttribPointer(G.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, M.uvBuf);
    gl.enableVertexAttribArray(G.aUV);
    gl.vertexAttribPointer(G.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.idxBuf);
    gl.drawElements(gl.TRIANGLES, M.count, M.idxType, 0);
  }

  // ---- NATIVE ZERO-DEPENDENCY .GLB (glTF 2.0 BINARY) PARSER ----
  function parseGlbBuffer(arrayBuffer) {
    const dv = new DataView(arrayBuffer);
    if (dv.byteLength < 20 || dv.getUint32(0, true) !== 0x46546C67) {
      throw new Error('Fichier .glb invalide (signature glTF absente)');
    }
    let offset = 12, jsonObj = null, binChunk = null;
    while (offset + 8 <= dv.byteLength) {
      const chunkLen = dv.getUint32(offset, true);
      const chunkType = dv.getUint32(offset + 4, true);
      offset += 8;
      if (chunkType === 0x4E4F534A) {
        const dec = new TextDecoder('utf-8');
        jsonObj = JSON.parse(dec.decode(new Uint8Array(arrayBuffer, offset, chunkLen)));
      } else if (chunkType === 0x004E4942) {
        binChunk = new Uint8Array(arrayBuffer, offset, chunkLen);
      }
      offset += chunkLen;
    }
    if (!jsonObj) throw new Error('Chunk JSON glTF manquant');

    const compSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    const typeCount = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

    function readAccessor(accIdx) {
      const acc = jsonObj.accessors[accIdx];
      const bv = jsonObj.bufferViews[acc.bufferView];
      const count = acc.count;
      const nComp = typeCount[acc.type] || 1;
      const bpe = compSize[acc.componentType] || 4;
      const stride = bv.byteStride || (nComp * bpe);
      const baseOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
      const out = new Float32Array(count * nComp);
      const bvView = new DataView(binChunk.buffer, binChunk.byteOffset, binChunk.byteLength);
      for (let i = 0; i < count; i++) {
        const o = baseOff + i * stride;
        for (let k = 0; k < nComp; k++) {
          const bo = o + k * bpe;
          if (acc.componentType === 5126) out[i * nComp + k] = bvView.getFloat32(bo, true);
          else if (acc.componentType === 5123) out[i * nComp + k] = acc.normalized ? bvView.getUint16(bo, true) / 65535 : bvView.getUint16(bo, true);
          else if (acc.componentType === 5121) out[i * nComp + k] = acc.normalized ? bvView.getUint8(bo) / 255 : bvView.getUint8(bo);
          else if (acc.componentType === 5125) out[i * nComp + k] = bvView.getUint32(bo, true);
          else if (acc.componentType === 5122) out[i * nComp + k] = bvView.getInt16(bo, true);
          else out[i * nComp + k] = bvView.getInt8(bo);
        }
      }
      return out;
    }

    function nodeLocalMat(nd) {
      if (nd.matrix) return new Float32Array(nd.matrix);
      let m = m4Ident();
      if (nd.translation) m = m4Mul(m, m4Trans(nd.translation[0], nd.translation[1], nd.translation[2]));
      if (nd.rotation) m = m4Mul(m, m4FromQuat(nd.rotation[0], nd.rotation[1], nd.rotation[2], nd.rotation[3]));
      if (nd.scale) m = m4Mul(m, m4Scale(nd.scale[0], nd.scale[1], nd.scale[2]));
      return m;
    }

    // Decode embedded textures asynchronously
    const gl = state.gl;
    const glbTextures = (jsonObj.images || []).map(img => {
      const holder = { tex: null };
      if (img.bufferView !== undefined && binChunk) {
        const bv = jsonObj.bufferViews[img.bufferView];
        const bytes = binChunk.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
        const blob = new Blob([bytes], { type: img.mimeType || 'image/png' });
        const url = URL.createObjectURL(blob);
        const im = new Image();
        im.onload = () => {
          if (state.gl) holder.tex = makeTextureFromCanvas(state.gl, im, true);
          URL.revokeObjectURL(url);
        };
        im.src = url;
      }
      return holder;
    });

    const parts = [];
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let totalTris = 0;

    function visitNode(ni, parentMat) {
      const nd = jsonObj.nodes[ni];
      if (!nd) return;
      const world = m4Mul(parentMat, nodeLocalMat(nd));
      if (nd.mesh !== undefined && jsonObj.meshes[nd.mesh]) {
        const mesh = jsonObj.meshes[nd.mesh];
        const nMat = m4NormalMat3(world);
        for (const prim of mesh.primitives || []) {
          if (prim.attributes?.POSITION === undefined) continue;
          const rawPos = readAccessor(prim.attributes.POSITION);
          const vCount = rawPos.length / 3;
          const pos = new Float32Array(rawPos.length);
          for (let i = 0; i < vCount; i++) {
            const x = rawPos[i * 3], y = rawPos[i * 3 + 1], z = rawPos[i * 3 + 2];
            const wx = world[0] * x + world[4] * y + world[8] * z + world[12];
            const wy = world[1] * x + world[5] * y + world[9] * z + world[13];
            const wz = world[2] * x + world[6] * y + world[10] * z + world[14];
            pos[i * 3] = wx; pos[i * 3 + 1] = wy; pos[i * 3 + 2] = wz;
            if (wx < minX) minX = wx; if (wy < minY) minY = wy; if (wz < minZ) minZ = wz;
            if (wx > maxX) maxX = wx; if (wy > maxY) maxY = wy; if (wz > maxZ) maxZ = wz;
          }
          let idx;
          if (prim.indices !== undefined) {
            const rawIdx = readAccessor(prim.indices);
            idx = Array.from(rawIdx, v => Math.round(v));
          } else {
            idx = Array.from({ length: vCount }, (_, k) => k);
          }
          totalTris += Math.floor(idx.length / 3);
          let norm;
          if (prim.attributes.NORMAL !== undefined) {
            const rn = readAccessor(prim.attributes.NORMAL);
            norm = new Float32Array(rn.length);
            for (let i = 0; i < vCount; i++) {
              const nx = rn[i * 3], ny = rn[i * 3 + 1], nz = rn[i * 3 + 2];
              let tx = nMat[0] * nx + nMat[3] * ny + nMat[6] * nz;
              let ty = nMat[1] * nx + nMat[4] * ny + nMat[7] * nz;
              let tz = nMat[2] * nx + nMat[5] * ny + nMat[8] * nz;
              const l = Math.hypot(tx, ty, tz) || 1;
              norm[i * 3] = tx / l; norm[i * 3 + 1] = ty / l; norm[i * 3 + 2] = tz / l;
            }
          } else {
            norm = computeSmoothNormals(pos, idx);
          }
          const uv = prim.attributes.TEXCOORD_0 !== undefined
            ? readAccessor(prim.attributes.TEXCOORD_0)
            : new Float32Array(vCount * 2);
          let col = null;
          if (prim.attributes.COLOR_0 !== undefined) {
            const rc = readAccessor(prim.attributes.COLOR_0);
            const accC = jsonObj.accessors[prim.attributes.COLOR_0];
            const nc = accC.type === 'VEC4' ? 4 : 3;
            col = new Float32Array(vCount * 3);
            for (let i = 0; i < vCount; i++) {
              col[i * 3] = rc[i * nc]; col[i * 3 + 1] = rc[i * nc + 1]; col[i * 3 + 2] = rc[i * nc + 2];
            }
          }
          const matDef = prim.material !== undefined ? jsonObj.materials?.[prim.material] : null;
          const pbr = matDef?.pbrMetallicRoughness || {};
          const bcf = pbr.baseColorFactor || [1, 1, 1, 1];
          let texHolder = null;
          if (pbr.baseColorTexture !== undefined) {
            const tInfo = jsonObj.textures?.[pbr.baseColorTexture.index];
            if (tInfo && tInfo.source !== undefined) texHolder = glbTextures[tInfo.source] || null;
          }
          const gpuMesh = uploadMesh(gl, { pos, norm, uv, col, idx });
          parts.push({
            mesh: gpuMesh,
            color: [bcf[0], bcf[1], bcf[2]],
            alpha: bcf[3] !== undefined ? bcf[3] : 1,
            metallic: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.1,
            roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.65,
            emissive: matDef?.emissiveFactor || [0, 0, 0],
            texHolder
          });
        }
      }
      if (nd.children) nd.children.forEach(ci => visitNode(ci, world));
    }

    const rootScene = jsonObj.scenes?.[jsonObj.scene || 0];
    const roots = rootScene?.nodes || (jsonObj.nodes ? [0] : []);
    roots.forEach(rn => visitNode(rn, m4Ident()));
    if (!parts.length) throw new Error('Aucun maillage 3D trouvé dans le .glb');

    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
    const h = Math.max(0.01, maxY - minY);
    return {
      parts,
      normScale: 2.08 / h,
      cx, minY, cz,
      tris: totalTris,
      texCount: glbTextures.length
    };
  }

  function getOrLoadGlb(dataUrl) {
    if (!dataUrl) return null;
    if (state.glbCache.has(dataUrl)) return state.glbCache.get(dataUrl);
    try {
      const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const parsed = parseGlbBuffer(bytes.buffer);
      state.glbCache.set(dataUrl, parsed);
      return parsed;
    } catch (err) {
      console.error('GLB parse failed:', err);
      state.glbCache.set(dataUrl, null);
      return null;
    }
  }

  // ---- BUILD PROCEDURAL CHARACTER PARTS LIST (SHARED BY WEBGL RENDERER & .GLB EXPORTER!) ----
  function collectCharacterParts(cfg, walkFrame, talking, timeMs) {
    const c = cfg || {};
    const now = timeMs || Date.now();
    const t = now / 1000;
    const bodyType = c.bodyType || 'normal';
    const isGhost = bodyType === 'ghost';
    const isCalavera = bodyType === 'calavera';
    const sx = bodyType === 'stocky' ? 1.18 : (bodyType === 'small' ? 0.86 : 1.0);
    const sy = bodyType === 'tall' ? 1.10 : (bodyType === 'small' ? 0.86 : 1.0);

    const stridePhase = (walkFrame || 0) * (Math.PI / 2);
    const isWalking = !!walkFrame;
    const legAng = isWalking ? Math.sin(stridePhase) * 0.44 : 0;
    const breath = Math.sin(t * 2.1) * 0.012;
    const bobY = (isWalking ? Math.abs(Math.sin(stridePhase)) * 0.055 : breath) + (isGhost ? 0.16 + Math.sin(t * 2.8) * 0.08 : 0);

    const skin = hexToVec3(isGhost ? '#74f5a8' : (isCalavera ? '#f7f2e4' : (c.skinColor || '#f2c6a0')));
    const skinDark = mixVec3(skin, [0.42, 0.2, 0.16], 0.32);
    const lipCol = isGhost ? [0.2, 0.82, 0.58] : mixVec3(skin, [0.62, 0.22, 0.25], 0.44);
    const hair = hexToVec3(c.hairColor || '#f2c94c');
    const browCol = mixVec3(hair, [0.08, 0.05, 0.04], 0.4);
    const hatCol = hexToVec3(c.hatColor || '#1e1929');
    const prim = hexToVec3(c.primaryColor || '#2b5ea8');
    const sec = hexToVec3(c.secondaryColor || '#f2efe9');
    const pants = hexToVec3(c.pantsColor || '#2a223b');
    const outfit = c.outfitStyle || 'pirate';
    const hatStyle = c.hatStyle || 'none';
    const faceExtra = c.faceExtra || 'none';
    const prop = c.prop || 'none';
    const irisCol = isGhost ? [0.94, 0.26, 0.26] : (outfit === 'stillsuit' ? [0.22, 0.74, 0.97] : ((c.hairColor || '').toLowerCase() === '#f2c94c' ? [0.24, 0.52, 0.92] : [0.30, 0.44, 0.34]));

    const clothTex = (outfit === 'armor') ? null : (outfit === 'stillsuit' ? 'leather' : 'fabric');
    const clothMet = outfit === 'armor' ? 0.82 : 0.04;
    const clothRough = outfit === 'armor' ? 0.28 : (outfit === 'stillsuit' ? 0.42 : (outfit === 'coat' || outfit === 'robe' ? 0.78 : 0.72));
    const clothBump = outfit === 'armor' ? 0.0 : 0.22;
    const alpha = isGhost ? 0.82 : 1.0;

    const out = [];
    const rootScale = m4Mul(m4Trans(0, bobY, 0), m4Scale(sx, sy, sx));
    const push = (meshName, localMat, opts) => {
      out.push({ meshName, mat: m4Mul(rootScale, localMat), opts: Object.assign({ alpha }, opts) });
    };

    // 1. LEGS & BOOTS / ROBE / GHOST TAIL
    if (isGhost) {
      push('ghostTail', m4Trans(0, 0.05, 0), { color: prim, tex: 'velvet', roughness: 0.68, emissive: [0.05, 0.16, 0.10] });
    } else if (outfit === 'robe') {
      push('robeSkirt', m4Trans(0, 0.02, 0), { color: prim, tex: 'velvet', roughness: 0.78, bump: 0.25, uvX: 2, uvY: 2 });
      push('box', m4Trans(0, 0.46, 0.25), { color: sec, tex: 'fabric', roughness: 0.7, scaleFix: true });
      // Replace stole box with tailored matrix
      out[out.length - 1].mat = m4Mul(rootScale, m4TRS(0, 0.45, 0.25, -0.14, 0, 0, 0.14, 0.85, 0.04));
    } else {
      // Pelvis
      push('sphere', m4TRS(0, 0.84, 0, 0, 0, 0, 0.22, 0.14, 0.17), { color: pants, tex: 'fabric', roughness: 0.76, bump: 0.2 });
      [-1, 1].forEach(side => {
        const hx = side * 0.115, hipY = 0.85;
        const hipAng = side < 0 ? legAng : -legAng;
        const kneeBend = isWalking ? (0.12 + Math.max(0, -hipAng) * 0.65 + Math.max(0, hipAng) * 0.40) : 0.03;
        const shinAng = hipAng + kneeBend;

        const hipM = m4Mul(m4Trans(hx, hipY, 0), m4RotX(hipAng));
        push('limb', m4Mul(hipM, m4TRS(0, -0.36, 0, 0, 0, 0, 1.02, 0.37, 1.02)), { color: pants, tex: 'fabric', roughness: 0.76, bump: 0.2 });
        // Knee joint sphere
        const kneeM = m4Mul(hipM, m4Mul(m4Trans(0, -0.35, 0), m4RotX(kneeBend)));
        push('sphere', m4Mul(kneeM, m4Scale(0.072, 0.072, 0.075)), { color: pants, tex: 'fabric', roughness: 0.76 });
        // Calf
        push('limb', m4Mul(kneeM, m4TRS(0, -0.34, 0, 0, 0, 0, 0.86, 0.35, 0.88)), { color: pants, tex: 'fabric', roughness: 0.76, bump: 0.2 });
        // Boot at ankle
        const ankM = m4Mul(kneeM, m4Mul(m4Trans(0, -0.33, 0), m4RotX(-shinAng * 0.55)));
        push('boot', m4Mul(ankM, m4Trans(0, -0.17, 0.03)), { color: outfit === 'pirate' ? [0.30, 0.17, 0.10] : [0.16, 0.09, 0.06], tex: 'leather', roughness: 0.36, metallic: 0.06, bump: 0.3 });
      });
    }

    // 2. ANATOMICAL TORSO, COAT, LAPELS, BELT & BRASS BUCKLE
    if (outfit === 'coat' || outfit === 'pirate') {
      push('torsoCoat', m4Trans(0, 0.48, 0), { color: prim, tex: clothTex, metallic: clothMet, roughness: clothRough, bump: clothBump, uvX: 2, uvY: 2 });
      // Upturned sculpted collar
      push('cyl', m4TRS(0, 1.43, -0.02, 0.1, 0, 0, 0.155, 0.08, 0.145), { color: mixVec3(prim, [0.04, 0.04, 0.07], 0.25), tex: clothTex, roughness: clothRough });
    } else {
      push('torsoStd', m4Trans(0, 0.79, 0), { color: prim, tex: clothTex, metallic: clothMet, roughness: clothRough, bump: clothBump, uvX: 2, uvY: 2 });
      if (outfit === 'armor') {
        [-1, 1].forEach(side => {
          push('sphere', m4TRS(side * 0.33, 1.38, 0, 0, 0, side * -0.25, 0.14, 0.11, 0.15), { color: [0.76, 0.80, 0.86], metallic: 0.90, roughness: 0.24 });
        });
      } else if (outfit === 'stillsuit') {
        push('box', m4TRS(0, 1.18, 0.19, 0, 0, 0, 0.28, 0.46, 0.07), { color: sec, tex: 'leather', roughness: 0.45, bump: 0.28 });
        push('box', m4TRS(0, 1.18, 0.23, 0, 0, 0, 0.055, 0.36, 0.02), { color: [0.22, 0.75, 0.98], emissive: [0.18, 0.68, 1.05], roughness: 0.2 });
      }
    }
    // Dress Shirt V-Placket + Lapels + Tie
    if (outfit !== 'stillsuit' && outfit !== 'armor') {
      push('box', m4TRS(0, 1.21, 0.185, -0.08, 0, 0, 0.16, 0.42, 0.06), { color: sec, tex: 'fabric', roughness: 0.78 });
      if (outfit === 'coat' || outfit === 'suit_checkered' || isCalavera) {
        push('box', m4TRS(0, 1.19, 0.22, -0.08, 0, 0, 0.046, 0.36, 0.02), { color: isCalavera ? [0.72, 0.10, 0.12] : mixVec3(prim, [0.06, 0.06, 0.1], 0.5), tex: 'velvet', roughness: 0.65 });
      }
    }
    // Pebbled Leather Belt + Metallic Brass Buckle
    push('cyl', m4TRS(0, 0.84, 0, 0, 0, 0, 0.232, 0.085, 0.186), { color: [0.16, 0.09, 0.05], tex: 'leather', roughness: 0.40, bump: 0.28 });
    push('box', m4TRS(0, 0.88, 0.192, 0, 0, 0, 0.115, 0.092, 0.036), { color: [0.95, 0.76, 0.28], metallic: 0.92, roughness: 0.22 });

    // 3. ARTICULATED 2-SEGMENT ARMS + HANDS
    const armCol = (outfit === 'pirate' || outfit === 'vest') ? sec : prim;
    const armMet = (outfit === 'armor') ? 0.82 : 0.04;
    const armRough = (outfit === 'armor') ? 0.28 : 0.74;
    const talkGest = talking ? Math.sin(t * 7.5) * 0.16 : 0;
    let rightWristM = m4Trans(0.32, 0.92, 0.14);

    [-1, 1].forEach(side => {
      const shX = side * 0.295, shY = 1.38;
      const upperAng = (side < 0 ? -legAng * 0.75 : legAng * 0.75) + (side > 0 && talking ? -0.18 + talkGest : 0);
      const flare = side * 0.10;
      const elbowBend = -0.24 - Math.max(0, -upperAng) * 0.32 - (side > 0 && talking ? 0.36 + talkGest * 0.75 : 0);

      const shM = m4Mul(m4Trans(shX, shY, 0), m4Mul(m4RotZ(flare), m4RotX(upperAng)));
      push('sphere', m4Mul(shM, m4Scale(0.098, 0.102, 0.102)), { color: armCol, tex: clothTex, metallic: armMet, roughness: armRough });
      push('limb', m4Mul(shM, m4TRS(0, -0.29, 0, 0, 0, 0, 0.82, 0.29, 0.84)), { color: armCol, tex: clothTex, metallic: armMet, roughness: armRough, bump: clothBump });

      const elbM = m4Mul(shM, m4Mul(m4Trans(0, -0.28, 0), m4RotX(elbowBend)));
      push('sphere', m4Mul(elbM, m4Scale(0.068, 0.068, 0.070)), { color: armCol, tex: clothTex, metallic: armMet, roughness: armRough });
      push('limb', m4Mul(elbM, m4TRS(0, -0.27, 0, 0, 0, 0, 0.72, 0.27, 0.74)), { color: armCol, tex: clothTex, metallic: armMet, roughness: armRough, bump: clothBump });

      const wrM = m4Mul(elbM, m4Trans(0, -0.28, 0));
      if (side > 0) rightWristM = wrM;
      if (side > 0 && prop === 'hook') {
        push('cyl', m4Mul(wrM, m4TRS(0, -0.08, 0.02, 0.25, 0, 0, 0.045, 0.10, 0.045)), { color: [0.85, 0.89, 0.94], metallic: 0.94, roughness: 0.18 });
      } else {
        push('sphere', m4Mul(wrM, m4TRS(0, -0.05, 0.01, 0, 0, 0, 0.056, 0.068, 0.062)), { color: isCalavera ? [0.93, 0.90, 0.83] : skin, roughness: isCalavera ? 0.34 : 0.56, sss: isCalavera ? 0.05 : 0.42 });
      }
    });

    // 4. NECK + SMOOTH 24-SEGMENT HEAD / REMASTERED CALAVERA SKULL
    const talkTilt = talking ? -0.04 - Math.abs(Math.sin(t * 10.5)) * 0.06 : 0;
    const jawOpen = talking ? Math.abs(Math.sin(t * 11.5)) : 0;
    push('cyl', m4TRS(0, 1.44, -0.005, 0, 0, 0, 0.085, 0.15, 0.085), { color: isCalavera ? [0.88, 0.84, 0.76] : skinDark, roughness: 0.54, sss: isCalavera ? 0.04 : 0.35 });

    const headM = m4Mul(m4Trans(0, 1.54, 0), m4RotX(talkTilt));
    if (isCalavera) {
      push('headCalavera', m4Mul(headM, m4Trans(0, 0.06, -0.005)), { color: [0.97, 0.95, 0.90], roughness: 0.30, metallic: 0.02, sss: 0.06 });
      push('jawCalavera', m4Mul(headM, m4Mul(m4Trans(0, -0.02 - jawOpen * 0.03, 0.045), m4RotX(jawOpen * 0.16))), { color: [0.92, 0.89, 0.81], roughness: 0.34 });
      // Recessed hollow eye sockets & nasal cavity
      [-1, 1].forEach(side => {
        push('sphere', m4Mul(headM, m4TRS(side * 0.088, 0.23, 0.190, 0, 0, 0, 0.052, 0.056, 0.032)), { color: [0.05, 0.03, 0.06], roughness: 0.95 });
      });
      push('sphere', m4Mul(headM, m4TRS(0, 0.155, 0.202, 0, 0, 0, 0.024, 0.038, 0.022)), { color: [0.05, 0.03, 0.06], roughness: 0.95 });
      push('box', m4Mul(headM, m4TRS(0, 0.04 - jawOpen * 0.02, 0.172, 0, 0, 0, 0.15, 0.028, 0.02)), { color: [0.08, 0.06, 0.09], roughness: 0.95 });
    } else {
      push('headHuman', headM, { color: skin, roughness: 0.52, sss: 0.52 });
      // Sculpted 3D Ears & Nose
      [-1, 1].forEach(side => {
        push('sphere', m4Mul(headM, m4TRS(side * 0.186, 0.22, -0.015, 0, 0, 0, 0.026, 0.048, 0.038)), { color: skinDark, roughness: 0.56, sss: 0.45 });
      });
      push('nose', m4Mul(headM, m4Trans(0, 0.155, 0.205)), { color: skin, roughness: 0.50, sss: 0.55 });

      // Sculpted Eyebrows + Glossy Spherical 3D Eyeballs + Catchlight!
      const blinking = (Math.floor(now / 110) % 34 === 0);
      [-1, 1].forEach(side => {
        const ex = side * 0.078;
        push('box', m4Mul(headM, m4TRS(ex, 0.285, 0.194, 0, side * -0.18, side * -0.06, 0.078, 0.018, 0.022)), { color: browCol, roughness: 0.72 });
        if (!blinking) {
          push('sphere', m4Mul(headM, m4TRS(ex, 0.235, 0.188, 0, 0, 0, 0.034, 0.028, 0.026)), { color: isGhost ? [0.95, 0.18, 0.18] : [0.97, 0.96, 0.94], roughness: 0.14, emissive: isGhost ? [0.8, 0.1, 0.1] : [0, 0, 0] });
          push('sphere', m4Mul(headM, m4TRS(ex, 0.235, 0.205, 0, 0, 0, 0.020, 0.020, 0.014)), { color: irisCol, roughness: 0.12, emissive: outfit === 'stillsuit' ? [0.15, 0.65, 1.0] : [0, 0, 0] });
          push('sphere', m4Mul(headM, m4TRS(ex, 0.235, 0.214, 0, 0, 0, 0.011, 0.011, 0.009)), { color: [0.03, 0.02, 0.05], roughness: 0.08 });
        }
      });
      // Lips / Talking Mouth
      if (talking && jawOpen > 0.25) {
        push('sphere', m4Mul(headM, m4TRS(0, 0.092, 0.182, 0, 0, 0, 0.052, 0.022 + jawOpen * 0.024, 0.025)), { color: [0.28, 0.07, 0.10], roughness: 0.75 });
      } else {
        push('sphere', m4Mul(headM, m4TRS(0, 0.095, 0.188, 0, 0, 0, 0.052, 0.014, 0.018)), { color: lipCol, roughness: 0.42, sss: 0.35 });
      }
      // Layered 3D Hair
      const hStyle = c.hairStyle || 'ponytail';
      if (hStyle !== 'bald') {
        push('hairCap', m4Mul(headM, m4Trans(0, 0.255, -0.022)), { color: hair, roughness: 0.44, bump: 0.18 });
        if (hStyle === 'ponytail') push('ponytail', m4Mul(headM, m4Trans(0, -0.10, -0.24)), { color: hair, roughness: 0.44 });
        else if (hStyle === 'long') push('longHair', m4Mul(headM, m4Trans(0, -0.18, -0.12)), { color: hair, roughness: 0.44 });
        else if (hStyle === 'mohawk') push('box', m4Mul(headM, m4TRS(0, 0.52, -0.02, 0, 0, 0, 0.08, 0.21, 0.40)), { color: hair, roughness: 0.48 });
      }
    }

    // 5. FACE EXTRAS
    if (faceExtra === 'beard_full' || faceExtra === 'beard_long') {
      const bh = faceExtra === 'beard_long' ? 1.55 : 0.85;
      push('beard', m4Mul(headM, m4TRS(0, 0.09 - bh * 0.22, 0.09, 0, 0, 0, 1.0, bh, 1.0)), { color: hair, roughness: 0.56 });
    } else if (faceExtra === 'mustache') {
      push('sphere', m4Mul(headM, m4TRS(0, 0.125, 0.20, 0, 0, 0, 0.11, 0.026, 0.032)), { color: hair, roughness: 0.52 });
    } else if (faceExtra === 'goatee') {
      push('beard', m4Mul(headM, m4TRS(0, -0.08, 0.14, 0, 0, 0, 0.45, 0.48, 0.52)), { color: hair, roughness: 0.54 });
    } else if (faceExtra === 'eyepatch') {
      push('sphere', m4Mul(headM, m4TRS(0.082, 0.235, 0.204, 0, 0, 0, 0.048, 0.042, 0.024)), { color: [0.08, 0.06, 0.08], tex: 'leather', roughness: 0.42 });
    } else if (faceExtra === 'glasses') {
      [-1, 1].forEach(side => {
        push('sphere', m4Mul(headM, m4TRS(side * 0.082, 0.235, 0.215, 0, 0, 0, 0.052, 0.042, 0.014)), { color: [0.58, 0.82, 1.0], metallic: 0.25, roughness: 0.08, alpha: 0.72 });
      });
    }

    // 6. SMOOTH 3D HATS
    if (hatStyle === 'tricorn' || hatStyle === 'captain_plume') {
      push('tricornBrim', m4Mul(headM, m4Trans(0, 0.425, -0.01)), { color: hatCol, tex: 'leather', roughness: 0.44, bump: 0.24 });
      push('hatCrown', m4Mul(headM, m4Trans(0, 0.46, -0.01)), { color: hatCol, tex: 'leather', roughness: 0.44 });
      push('cyl', m4Mul(headM, m4TRS(0, 0.47, -0.01, 0, 0, 0, 0.242, 0.042, 0.252)), { color: [0.95, 0.75, 0.24], metallic: 0.90, roughness: 0.24 });
      if (hatStyle === 'captain_plume') push('plume', m4Mul(headM, m4Trans(-0.18, 0.55, -0.06)), { color: [0.88, 0.14, 0.18], tex: 'velvet', roughness: 0.65 });
    } else if (hatStyle === 'voodoo') {
      push('cyl', m4Mul(headM, m4TRS(0, 0.42, -0.01, 0, 0, 0, 0.40, 0.045, 0.40)), { color: hatCol, tex: 'velvet', roughness: 0.72 });
      push('voodooTop', m4Mul(headM, m4Trans(0, 0.46, -0.01)), { color: hatCol, tex: 'velvet', roughness: 0.72 });
      push('cyl', m4Mul(headM, m4TRS(0, 0.47, -0.01, 0, 0, 0, 0.224, 0.072, 0.224)), { color: [0.96, 0.78, 0.26], metallic: 0.88, roughness: 0.24 });
    } else if (hatStyle === 'hood') {
      push('hood', m4Mul(headM, m4Trans(0, -0.02, -0.04)), { color: hatCol, tex: 'velvet', roughness: 0.76, bump: 0.24 });
    } else if (hatStyle === 'crown') {
      push('cyl', m4Mul(headM, m4TRS(0, 0.42, 0, 0, 0, 0, 0.22, 0.13, 0.22)), { color: [0.98, 0.82, 0.22], metallic: 0.95, roughness: 0.18 });
    } else if (hatStyle === 'helmet') {
      push('sphere', m4Mul(headM, m4TRS(0, 0.32, 0, 0, 0, 0, 0.24, 0.23, 0.25)), { color: [0.78, 0.82, 0.88], metallic: 0.92, roughness: 0.22 });
      push('box', m4Mul(headM, m4TRS(0, 0.56, -0.01, 0, 0, 0, 0.06, 0.13, 0.34)), { color: hatCol, tex: 'velvet', roughness: 0.70 });
    } else if (hatStyle === 'straw') {
      push('cyl', m4Mul(headM, m4TRS(0, 0.39, 0, 0, 0, 0, 0.46, 0.04, 0.46)), { color: [0.92, 0.72, 0.18], tex: 'fabric', roughness: 0.84 });
      push('hatCrown', m4Mul(headM, m4Trans(0, 0.42, 0)), { color: [0.92, 0.72, 0.18], tex: 'fabric', roughness: 0.84 });
      push('cyl', m4Mul(headM, m4TRS(0, 0.43, 0, 0, 0, 0, 0.24, 0.052, 0.24)), { color: [0.84, 0.14, 0.16], tex: 'velvet', roughness: 0.72 });
    } else if (hatStyle === 'bandana') {
      push('cyl', m4Mul(headM, m4TRS(0, 0.32, 0, 0, 0, 0, 0.22, 0.11, 0.23)), { color: hatCol, tex: 'fabric', roughness: 0.74 });
    }

    // 7. 3D PBR PROPS
    if (prop === 'cutlass') {
      push('box', m4Mul(rightWristM, m4TRS(0, -0.04, 0.08, 0, 0, 0, 0.06, 0.09, 0.14)), { color: [0.86, 0.55, 0.12], metallic: 0.90, roughness: 0.24 });
      push('box', m4Mul(rightWristM, m4TRS(0, -0.03, 0.42, 0, 0, 0, 0.025, 0.068, 0.62)), { color: [0.90, 0.93, 0.98], metallic: 0.96, roughness: 0.14 });
    } else if (prop === 'staff') {
      push('cyl', m4TRS(0.44, 0.02, 0.12, 0, 0, 0, 0.036, 1.98, 0.036), { color: [0.44, 0.25, 0.13], tex: 'leather', roughness: 0.62 });
      push('sphere', m4TRS(0.44, 2.04, 0.12, 0, 0, 0, 0.12, 0.12, 0.12), { color: [1.0, 0.92, 0.52], emissive: [1.2, 0.95, 0.38], roughness: 0.12 });
    } else if (prop === 'lantern') {
      push('cyl', m4Mul(rightWristM, m4TRS(0, -0.32, 0.08, 0, 0, 0, 0.095, 0.22, 0.095)), { color: [1.0, 0.88, 0.36], emissive: [1.4, 1.05, 0.35], roughness: 0.15 });
      push('cyl', m4Mul(rightWristM, m4TRS(0, -0.10, 0.08, 0, 0, 0, 0.11, 0.04, 0.11)), { color: [0.25, 0.18, 0.10], metallic: 0.85, roughness: 0.35 });
    } else if (prop === 'mug') {
      push('cyl', m4Mul(rightWristM, m4TRS(0, -0.14, 0.10, 0, 0, 0, 0.092, 0.20, 0.092)), { color: [0.52, 0.24, 0.09], tex: 'leather', roughness: 0.55 });
      push('sphere', m4Mul(rightWristM, m4TRS(0, 0.07, 0.10, 0, 0, 0, 0.096, 0.048, 0.096)), { color: [1.0, 0.96, 0.65], roughness: 0.85 });
    } else if (prop === 'parrot') {
      push('sphere', m4TRS(-0.34, 1.56, 0.02, 0, 0, 0, 0.09, 0.15, 0.10), { color: [0.90, 0.20, 0.24], tex: 'velvet', roughness: 0.68 });
      push('box', m4TRS(-0.34, 1.65, 0.13, 0, 0, 0, 0.045, 0.048, 0.09), { color: [0.98, 0.80, 0.14], roughness: 0.42 });
    }
    return out;
  }

  // ---- EXPORT CURRENT PROCEDURAL 3D CHARACTER TO GENUINE .GLB (glTF 2.0 BINARY) ----
  function exportCharacterToGlb(cfg) {
    if (!state.ok) init();
    const parts = collectCharacterParts(cfg, 0, false, 0);
    const allPos = [], allNorm = [], allCol = [], allIdx = [];
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (const p of parts) {
      const raw = state.rawMeshes[p.meshName];
      if (!raw) continue;
      const m = p.mat, nm = m4NormalMat3(m);
      const col = p.opts.color || [1, 1, 1];
      const baseV = allPos.length / 3;
      const vc = raw.pos.length / 3;
      for (let i = 0; i < vc; i++) {
        const x = raw.pos[i * 3], y = raw.pos[i * 3 + 1], z = raw.pos[i * 3 + 2];
        const wx = m[0] * x + m[4] * y + m[8] * z + m[12];
        const wy = m[1] * x + m[5] * y + m[9] * z + m[13];
        const wz = m[2] * x + m[6] * y + m[10] * z + m[14];
        allPos.push(wx, wy, wz);
        if (wx < minX) minX = wx; if (wy < minY) minY = wy; if (wz < minZ) minZ = wz;
        if (wx > maxX) maxX = wx; if (wy > maxY) maxY = wy; if (wz > maxZ) maxZ = wz;

        const nx = raw.norm[i * 3], ny = raw.norm[i * 3 + 1], nz = raw.norm[i * 3 + 2];
        let tx = nm[0] * nx + nm[3] * ny + nm[6] * nz;
        let ty = nm[1] * nx + nm[4] * ny + nm[7] * nz;
        let tz = nm[2] * nx + nm[5] * ny + nm[8] * nz;
        const l = Math.hypot(tx, ty, tz) || 1;
        allNorm.push(tx / l, ty / l, tz / l);
        allCol.push(col[0], col[1], col[2]);
      }
      for (let i = 0; i < raw.idx.length; i++) allIdx.push(baseV + raw.idx[i]);
    }

    const posF = new Float32Array(allPos);
    const normF = new Float32Array(allNorm);
    const colF = new Float32Array(allCol);
    const use32 = (posF.length / 3) > 65535;
    const idxArr = use32 ? new Uint32Array(allIdx) : new Uint16Array(allIdx);
    const pad4 = n => (n + 3) & ~3;

    const posBytes = posF.byteLength;
    const normBytes = normF.byteLength;
    const colBytes = colF.byteLength;
    const idxBytes = idxArr.byteLength;
    const binLen = pad4(posBytes + normBytes + colBytes + idxBytes);

    const gltf = {
      asset: { version: '2.0', generator: 'HappyMonkey WebGL PBR Studio' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0, name: 'HappyMonkeyCharacter' }],
      materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0.08, roughnessFactor: 0.62 } }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
      buffers: [{ byteLength: binLen }],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
        { buffer: 0, byteOffset: posBytes, byteLength: normBytes, target: 34962 },
        { buffer: 0, byteOffset: posBytes + normBytes, byteLength: colBytes, target: 34962 },
        { buffer: 0, byteOffset: posBytes + normBytes + colBytes, byteLength: idxBytes, target: 34963 }
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: posF.length / 3, type: 'VEC3', min: [minX, minY, minZ], max: [maxX, maxY, maxZ] },
        { bufferView: 1, componentType: 5126, count: normF.length / 3, type: 'VEC3' },
        { bufferView: 2, componentType: 5126, count: colF.length / 3, type: 'VEC3' },
        { bufferView: 3, componentType: use32 ? 5125 : 5123, count: idxArr.length, type: 'SCALAR' }
      ]
    };

    const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
    const jsonPad = pad4(jsonBytes.length);
    const totalLen = 12 + 8 + jsonPad + 8 + binLen;
    const out = new Uint8Array(totalLen);
    const dv = new DataView(out.buffer);

    dv.setUint32(0, 0x46546C67, true); // 'glTF'
    dv.setUint32(4, 2, true);
    dv.setUint32(8, totalLen, true);
    dv.setUint32(12, jsonPad, true);
    dv.setUint32(16, 0x4E4F534A, true); // 'JSON'
    out.set(jsonBytes, 20);
    for (let i = jsonBytes.length; i < jsonPad; i++) out[20 + i] = 0x20;

    const binHdr = 20 + jsonPad;
    dv.setUint32(binHdr, binLen, true);
    dv.setUint32(binHdr + 4, 0x004E4942, true); // 'BIN\0'
    const binOff = binHdr + 8;
    out.set(new Uint8Array(posF.buffer), binOff);
    out.set(new Uint8Array(normF.buffer), binOff + posBytes);
    out.set(new Uint8Array(colF.buffer), binOff + posBytes + normBytes);
    out.set(new Uint8Array(idxArr.buffer), binOff + posBytes + normBytes + colBytes);
    return out;
  }

  function drawCharacter3D(worldX, worldZ, yawRad, walkFrame, talking, cfg, timeMs, extraScale = 1.0) {
    const baseM = m4Mul(m4Trans(worldX, 0, worldZ), m4Mul(m4RotY(yawRad || 0), m4Scale(extraScale, extraScale, extraScale)));
    // Imported .glb model takes precedence!
    if (cfg && cfg.glbDataUrl) {
      const glb = getOrLoadGlb(cfg.glbDataUrl);
      if (glb) {
        const t = (timeMs || Date.now()) / 1000;
        const bob = walkFrame ? Math.abs(Math.sin(walkFrame * Math.PI / 2)) * 0.06 : Math.sin(t * 2.1) * 0.012;
        const sway = walkFrame ? Math.sin(walkFrame * Math.PI / 2) * 0.05 : 0;
        const m = m4Mul(baseM, m4Mul(m4Trans(0, bob, 0), m4Mul(m4RotZ(sway), m4Mul(m4Scale(glb.normScale, glb.normScale, glb.normScale), m4Trans(-glb.cx, -glb.minY, -glb.cz)))));
        for (const p of glb.parts) {
          drawMesh(p.mesh, m, {
            color: p.color, alpha: p.alpha, metallic: p.metallic, roughness: p.roughness,
            emissive: p.emissive, tex: p.texHolder?.tex || null
          });
        }
        return;
      }
    }
    const parts = collectCharacterParts(cfg, walkFrame, talking, timeMs);
    for (const p of parts) {
      const mesh = state.meshes[p.meshName];
      if (mesh) drawMesh(mesh, m4Mul(baseM, p.mat), p.opts);
    }
  }

  // ---- 6 FULL 3D ARCHITECTURAL PBR SCENE DIORAMAS ----
  function getSceneLighting(bgId, t, entities) {
    const flick1 = 0.90 + 0.10 * Math.sin(t * 7.2);
    const flick2 = 0.90 + 0.10 * Math.sin(t * 6.4 + 2.1);
    let cfg;
    if (bgId === 'tavern') {
      cfg = {
        clear: [0.025, 0.012, 0.028],
        fog: [0.055, 0.018, 0.042, 0.036],
        ambTop: [0.18, 0.10, 0.16], ambBot: [0.11, 0.05, 0.04],
        sunDir: [-0.46, 0.74, 0.52], sunCol: [1.75, 1.32, 0.88],
        pts: [
          { pos: [0, 4.1, -3.1], col: [3.1 * flick1, 0.56 * flick1, 0.95 * flick1], rad: 10.5 }, // Pink Neon CLUB CALAVERA
          { pos: [0, 4.9, 0.6], col: [2.6, 1.88, 0.95], rad: 9.5 },                              // Overhead Brass Chandelier
          { pos: [-5.4, 1.55, 0.2], col: [2.4 * flick1, 1.58 * flick1, 0.62 * flick1], rad: 6.8 }, // Left Candle Table
          { pos: [5.4, 1.55, 0.2], col: [2.4 * flick2, 1.58 * flick2, 0.62 * flick2], rad: 6.8 }   // Right Candle Table
        ],
        reflective: true, floorAlpha: 0.66
      };
    } else if (bgId === 'dock') {
      cfg = {
        clear: [0.015, 0.04, 0.085],
        fog: [0.05, 0.105, 0.18, 0.040],
        ambTop: [0.10, 0.17, 0.28], ambBot: [0.06, 0.06, 0.085],
        sunDir: [-0.46, 0.68, 0.55], sunCol: [1.05, 1.35, 1.82],
        pts: [
          { pos: [-5.8, 3.8, -1.5], col: [3.2 * flick1, 2.25 * flick1, 0.98 * flick1], rad: 10.5 }, // Pier Streetlamp
          { pos: [4.2, 2.2, -5.5], col: [2.1, 1.35, 0.62], rad: 8.5 },                               // Moored Ship Cabin Glow
          { pos: [0, 2.8, 4.2], col: [0.65, 0.98, 1.45], rad: 9.5 },                                 // Moonlight Rim Fill
          { pos: [0, 0, 0], col: [0, 0, 0], rad: 0 }
        ],
        reflective: true, floorAlpha: 0.74
      };
    } else if (bgId === 'cliff') {
      cfg = {
        clear: [0.02, 0.038, 0.085],
        fog: [0.06, 0.095, 0.175, 0.038],
        ambTop: [0.12, 0.18, 0.30], ambBot: [0.055, 0.065, 0.10],
        sunDir: [-0.55, 0.66, 0.50], sunCol: [1.22, 1.48, 1.95],
        pts: [
          { pos: [-4.5, 2.1, -1.2], col: [3.0 * flick1, 1.62 * flick1, 0.58 * flick1], rad: 9.0 }, // Cliff Brazier
          { pos: [4.8, 3.8, -4.5], col: [1.4, 1.75, 2.3], rad: 10.5 },
          { pos: [0, 2.5, 3.5], col: [0.52, 0.80, 1.18], rad: 9.0 },
          { pos: [0, 0, 0], col: [0, 0, 0], rad: 0 }
        ],
        reflective: false, floorAlpha: 1.0
      };
    } else if (bgId === 'desert') {
      cfg = {
        clear: [0.32, 0.16, 0.075],
        fog: [0.46, 0.24, 0.115, 0.036],
        ambTop: [0.44, 0.28, 0.16], ambBot: [0.24, 0.14, 0.08],
        sunDir: [-0.54, 0.58, 0.62], sunCol: [2.55, 1.75, 0.96],
        pts: [
          { pos: [-5.6, 2.2, -2.2], col: [0.48 * flick1, 1.65 * flick1, 2.75 * flick1], rad: 8.5 }, // Fremen Blue Moisture Beacon
          { pos: [0, 2.4, -5.2], col: [2.8 * flick2, 1.48 * flick2, 0.52 * flick2], rad: 9.0 },     // Sietch Gate Amber Spill
          { pos: [0, 3.2, 4.4], col: [1.25, 0.78, 0.38], rad: 10.5 },                               // Golden Rim Fill
          { pos: [0, 0, 0], col: [0, 0, 0], rad: 0 }
        ],
        reflective: false, floorAlpha: 1.0
      };
    } else if (bgId === 'beach') {
      cfg = {
        clear: [0.025, 0.055, 0.115],
        fog: [0.075, 0.13, 0.21, 0.032],
        ambTop: [0.14, 0.20, 0.30], ambBot: [0.12, 0.095, 0.065],
        sunDir: [-0.45, 0.72, 0.52], sunCol: [1.45, 1.52, 1.75],
        pts: [
          { pos: [4.6, 1.1, -1.4], col: [3.2 * flick1, 1.62 * flick1, 0.50 * flick1], rad: 9.0 }, // Beach Campfire
          { pos: [-4.2, 2.4, 1.5], col: [0.62, 1.02, 1.30], rad: 9.0 },
          { pos: [0, 2.8, -5.0], col: [0.92, 1.18, 1.55], rad: 10.5 },
          { pos: [0, 0, 0], col: [0, 0, 0], rad: 0 }
        ],
        reflective: false, floorAlpha: 1.0
      };
    } else {
      // ship / industrial arena — High-Contrast Overhead Noir Floodlights + Reflective Deck!
      cfg = {
        clear: [0.02, 0.035, 0.075],
        fog: [0.05, 0.085, 0.15, 0.035],
        ambTop: [0.11, 0.15, 0.25], ambBot: [0.09, 0.065, 0.05],
        sunDir: [-0.45, 0.76, 0.48], sunCol: [1.35, 1.48, 1.78],
        pts: [
          { pos: [-4.2, 3.6, -1.8], col: [2.9 * flick1, 1.92 * flick1, 0.85 * flick1], rad: 9.5 },
          { pos: [4.2, 3.6, -1.8], col: [2.9 * flick2, 1.92 * flick2, 0.85 * flick2], rad: 9.5 },
          { pos: [0, 4.6, 0.4], col: [1.85, 2.05, 2.55], rad: 10.0 },
          { pos: [0, 0, 0], col: [0, 0, 0], rad: 0 }
        ],
        reflective: true, floorAlpha: 0.78
      };
    }
    // Dynamic Point Light #3: Hero's glowing lantern/staff OR live overhead PBR follow-spot on Hero!
    if (entities && entities.length > 0) {
      let driven = false;
      for (const e of entities) {
        const p = e.cfg?.prop;
        if (p === 'lantern' || p === 'staff') {
          cfg.pts[3] = {
            pos: [e.wx + Math.sin(e.yaw || 0) * 0.45, p === 'staff' ? 2.1 : 1.05, e.wz + Math.cos(e.yaw || 0) * 0.45],
            col: [3.0 * flick1, 2.2 * flick1, 0.85 * flick1],
            rad: 7.0
          };
          driven = true;
          break;
        }
      }
      if (!driven && cfg.pts[3].rad === 0) {
        const hero = entities[entities.length - 1];
        cfg.pts[3] = {
          pos: [hero.wx, 3.2, hero.wz + 0.9],
          col: bgId === 'desert' ? [1.85, 1.32, 0.72] : [1.35, 1.52, 1.85],
          rad: 6.2
        };
      }
    }
    return cfg;
  }

  function uploadLights(lightCfg, mirrored, shadows) {
    const gl = state.gl, L = state.loc;
    const sy = mirrored ? -1 : 1;
    gl.uniform4f(L.uFog, lightCfg.fog[0], lightCfg.fog[1], lightCfg.fog[2], lightCfg.fog[3]);
    const at = mirrored ? lightCfg.ambBot : lightCfg.ambTop;
    const ab = mirrored ? lightCfg.ambTop : lightCfg.ambBot;
    gl.uniform3f(L.uAmbTop, at[0], at[1], at[2]);
    gl.uniform3f(L.uAmbBot, ab[0], ab[1], ab[2]);
    gl.uniform3f(L.uSunDir, lightCfg.sunDir[0], lightCfg.sunDir[1] * sy, lightCfg.sunDir[2]);
    gl.uniform3f(L.uSunCol, lightCfg.sunCol[0], lightCfg.sunCol[1], lightCfg.sunCol[2]);

    const pPos = new Float32Array(12), pCol = new Float32Array(12), pRad = new Float32Array(4);
    for (let i = 0; i < 4; i++) {
      const p = lightCfg.pts[i];
      pPos[i * 3] = p.pos[0]; pPos[i * 3 + 1] = p.pos[1] * sy; pPos[i * 3 + 2] = p.pos[2];
      pCol[i * 3] = p.col[0]; pCol[i * 3 + 1] = p.col[1]; pCol[i * 3 + 2] = p.col[2];
      pRad[i] = p.rad;
    }
    gl.uniform3fv(L.uPtPos, pPos);
    gl.uniform3fv(L.uPtCol, pCol);
    gl.uniform1fv(L.uPtRad, pRad);

    const shArr = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      if (shadows && shadows[i]) {
        shArr[i * 4] = shadows[i][0]; shArr[i * 4 + 1] = shadows[i][1];
        shArr[i * 4 + 2] = shadows[i][2]; shArr[i * 4 + 3] = 1;
      }
    }
    gl.uniform4fv(L.uCharShadow, shArr);
  }

  function drawSceneArchitecture(bgId, t) {
    const M = state.meshes;
    if (bgId === 'tavern') {
      // Back lacquered mahogany wall + golden Art Déco pilasters
      drawMesh(M.box, m4TRS(0, 3.8, -4.4, 0, 0, 0, 26, 8.0, 0.3), { color: [0.42, 0.16, 0.19], tex: 'mahogany', roughness: 0.44, bump: 0.38, uvX: 6, uvY: 2 });
      // Enclosing Left & Right 3D Art Déco Side Walls + Sconce Pillars (true 3D room depth!)
      [-9.6, 9.6].forEach(wx => {
        drawMesh(M.box, m4TRS(wx, 3.8, 0.6, 0, 0, 0, 0.45, 8.0, 12.0), { color: [0.34, 0.12, 0.16], tex: 'mahogany', roughness: 0.46, bump: 0.40, uvX: 4, uvY: 2 });
        [-2.2, 1.4].forEach(wz => {
          drawMesh(M.box, m4TRS(wx > 0 ? wx - 0.3 : wx + 0.3, 3.8, wz, 0, 0, 0, 0.28, 7.6, 0.34), { color: [0.90, 0.72, 0.28], metallic: 0.88, roughness: 0.24 });
          drawMesh(M.sphere, m4TRS(wx > 0 ? wx - 0.55 : wx + 0.55, 2.85, wz, 0, 0, 0, 0.16, 0.28, 0.16), { color: [1.0, 0.90, 0.55], emissive: [1.7, 1.25, 0.48], roughness: 0.14 });
        });
      });
      // Overhead Coffered 3D Ceiling Beams + Hanging Brass Art Déco Chandelier!
      [-2.8, 0.6].forEach(bz => {
        drawMesh(M.box, m4TRS(0, 5.75, bz, 0, 0, 0, 20.0, 0.38, 0.45), { color: [0.28, 0.11, 0.13], tex: 'mahogany', roughness: 0.50 });
      });
      drawMesh(M.cyl, m4TRS(0, 4.95, 0.6, 0, 0, 0, 0.05, 0.9, 0.05), { color: [0.92, 0.74, 0.28], metallic: 0.94, roughness: 0.18 });
      drawMesh(M.cyl, m4TRS(0, 4.88, 0.6, 0, 0, 0, 1.25, 0.10, 1.25), { color: [0.92, 0.74, 0.28], metallic: 0.92, roughness: 0.20 });
      for (let ci = 0; ci < 6; ci++) {
        const ang = (ci / 6) * Math.PI * 2 + t * 0.12;
        drawMesh(M.sphere, m4TRS(Math.cos(ang) * 1.15, 4.96, 0.6 + Math.sin(ang) * 1.15, 0, 0, 0, 0.14, 0.20, 0.14), { color: [1.0, 0.92, 0.62], emissive: [2.0, 1.48, 0.58], roughness: 0.12 });
      }

      [-7.5, -4.6, 4.6, 7.5].forEach(px => {
        drawMesh(M.box, m4TRS(px, 3.8, -4.15, 0, 0, 0, 0.24, 7.6, 0.26), { color: [0.90, 0.72, 0.28], metallic: 0.88, roughness: 0.26 });
      });
      // Backlit Art Déco sunburst mirror backing
      drawMesh(M.box, m4TRS(0, 3.2, -4.18, 0, 0, 0, 8.6, 4.6, 0.08), { color: [1, 1, 1], tex: 'artdeco_mirror', metallic: 0.38, roughness: 0.24, emissive: [0.30, 0.20, 0.14] });
      // Two liquor shelves + 14 Real 3D Glass Liquor Bottles!
      [1.92, 2.75].forEach(sy => {
        drawMesh(M.box, m4TRS(0, sy, -3.72, 0, 0, 0, 7.4, 0.10, 0.56), { color: [0.35, 0.14, 0.12], tex: 'mahogany', roughness: 0.42 });
      });
      const bCols = [[0.78, 0.34, 0.05], [0.10, 0.56, 0.24], [0.62, 0.09, 0.18], [0.85, 0.58, 0.08], [0.08, 0.48, 0.62], [0.55, 0.20, 0.08]];
      for (let i = 0; i < 14; i++) {
        const bx = -3.25 + i * 0.50;
        const by = i % 2 === 0 ? 1.98 : 2.81;
        const col = bCols[i % bCols.length];
        drawMesh(M.bottle, m4TRS(bx, by, -3.70, 0, 0, 0, 0.82, 0.76 + (i % 3) * 0.08, 0.82), {
          color: col, metallic: 0.15, roughness: 0.06, emissive: [col[0] * 0.34, col[1] * 0.34, col[2] * 0.34]
        });
      }
      // Glowing Neon "CLUB CALAVERA" Signboard (obsidian backing + vivid glowing pink-white neon!)
      const nPulse = 0.88 + 0.12 * Math.sin(t * 5.2);
      drawMesh(M.box, m4TRS(0, 4.35, -3.92, 0, 0, 0, 5.4, 1.15, 0.18), {
        color: [1, 1, 1], tex: 'neon_club', roughness: 0.2,
        emissive: [2.25 * nPulse, 1.12 * nPulse, 1.35 * nPulse]
      });
      // Sleek Fluted Mahogany Bar Counter + Brass Countertop & Centered Footrail
      drawMesh(M.box, m4TRS(0, 0.78, -2.85, 0, 0, 0, 8.8, 1.56, 0.92), { color: [0.46, 0.18, 0.20], tex: 'mahogany', roughness: 0.36, bump: 0.40, uvX: 4, uvY: 1 });
      drawMesh(M.box, m4TRS(0, 1.60, -2.80, 0, 0, 0, 9.2, 0.12, 1.12), { color: [0.92, 0.72, 0.28], metallic: 0.88, roughness: 0.20 });
      drawMesh(M.cyl, m4TRS(4.2, 0.22, -2.26, 0, 0, Math.PI / 2, 0.045, 8.4, 0.045), { color: [0.92, 0.72, 0.26], metallic: 0.92, roughness: 0.20 });

      // 3 Real 3D Art Déco Red Leather & Brass Barstools
      [-3.1, -1.6, 2.8].forEach(sx => {
        drawMesh(M.cyl, m4TRS(sx, 0.02, -1.85, 0, 0, 0, 0.24, 0.04, 0.24), { color: [0.88, 0.68, 0.24], metallic: 0.90, roughness: 0.24 });
        drawMesh(M.cyl, m4TRS(sx, 0.04, -1.85, 0, 0, 0, 0.045, 0.92, 0.045), { color: [0.88, 0.68, 0.24], metallic: 0.90, roughness: 0.22 });
        drawMesh(M.cyl, m4TRS(sx, 0.96, -1.85, 0, 0, 0, 0.28, 0.14, 0.28), { color: [0.76, 0.12, 0.18], tex: 'leather', roughness: 0.34, bump: 0.28 });
      });

      // Real 3D Draped Crimson Velvet Stage Curtains (Left & Right!)
      drawMesh(M.curtain, m4Trans(-8.6, 0, -2.6), { color: [0.78, 0.12, 0.20], tex: 'velvet', roughness: 0.82, bump: 0.35 });
      drawMesh(M.curtain, m4Trans(8.6, 0, -2.6), { color: [0.78, 0.12, 0.20], tex: 'velvet', roughness: 0.82, bump: 0.35 });

      // Two Intimate 3D Art Déco Candlelit Café Tables + Foreground Brass Stanchions (strong 3D parallax!)
      [-5.4, 5.4].forEach(tx => {
        drawMesh(M.cyl, m4TRS(tx, 0.02, 0.2, 0, 0, 0, 0.34, 0.05, 0.34), { color: [0.88, 0.68, 0.26], metallic: 0.90, roughness: 0.24 });
        drawMesh(M.cyl, m4TRS(tx, 0.06, 0.2, 0, 0, 0, 0.06, 1.02, 0.06), { color: [0.34, 0.13, 0.16], tex: 'mahogany', roughness: 0.42 });
        drawMesh(M.cyl, m4TRS(tx, 1.08, 0.2, 0, 0, 0, 0.72, 0.08, 0.72), { color: [0.42, 0.14, 0.18], tex: 'mahogany', roughness: 0.28 });
        drawMesh(M.cyl, m4TRS(tx, 1.09, 0.2, 0, 0, 0, 0.74, 0.03, 0.74), { color: [0.92, 0.74, 0.28], metallic: 0.92, roughness: 0.18 });
        // Glowing Amber Art Déco Table Lamp
        drawMesh(M.cyl, m4TRS(tx, 1.18, 0.2, 0, 0, 0, 0.11, 0.28, 0.11), { color: [1.0, 0.92, 0.58], emissive: [1.65, 1.22, 0.45], roughness: 0.15 });
      });
      [-7.2, 7.2].forEach(px => {
        drawMesh(M.cyl, m4TRS(px, 0.02, 3.2, 0, 0, 0, 0.22, 0.05, 0.22), { color: [0.90, 0.72, 0.26], metallic: 0.92, roughness: 0.22 });
        drawMesh(M.cyl, m4TRS(px, 0.05, 3.2, 0, 0, 0, 0.045, 1.15, 0.045), { color: [0.90, 0.72, 0.26], metallic: 0.92, roughness: 0.20 });
        drawMesh(M.sphere, m4TRS(px, 1.24, 3.2, 0, 0, 0, 0.10, 0.10, 0.10), { color: [0.95, 0.78, 0.30], metallic: 0.94, roughness: 0.16 });
      });

    } else if (bgId === 'dock') {
      // Moonlit Ocean Plane beyond the pier
      drawMesh(M.plane, m4TRS(0, -0.35, -14, 0, 0, 0, 48, 1, 24), { color: [0.18, 0.38, 0.58], tex: 'water', metallic: 0.48, roughness: 0.16, bump: 0.48, uvX: 10, uvY: 6 });
      // Glowing Full Moon in the sky
      drawMesh(M.sphere, m4TRS(4.5, 5.2, -16, 0, 0, 0, 1.15, 1.15, 0.25), { color: [0.96, 0.98, 1.0], emissive: [1.45, 1.52, 1.75], roughness: 0.3 });
      // Distant Art Déco Harbor Skyline & Lighthouse Tower
      [[-9.5, 3.2, -13, 2.4, 6.4], [-6.8, 2.4, -13.5, 2.2, 4.8], [8.5, 2.8, -13, 2.6, 5.6]].forEach(([x, y, z, w, h]) => {
        drawMesh(M.box, m4TRS(x, y, z, 0, 0, 0, w, h, 2.0), { color: [0.10, 0.15, 0.24], roughness: 0.85 });
      });
      // Lighthouse on left cliff
      drawMesh(M.cyl, m4TRS(-8.8, 0.2, -11.5, 0, 0, 0, 0.65, 5.4, 0.65), { color: [0.76, 0.78, 0.84], roughness: 0.68 });
      drawMesh(M.sphere, m4TRS(-8.8, 5.8, -11.5, 0, 0, 0, 0.45, 0.45, 0.45), { color: [1.0, 0.95, 0.72], emissive: [2.2, 1.9, 1.1], roughness: 0.1 });
      // Moored 3D Noir Steamship bobbing gently in Harbor
      const bob = Math.sin(t * 1.15) * 0.08;
      drawMesh(M.box, m4TRS(4.2, 0.6 + bob, -7.8, 0, -0.18, Math.sin(t * 0.9) * 0.018, 7.6, 1.9, 2.2), { color: [0.12, 0.15, 0.22], metallic: 0.38, roughness: 0.52 });
      drawMesh(M.box, m4TRS(4.0, 2.0 + bob, -7.8, 0, -0.18, 0, 3.8, 1.2, 1.6), { color: [0.22, 0.25, 0.32], roughness: 0.65 });
      [2.8, 3.6, 4.4, 5.2].forEach(px => {
        drawMesh(M.sphere, m4TRS(px, 2.0 + bob, -6.9, 0, 0, 0, 0.16, 0.16, 0.08), { color: [1.0, 0.85, 0.42], emissive: [1.6, 1.12, 0.38], roughness: 0.1 });
      });
      [3.4, 4.7].forEach(fx => {
        drawMesh(M.cyl, m4TRS(fx, 2.6 + bob, -7.8, 0, 0, 0, 0.28, 1.7, 0.28), { color: [0.52, 0.16, 0.16], roughness: 0.52 });
      });
      // Pier Edge Pilings, Foreground Timber Bollards & Stacked Cargo Barrels (strong 3D parallax!)
      [-7.5, -4.2, -1.2, 2.0, 5.2, 8.2].forEach(bx => {
        drawMesh(M.cyl, m4TRS(bx, -0.3, -3.55, 0, 0, 0, 0.24, 1.25, 0.24), { color: [0.34, 0.24, 0.17], tex: 'wetwood', roughness: 0.62, bump: 0.42 });
      });
      drawMesh(M.cyl, m4TRS(6.8, 0, 2.4, 0, 0, 0, 0.34, 0.85, 0.34), { color: [0.40, 0.26, 0.16], tex: 'wetwood', roughness: 0.66, bump: 0.45 });
      drawMesh(M.box, m4TRS(-7.0, 0.46, 2.2, 0, 0.32, 0, 1.05, 0.92, 1.05), { color: [0.46, 0.30, 0.18], tex: 'wetwood', roughness: 0.70, bump: 0.40 });
      // Victorian Iron Streetlamp on left side of pier
      drawMesh(M.cyl, m4TRS(-5.8, 0, -1.5, 0, 0, 0, 0.10, 3.8, 0.10), { color: [0.16, 0.19, 0.24], metallic: 0.86, roughness: 0.32 });
      drawMesh(M.sphere, m4TRS(-5.8, 3.9, -1.5, 0, 0, 0, 0.26, 0.32, 0.26), { color: [1.0, 0.90, 0.56], emissive: [2.2, 1.65, 0.68], roughness: 0.12 });

    } else if (bgId === 'cliff') {
      drawMesh(M.plane, m4TRS(0, -1.8, -14, 0, 0, 0, 48, 1, 24), { color: [0.14, 0.28, 0.46], tex: 'water', metallic: 0.42, roughness: 0.18, uvX: 10, uvY: 6 });
      drawMesh(M.sphere, m4TRS(-3.8, 5.2, -15, 0, 0, 0, 1.15, 1.15, 0.2), { color: [0.95, 0.97, 1.0], emissive: [1.45, 1.55, 1.85], roughness: 0.3 });
      // Monumental 3D Stepped Terrace & Classical Columns along the Ridge!
      for (let st = 0; st < 4; st++) {
        drawMesh(M.box, m4TRS(0, 0.22 + st * 0.34, -4.4 - st * 0.62, 0, 0, 0, 13.5 - st * 0.6, 0.36, 0.68), { color: [0.48, 0.52, 0.60], tex: 'stone', roughness: 0.78, bump: 0.55, uvX: 5, uvY: 1 });
      }
      [-4.8, -2.4, 2.4, 4.8].forEach(cx => {
        drawMesh(M.cyl, m4TRS(cx, 1.55, -6.6, 0, 0, 0, 0.34, 4.4, 0.34), { color: [0.62, 0.64, 0.70], tex: 'stone', roughness: 0.72, bump: 0.48 });
      });
      drawMesh(M.box, m4TRS(0, 6.0, -6.6, 0, 0, 0, 11.4, 0.58, 1.1), { color: [0.56, 0.58, 0.65], tex: 'stone', roughness: 0.74, bump: 0.45 });
      // Craggy coastal cliff boulders flanking foreground & mid
      [[-7.2, 0.6, -2.6, 2.2, 1.6, 1.8], [7.0, 0.8, -2.4, 2.6, 1.9, 2.0], [6.4, 0.45, 2.6, 1.3, 0.95, 1.2]].forEach(([x, y, z, w, h, d]) => {
        drawMesh(M.sphere, m4TRS(x, y, z, 0, 0.4, 0, w, h, d), { color: [0.34, 0.40, 0.48], tex: 'stone', roughness: 0.84, bump: 0.58 });
      });
      // Flickering Cliff Torch / Brazier
      drawMesh(M.cyl, m4TRS(-4.5, 0, -1.2, 0, 0, 0, 0.22, 1.55, 0.22), { color: [0.24, 0.22, 0.26], metallic: 0.78, roughness: 0.40 });
      drawMesh(M.sphere, m4TRS(-4.5, 1.72, -1.2, 0, 0, 0, 0.24, 0.32, 0.24), { color: [1.0, 0.74, 0.26], emissive: [2.4, 1.35, 0.38], roughness: 0.2 });

    } else if (bgId === 'desert') {
      // Endless Golden Arrakis Dunes rolling across the horizon
      drawMesh(M.sphere, m4TRS(-6.5, -1.6, -11.5, 0, 0.2, 0, 12.5, 4.4, 6.5), { color: [0.84, 0.56, 0.28], tex: 'sand', roughness: 0.90, bump: 0.48, uvX: 6, uvY: 3 });
      drawMesh(M.sphere, m4TRS(6.8, -1.4, -12.5, 0, -0.25, 0, 14.0, 4.9, 6.8), { color: [0.78, 0.49, 0.24], tex: 'sand', roughness: 0.90, bump: 0.48, uvX: 6, uvY: 3 });
      drawMesh(M.sphere, m4TRS(0.5, -1.8, -15.5, 0, 0, 0, 18.0, 5.6, 7.5), { color: [0.68, 0.41, 0.20], tex: 'sand', roughness: 0.92, bump: 0.42, uvX: 8, uvY: 4 });
      // Blazing Twin Arrakis Suns / Moons in golden spice sky
      drawMesh(M.sphere, m4TRS(-3.8, 5.4, -17.5, 0, 0, 0, 1.55, 1.55, 0.3), { color: [1.0, 0.88, 0.62], emissive: [2.5, 1.72, 0.76], roughness: 0.2 });
      drawMesh(M.sphere, m4TRS(5.2, 4.6, -16.5, 0, 0, 0, 0.72, 0.72, 0.2), { color: [0.95, 0.84, 0.72], emissive: [1.2, 0.88, 0.58], roughness: 0.4 });
      // Monumental Brutalist Sietch Sandstone Monoliths, Archway & Foreground Canyon Ribs!
      drawMesh(M.box, m4TRS(-7.6, 2.4, -4.6, 0, 0.22, -0.14, 3.2, 6.4, 2.8), { color: [0.58, 0.39, 0.23], tex: 'stone', roughness: 0.84, bump: 0.58, uvX: 2, uvY: 3 });
      drawMesh(M.box, m4TRS(7.8, 2.2, -4.8, 0, -0.28, 0.16, 3.6, 6.0, 2.6), { color: [0.54, 0.36, 0.21], tex: 'stone', roughness: 0.84, bump: 0.58, uvX: 2, uvY: 3 });
      drawMesh(M.box, m4TRS(0, 3.25, -6.2, 0, 0, 0, 6.4, 1.25, 1.9), { color: [0.48, 0.32, 0.20], tex: 'stone', roughness: 0.86, bump: 0.54, uvX: 3, uvY: 1 });
      [-2.7, 2.7].forEach(px => {
        drawMesh(M.box, m4TRS(px, 1.55, -6.2, 0, 0, 0, 1.05, 3.5, 1.7), { color: [0.50, 0.33, 0.20], tex: 'stone', roughness: 0.84, bump: 0.54 });
      });
      // Glowing Amber Sietch Interior Threshold
      drawMesh(M.box, m4TRS(0, 1.35, -6.7, 0, 0, 0, 3.8, 2.7, 0.2), { color: [1.0, 0.68, 0.28], emissive: [1.25, 0.65, 0.22], roughness: 0.3 });
      // Glowing Blue Fremen Windtrap / Moisture Collector Pylon
      drawMesh(M.cyl, m4TRS(-5.6, 0, -2.2, 0, 0, 0, 0.16, 2.2, 0.16), { color: [0.28, 0.30, 0.34], metallic: 0.85, roughness: 0.30 });
      drawMesh(M.sphere, m4TRS(-5.6, 2.32, -2.2, 0, 0, 0, 0.22, 0.28, 0.22), { color: [0.35, 0.82, 1.0], emissive: [0.50, 1.60, 2.4], roughness: 0.12 });
      // Weathered Spice Cargo Crates & Foreground Sandstone Marker
      drawMesh(M.box, m4TRS(5.4, 0.42, -2.0, 0, -0.35, 0, 1.15, 0.84, 0.95), { color: [0.38, 0.29, 0.22], metallic: 0.44, roughness: 0.52, tex: 'leather', bump: 0.38 });
      drawMesh(M.box, m4TRS(-7.4, 0.72, 2.4, 0, 0.38, -0.08, 1.2, 1.6, 1.0), { color: [0.56, 0.37, 0.22], tex: 'stone', roughness: 0.84, bump: 0.55 });

    } else if (bgId === 'beach') {
      drawMesh(M.plane, m4TRS(0, -0.12, -13, 0, 0, 0, 48, 1, 22), { color: [0.14, 0.48, 0.58], tex: 'water', metallic: 0.38, roughness: 0.15, bump: 0.44, uvX: 10, uvY: 6 });
      // Sculpted 3D Palm Trees flanking the cove
      [[-6.4, -2.4, 0.18], [6.8, -2.6, -0.22]].forEach(([px, pz, lean]) => {
        drawMesh(M.cyl, m4TRS(px, 0, pz, 0, 0, lean, 0.22, 4.6, 0.22), { color: [0.46, 0.32, 0.20], tex: 'wetwood', roughness: 0.82, bump: 0.42 });
        for (let f = 0; f < 6; f++) {
          const ang = (f / 6) * Math.PI * 2 + Math.sin(t * 1.4 + px) * 0.06;
          drawMesh(M.sphere, m4TRS(px - lean * 4.2 + Math.sin(ang) * 1.1, 4.45, pz + Math.cos(ang) * 1.1, 0.35, ang, 0, 0.42, 0.10, 1.35), { color: [0.18, 0.50, 0.22], roughness: 0.74 });
        }
      });
      // Glowing Beach Campfire & Cargo Crate
      drawMesh(M.sphere, m4TRS(4.6, 0.35, -1.4, 0, 0, 0, 0.32, 0.45, 0.32), { color: [1.0, 0.68, 0.20], emissive: [2.5, 1.25, 0.34], roughness: 0.2 });
      drawMesh(M.box, m4TRS(-4.6, 0.48, -2.2, 0, 0.35, 0, 1.1, 0.96, 1.1), { color: [0.54, 0.34, 0.18], tex: 'wetwood', roughness: 0.72, bump: 0.38 });

    } else {
      // ship / industrial arena — 3D Enclosing Rigging / Arena Truss Beams + Overhead Floodlights!
      drawMesh(M.plane, m4TRS(0, -0.8, -14, 0, 0, 0, 48, 1, 22), { color: [0.10, 0.24, 0.42], tex: 'water', metallic: 0.42, roughness: 0.18, uvX: 10, uvY: 6 });
      // Back Bulwark / Arena Barrier Railing
      drawMesh(M.box, m4TRS(0, 0.72, -3.7, 0, 0, 0, 19, 1.45, 0.42), { color: [0.42, 0.24, 0.14], tex: 'mahogany', roughness: 0.52, bump: 0.38, uvX: 5, uvY: 1 });
      drawMesh(M.box, m4TRS(0, 1.48, -3.7, 0, 0, 0, 19.4, 0.14, 0.56), { color: [0.68, 0.52, 0.26], metallic: 0.65, roughness: 0.30 });
      // Corner 3D Structural Columns + Overhead Truss Rigging!
      [-7.6, 7.6].forEach(cx => {
        drawMesh(M.cyl, m4TRS(cx, 0, -3.5, 0, 0, 0, 0.22, 6.2, 0.22), { color: [0.32, 0.36, 0.42], metallic: 0.82, roughness: 0.32 });
        drawMesh(M.cyl, m4TRS(cx, 0, 2.8, 0, 0, 0, 0.18, 6.2, 0.18), { color: [0.32, 0.36, 0.42], metallic: 0.82, roughness: 0.32 });
      });
      drawMesh(M.box, m4TRS(0, 5.35, -1.6, 0, 0, 0, 16.5, 0.30, 0.34), { color: [0.28, 0.32, 0.38], metallic: 0.84, roughness: 0.34 });
      drawMesh(M.box, m4TRS(0, 5.35, 1.4, 0, 0, 0, 16.5, 0.28, 0.30), { color: [0.28, 0.32, 0.38], metallic: 0.84, roughness: 0.34 });
      // Towering Central Mast + Yardarm
      drawMesh(M.cyl, m4TRS(0, 0, -3.1, 0, 0, 0, 0.38, 7.5, 0.38), { color: [0.44, 0.26, 0.15], tex: 'wetwood', roughness: 0.60, bump: 0.40 });
      drawMesh(M.cyl, m4TRS(5.75, 4.4, -3.0, 0, 0, Math.PI / 2, 0.16, 11.5, 0.16), { color: [0.44, 0.26, 0.15], tex: 'wetwood', roughness: 0.60 });
      // 3 Glowing Overhead Floodlight / Deck Lantern Fixtures
      [[-4.2, 4.9, -1.6], [0, 4.9, 0.4], [4.2, 4.9, -1.6]].forEach(([lx, ly, lz]) => {
        drawMesh(M.cyl, m4TRS(lx, ly - 0.12, lz, 0, 0, 0, 0.26, 0.24, 0.26), { color: [0.22, 0.24, 0.28], metallic: 0.88, roughness: 0.28 });
        drawMesh(M.sphere, m4TRS(lx, ly - 0.18, lz, 0, 0, 0, 0.22, 0.16, 0.22), { color: [1.0, 0.94, 0.74], emissive: [2.4, 1.95, 1.15], roughness: 0.10 });
      });
    }
  }

  function drawSceneFloor(bgId, floorAlpha) {
    const M = state.meshes;
    if (bgId === 'tavern') {
      drawMesh(M.plane, m4TRS(0, 0, 1.0, 0, 0, 0, 26, 1, 14), { color: [0.58, 0.50, 0.52], tex: 'marble', metallic: 0.26, roughness: 0.12, bump: 0.18, uvX: 7, uvY: 4, alpha: floorAlpha, receiveShadows: true });
    } else if (bgId === 'dock') {
      drawMesh(M.plane, m4TRS(0, 0, 1.4, 0, 0, 0, 24, 1, 10.6), { color: [0.76, 0.72, 0.68], tex: 'wetwood', metallic: 0.18, roughness: 0.18, bump: 0.40, uvX: 6, uvY: 3, alpha: floorAlpha, receiveShadows: true });
    } else if (bgId === 'cliff') {
      drawMesh(M.plane, m4TRS(0, 0, 1.4, 0, 0, 0, 24, 1, 11), { color: [0.78, 0.82, 0.90], tex: 'stone', roughness: 0.80, bump: 0.54, uvX: 6, uvY: 3, receiveShadows: true });
    } else if (bgId === 'desert') {
      drawMesh(M.plane, m4TRS(0, 0, 1.4, 0, 0, 0, 28, 1, 13), { color: [0.96, 0.72, 0.44], tex: 'sand', roughness: 0.86, bump: 0.52, uvX: 7, uvY: 4, receiveShadows: true });
    } else if (bgId === 'beach') {
      drawMesh(M.plane, m4TRS(0, 0, 1.4, 0, 0, 0, 26, 1, 11.5), { color: [0.95, 0.88, 0.74], tex: 'sand', roughness: 0.86, bump: 0.44, uvX: 7, uvY: 4, receiveShadows: true });
    } else {
      drawMesh(M.plane, m4TRS(0, 0, 1.4, 0, 0, 0, 22, 1, 11), { color: [0.82, 0.72, 0.58], tex: 'wetwood', metallic: 0.16, roughness: 0.24, bump: 0.38, uvX: 6, uvY: 3, alpha: floorAlpha, receiveShadows: true });
    }
  }

  // ---- UNPROJECT LOGICAL 2D (x,y) ONTO 3D FLOOR (X, 0, Z) ----
  function screenToGroundXZ(sx, sy, invVP, logW, logH) {
    const clampedY = Math.max(logH * 0.68, Math.min(logH * 0.99, sy));
    const ndcX = (sx / logW) * 2 - 1;
    const ndcY = 1 - (clampedY / logH) * 2;
    function unproj(z) {
      const x = invVP[0] * ndcX + invVP[4] * ndcY + invVP[8] * z + invVP[12];
      const y = invVP[1] * ndcX + invVP[5] * ndcY + invVP[9] * z + invVP[13];
      const zz = invVP[2] * ndcX + invVP[6] * ndcY + invVP[10] * z + invVP[14];
      const w = invVP[3] * ndcX + invVP[7] * ndcY + invVP[11] * z + invVP[15] || 1;
      return [x / w, y / w, zz / w];
    }
    const p0 = unproj(-1), p1 = unproj(1);
    const dy = p1[1] - p0[1];
    const t = Math.abs(dy) > 1e-5 ? -p0[1] / dy : 0;
    const wx = p0[0] + (p1[0] - p0[0]) * t;
    const wz = p0[2] + (p1[2] - p0[2]) * t;
    return [Math.max(-9.5, Math.min(9.5, wx)), Math.max(-3.15, Math.min(4.8, wz))];
  }

  // ---- MAIN FULL-SCENE RENDER ENTRY POINT ----
  function renderScene(bgPreset, charEntries, timeMs, pxW = 960, pxH = 444, logW = 320, logH = 148) {
    if (!init()) return null;
    const gl = state.gl, cv = state.canvas;
    if (cv.width !== pxW || cv.height !== pxH) { cv.width = pxW; cv.height = pxH; }
    gl.viewport(0, 0, pxW, pxH);

    const bgId = bgPreset || 'dock';
    const t = (timeMs || Date.now()) / 1000;
    const heroEntry = (charEntries && charEntries.length > 0) ? charEntries[charEntries.length - 1] : null;
    const heroNormX = heroEntry ? ((heroEntry.x / logW) * 2 - 1) : 0;
    const targetCamX = Math.max(-1.45, Math.min(1.45, heroNormX * 1.45));
    state.camSmoothX += (targetCamX - state.camSmoothX) * 0.14;
    const camX = state.camSmoothX + Math.sin(t * 0.55) * 0.12;
    const camY = 3.18 + Math.sin(t * 0.72) * 0.05;
    const camZ = 10.65;
    const camPos = [camX, camY, camZ];
    const camTarget = [camX * 0.32, 1.82, -1.1];
    const proj = m4Perspective(39 * Math.PI / 180, pxW / pxH, 0.2, 68);
    const view = m4LookAt(camPos, camTarget, [0, 1, 0]);
    curVP = m4Mul(proj, view);
    const invVP = m4Invert(curVP);

    // Map all 2D character foot positions to exact 3D ground (wx, wz) matching click hitboxes!
    const entities = (charEntries || []).map(ch => {
      const [wx, wz] = screenToGroundXZ(ch.x, ch.y, invVP, logW, logH);
      return Object.assign({}, ch, { wx, wz });
    });
    const shadows = entities.slice(0, 4).map(e => [e.wx, e.wz, 0.58]);
    const lightCfg = getSceneLighting(bgId, t, entities);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(lightCfg.clear[0], lightCfg.clear[1], lightCfg.clear[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(state.prog);
    gl.uniform3f(state.loc.uCamPos, camPos[0], camPos[1], camPos[2]);

    // PASS 1: REAL-TIME GPU PLANAR MIRROR REFLECTION (Polished Marble / Wet Pier / Arena Deck!)
    if (lightCfg.reflective) {
      curMirror = m4Scale(1, -1, 1);
      gl.frontFace(gl.CW);
      gl.uniform1f(state.loc.uClipY, -1.0);
      gl.uniform1f(state.loc.uReflFade, 1.0);
      uploadLights(lightCfg, true, null);
      drawSceneArchitecture(bgId, t);
      for (const e of entities) {
        drawCharacter3D(e.wx, e.wz, e.yaw, e.walkFrame, e.talking, e.cfg, timeMs, 1.0);
      }
      curMirror = null;
      gl.frontFace(gl.CCW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }

    // PASS 2: 3D PBR FLOOR (translucent over mirror reflection + analytical soft character shadows!)
    gl.uniform1f(state.loc.uClipY, 0.0);
    gl.uniform1f(state.loc.uReflFade, 0.0);
    uploadLights(lightCfg, false, shadows);
    drawSceneFloor(bgId, lightCfg.floorAlpha);

    // PASS 3: UPRIGHT 3D SCENE ARCHITECTURE & 3D CHARACTERS
    drawSceneArchitecture(bgId, t);
    for (const e of entities) {
      drawCharacter3D(e.wx, e.wz, e.yaw, e.walkFrame, e.talking, e.cfg, timeMs, 1.0);
    }

    // PASS 4: VOLUMETRIC ADDITIVE SPOTLIGHT CONES, HALOS & ATMOSPHERIC SHAFTS
    gl.useProgram(state.glowProg);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    if (bgId === 'tavern') {
      drawGlowBillboard(-5.4, 1.38, 0.25, 2.0, 2.0, [1.0, 0.72, 0.26, 0.44], 0, 0, camPos);
      drawGlowBillboard(5.4, 1.38, 0.25, 2.0, 2.0, [1.0, 0.72, 0.26, 0.44], 0, 0, camPos);
      drawGlowBillboard(0, 4.35, -3.75, 8.2, 2.6, [1.0, 0.25, 0.48, 0.36], 0, 0, camPos);
      drawGlowBillboard(0, 4.95, 0.6, 4.4, 2.2, [1.0, 0.80, 0.38, 0.28], 0, 0, camPos);
      // Twin Sweeping 3D Stage Spotlights from Ceiling!
      const sw = Math.sin(t * 0.65) * 0.16;
      drawGlowBillboard(-3.2, 2.95, -0.6, 3.8, 6.4, [1.0, 0.78, 0.42, 0.16], 1, 0.28 + sw, camPos);
      drawGlowBillboard(3.2, 2.95, -0.6, 3.8, 6.4, [0.95, 0.34, 0.56, 0.15], 1, -0.28 - sw, camPos);
    } else if (bgId === 'dock') {
      drawGlowBillboard(-5.8, 3.9, -1.4, 3.6, 3.6, [1.0, 0.76, 0.35, 0.50], 0, 0, camPos);
      drawGlowBillboard(-5.8, 2.0, -1.4, 3.4, 4.4, [1.0, 0.78, 0.40, 0.18], 1, 0.0, camPos);
      // Sweeping Lighthouse Searchlight Cone
      const sweep = Math.sin(t * 0.48) * 0.34;
      drawGlowBillboard(-3.2, 5.4, -10.8, 3.8, 13.0, [0.95, 0.94, 0.75, 0.26], 1, -1.25 + sweep, camPos);
    } else if (bgId === 'cliff') {
      drawGlowBillboard(-4.5, 1.85, -1.1, 2.8, 2.8, [1.0, 0.56, 0.18, 0.54], 0, 0, camPos);
      drawGlowBillboard(-1.6, 3.2, -3.5, 4.8, 7.6, [0.72, 0.84, 1.0, 0.14], 1, -0.35, camPos);
    } else if (bgId === 'desert') {
      drawGlowBillboard(-5.6, 2.35, -2.1, 2.5, 2.5, [0.32, 0.82, 1.0, 0.48], 0, 0, camPos);
      drawGlowBillboard(-3.8, 5.4, -16.8, 6.8, 6.8, [1.0, 0.72, 0.32, 0.40], 0, 0, camPos);
      drawGlowBillboard(0, 1.6, -5.8, 4.5, 3.4, [1.0, 0.62, 0.22, 0.22], 0, 0, camPos);
      drawGlowBillboard(-2.2, 3.1, -2.8, 5.4, 8.2, [1.0, 0.76, 0.38, 0.15], 1, -0.45, camPos);
    } else if (bgId === 'beach') {
      drawGlowBillboard(4.6, 0.55, -1.3, 3.0, 3.0, [1.0, 0.55, 0.16, 0.56], 0, 0, camPos);
    } else {
      // ship / arena — Dramatic Overhead Floodlight Cones!
      drawGlowBillboard(-4.2, 2.6, -1.6, 3.8, 5.6, [1.0, 0.85, 0.50, 0.20], 1, 0.12, camPos);
      drawGlowBillboard(0, 2.7, 0.4, 4.6, 5.8, [0.82, 0.90, 1.0, 0.22], 1, 0.0, camPos);
      drawGlowBillboard(4.2, 2.6, -1.6, 3.8, 5.6, [1.0, 0.85, 0.50, 0.20], 1, -0.12, camPos);
    }
    for (const e of entities) {
      if (e.cfg?.prop === 'lantern' || e.cfg?.prop === 'staff') {
        drawGlowBillboard(e.wx, e.cfg.prop === 'staff' ? 2.05 : 1.05, e.wz + 0.2, 1.7, 1.7, [1.0, 0.82, 0.34, 0.46], 0, 0, camPos);
      }
    }
    gl.depthMask(true);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);

    return cv;
  }

  // ---- TRANSPARENT 3D PBR CHARACTER + SHADOW-CATCHER OVERLAY (FOR CUSTOM BACKGROUNDS LIKE DUNE / AI ART!) ----
  function renderCharactersOverlay(charEntries, timeMs, pxW = 960, pxH = 444, logW = 320, logH = 148, lightMood = 'desert') {
    if (!init()) return null;
    const gl = state.gl, cv = state.canvas;
    if (cv.width !== pxW || cv.height !== pxH) { cv.width = pxW; cv.height = pxH; }
    gl.viewport(0, 0, pxW, pxH);

    const t = (timeMs || Date.now()) / 1000;
    const camPos = [0, 2.75, 11.8];
    const camTarget = [0, 2.05, 0];
    const proj = m4Perspective(35 * Math.PI / 180, pxW / pxH, 0.2, 65);
    const view = m4LookAt(camPos, camTarget, [0, 1, 0]);
    curVP = m4Mul(proj, view);
    const invVP = m4Invert(curVP);

    const entities = (charEntries || []).map(ch => {
      const [wx, wz] = screenToGroundXZ(ch.x, ch.y, invVP, logW, logH);
      return Object.assign({}, ch, { wx, wz });
    });
    const shadows = entities.slice(0, 4).map(e => [e.wx, e.wz, 0.58]);
    const lightCfg = getSceneLighting(lightMood || 'desert', t, entities);
    // Disable distance fog on transparent overlay so characters stay crisp over custom 2D art
    lightCfg.fog = [0, 0, 0, 0];

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(state.prog);
    gl.uniform3f(state.loc.uCamPos, camPos[0], camPos[1], camPos[2]);
    gl.uniform1f(state.loc.uClipY, 0.0);
    gl.uniform1f(state.loc.uReflFade, 0.0);
    uploadLights(lightCfg, false, shadows);

    // 1. Transparent Shadow-Catcher Ground Plane (renders ONLY soft analytical shadows!)
    gl.depthMask(false);
    drawMesh(state.meshes.plane, m4TRS(0, 0, 1.4, 0, 0, 0, 28, 1, 14), { shadowOnly: true });
    gl.depthMask(true);

    // 2. Smooth 24-Segment PBR 3D Characters (or imported .glb models!)
    for (const e of entities) {
      drawCharacter3D(e.wx, e.wz, e.yaw, e.walkFrame, e.talking, e.cfg, timeMs, 1.0);
    }
    return cv;
  }

  // ---- DEDICATED STUDIO PORTRAIT RENDERER (FOR CHARACTER GENERATOR CLOSE-UP!) ----
  function renderPortrait(bgPreset, cfg, yawRad, walkFrame, talking, timeMs, pxW = 480, pxH = 330) {
    if (!init()) return null;
    const gl = state.gl, cv = state.canvas;
    if (cv.width !== pxW || cv.height !== pxH) { cv.width = pxW; cv.height = pxH; }
    gl.viewport(0, 0, pxW, pxH);

    const bgId = bgPreset || 'tavern';
    const t = (timeMs || Date.now()) / 1000;
    const camPos = [0, 1.48, 4.15];
    const camTarget = [0, 1.12, 0];
    const proj = m4Perspective(34 * Math.PI / 180, pxW / pxH, 0.15, 50);
    const view = m4LookAt(camPos, camTarget, [0, 1, 0]);
    curVP = m4Mul(proj, view);

    const lightCfg = getSceneLighting(bgId, t, [{ wx: 0, wz: 0, yaw: yawRad, cfg }]);
    // Boost studio key & rim slightly for crisp portrait showcase
    lightCfg.sunCol = [lightCfg.sunCol[0] * 1.15, lightCfg.sunCol[1] * 1.15, lightCfg.sunCol[2] * 1.15];
    lightCfg.pts[2] = { pos: [2.4, 2.2, 2.2], col: [1.35, 1.55, 1.95], rad: 8.0 };

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(lightCfg.clear[0], lightCfg.clear[1], lightCfg.clear[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(state.prog);
    gl.uniform3f(state.loc.uCamPos, camPos[0], camPos[1], camPos[2]);

    // Mirror reflection under portrait character
    curMirror = m4Scale(1, -1, 1);
    gl.frontFace(gl.CW);
    gl.uniform1f(state.loc.uClipY, -1.0);
    gl.uniform1f(state.loc.uReflFade, 1.0);
    uploadLights(lightCfg, true, null);
    drawSceneArchitecture(bgId, t);
    drawCharacter3D(0, 0, yawRad, walkFrame, talking, cfg, timeMs, 1.0);
    curMirror = null;
    gl.frontFace(gl.CCW);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    // Floor + Architecture + Close-up Character
    gl.uniform1f(state.loc.uClipY, 0.0);
    gl.uniform1f(state.loc.uReflFade, 0.0);
    uploadLights(lightCfg, false, [[0, 0, 0.58]]);
    drawSceneFloor(bgId, 0.72);
    drawSceneArchitecture(bgId, t);
    drawCharacter3D(0, 0, yawRad, walkFrame, talking, cfg, timeMs, 1.0);
    return cv;
  }

  return {
    get ok() { return init(); },
    get error() { return state.error; },
    get renderer() { return state.renderer; },
    get contextKind() { return state.contextKind; },
    renderScene,
    renderCharactersOverlay,
    renderPortrait,
    getOrLoadGlb,
    exportCharacterToGlb
  };
}

const HM_WEBGL = createHappyMonkeyWebGLEngine();
