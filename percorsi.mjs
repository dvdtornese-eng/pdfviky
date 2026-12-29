#!/usr/bin/env node
// PDFViky: PDFCraft scrive molti percorsi dei suoi file partendo dalla radice del sito («/workers/…», «/fonts/…»).
// Funziona solo se l'app occupa tutto il sito. Su tornil sta in una cartella (/apps/pdfviky), quindi questi percorsi
// vanno riscritti con la cartella davanti. Lo script è ripetibile: un percorso già riscritto non viene toccato.
//
// Uso: node percorsi.mjs <cartella del sorgente> <cartella base, es. /apps/pdfviky>
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const [radice, base] = process.argv.slice(2);
if (!radice || !base || !base.startsWith('/') || base.endsWith('/')) {
  console.error('Uso: node percorsi.mjs <sorgente> </cartella/base>');
  process.exit(1);
}

// Cartelle e file di public/ che il codice chiama per percorso assoluto
const CARTELLE = ['workers', 'pymupdf-wasm', 'fonts', 'pdfjs-viewer', 'pdfjs-annotation-viewer', 'direct-pdf-editor',
  'libreoffice-wasm', 'web', 'images', 'tesseract', 'djvu', 'legale', 'sorgente'];
const FILE = ['qpdf.js', 'qpdf.wasm', 'coherentpdf.browser.min.js', 'favicon.svg'];

const sfuggi = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Non si tocca ciò che passa già da un aiuto che aggiunge la cartella (withBasePath, resolvePublicAssetPath)
const dopoAiuto = '(?<!withBasePath\\(|resolvePublicAssetPath\\()';
const modelloCartelle = new RegExp(`${dopoAiuto}(['"\`])/(${CARTELLE.map(sfuggi).join('|')})(/|\\1)`, 'g');
const modelloFile = new RegExp(`${dopoAiuto}(['"\`])/(${FILE.map(sfuggi).join('|')})(?=['"\`?#])`, 'g');

/** I file in cui si cercano i percorsi: il codice dell'app e gli script di public/ scritti da PDFCraft. */
function daRiscrivere(rel) {
  if (rel.includes('__tests__')) return false;
  if (rel.startsWith('src/')) return /\.(ts|tsx)$/.test(rel);
  if (rel.startsWith('public/workers/')) return /\.worker\.js$/.test(rel);
  if (rel.startsWith('public/direct-pdf-editor/')) return /^public\/direct-pdf-editor\/[^/]+\.js$/.test(rel) && !rel.endsWith('editcore.js');
  return false;
}

function* cammina(dir) {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) yield* cammina(p);
    else yield p;
  }
}

let fileCambiati = 0;
let sostituzioni = 0;
for (const cartella of ['src', 'public/workers', 'public/direct-pdf-editor']) {
  for (const p of cammina(join(radice, cartella))) {
    const rel = relative(radice, p).split('\\').join('/');
    if (!daRiscrivere(rel)) continue;
    const prima = readFileSync(p, 'utf8');
    let n = 0;
    const dopo = prima
      .replace(modelloCartelle, (_, apice, nome, coda) => { n++; return `${apice}${base}/${nome}${coda}`; })
      .replace(modelloFile, (_, apice, nome) => { n++; return `${apice}${base}/${nome}`; });
    if (n > 0) {
      writeFileSync(p, dopo);
      fileCambiati++;
      sostituzioni += n;
    }
  }
}
console.log(`Percorsi riscritti: ${sostituzioni} in ${fileCambiati} file (cartella base ${base}).`);
