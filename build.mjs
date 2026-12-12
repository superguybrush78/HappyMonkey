#!/usr/bin/env node
// Build sans dépendance : node build.mjs
// Source de vérité = index.html (liste ordonnée des <link> CSS et <script> JS).
// Produit dist/index.html + dist/style.css + dist/app.js (1 requête CSS, 1 requête JS).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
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
writeFileSync(join(root, 'dist/index.html'), html);
writeFileSync(join(root, 'dist/style.css'), css);
writeFileSync(join(root, 'dist/app.js'), js);
console.log(`dist/ : ${cssFiles.length} CSS -> style.css, ${jsFiles.length} JS -> app.js (${(js.length / 1024).toFixed(0)} Ko)`);
