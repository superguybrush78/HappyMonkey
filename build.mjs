#!/usr/bin/env node
// Build sans dépendance : node build.mjs
// Source de vérité = index.html (liste ordonnée des <link> CSS et <script> JS).
// Produit dist/index.html + dist/style.css + dist/app.js (1 requête CSS, 1 requête JS).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const MOJIBAKE_RE = /\uFFFD|\u00f0[\u0178\u0080-\u00bf]|\u00c3[\u0080-\u00bf]/;
const assertCleanUtf8 = (name, content) => {
  const m = MOJIBAKE_RE.exec(content);
  if (m) {
    const snippet = content.slice(Math.max(0, m.index - 12), m.index + 16);
    console.error(`❌ Encodage invalide / mojibake détecté dans ${name} : ${JSON.stringify(snippet)}`);
    process.exit(1);
  }
  return content;
};
const read = (p) => assertCleanUtf8(p, readFileSync(join(root, p), 'utf8').replace(/^\uFEFF/, ''));
const write = (p, data) => writeFileSync(join(root, p), data, 'utf8');

let html = read('index.html');

const cssRe = /[ \t]*<link rel="stylesheet" href="(css\/[^"]+)"\s*\/>\n?/g;
const jsRe = /[ \t]*<script defer src="(js\/[^"]+)"><\/script>\n?/g;
const cssFiles = [...html.matchAll(cssRe)].map((m) => m[1]);
const jsFiles = [...html.matchAll(jsRe)].map((m) => m[1]);

const css = cssFiles.map(read).join('\n');
const js = jsFiles.map(read).join('\n');

let first = true;
html = html.replace(cssRe, () => (first ? ((first = false), '  <link rel="stylesheet" href="style.css" />\n') : ''));
first = true;
html = html.replace(jsRe, () => (first ? ((first = false), '  <script defer src="app.js"></script>\n') : ''));

mkdirSync(join(root, 'dist'), { recursive: true });
write('dist/index.html', assertCleanUtf8('dist/index.html', html));
write('dist/style.css', assertCleanUtf8('dist/style.css', css));
write('dist/app.js', assertCleanUtf8('dist/app.js', js));
console.log(`dist/ (UTF-8) : ${cssFiles.length} CSS -> style.css, ${jsFiles.length} JS -> app.js (${(js.length / 1024).toFixed(0)} Ko)`);
