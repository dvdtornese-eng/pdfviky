#!/usr/bin/env node
// PDFViky: rifinitura dopo «next build». Prende la cartella out/ del sorgente e la prepara per tornil:
//  1. LibreOffice: i due file grandi restano compressi (.gz) e vengono divisi in pezzi; il browser li riunisce
//     e li espande (vedi src/lib/utils/asset-loader.ts). Così nessun file supera i limiti di GitHub e dell'hosting,
//     e chi usa l'app scarica 77 MB invece di 247;
//  2. toglie ciò che su tornil non serve o non deve esserci (mappe di debug, immagini con il marchio di PDFCraft…);
//  3. scrive l'elenco dei componenti di altri con le loro licenze;
//  4. prepara l'archivio del sorgente che la pagina «Licenza e sorgente» fa scaricare (AGPL-3.0, articolo 13);
//  5. copia il risultato nella cartella dell'app.
//
// Uso: node rifinisci.mjs <cartella del sorgente compilato> <cartella della ricetta> <destinazione, es. apps/pdfviky>
import { execFileSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const [argSorgente, argRicetta, argDestinazione] = process.argv.slice(2);
if (!argSorgente || !argRicetta || !argDestinazione) {
  console.error('Uso: node rifinisci.mjs <sorgente compilato> <ricetta> <destinazione>');
  process.exit(1);
}
const sorgente = resolve(argSorgente);
const ricetta = resolve(argRicetta);
const destinazione = resolve(argDestinazione);
const out = join(sorgente, 'out');
if (!existsSync(join(out, 'it', 'index.html'))) {
  console.error(`In ${out} non c'è la compilazione (manca it/index.html).`);
  process.exit(1);
}

const PEZZO = 16 * 1024 * 1024; // 16 MB: sotto i limiti di GitHub (100 MB) e comodo da servire con PHP

function* cammina(dir) {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) yield* cammina(p);
    else yield p;
  }
}

// ------------------------------------------------------------------ 0. niente parentesi quadre nei percorsi
// Next mette i pezzi delle pagine in cartelle chiamate come le rotte: «app/[locale]/tools/[tool]/…». Nel browser
// diventano «%5Blocale%5D», e non tutti i server le riportano indietro allo stesso modo (il server di prova di
// tornil, per dire, non lo fa). Qui le cartelle diventano «_locale_», «_tool_»… e i riferimenti seguono.
const pezziApp = join(out, '_next', 'static', 'chunks', 'app');
const senzaQuadre = (s) => s.replace(/\[([^\]/]+)\]/g, '_$1_');
const conQuadre = existsSync(pezziApp)
  ? [...cammina(pezziApp)].map((p) => relative(join(out, '_next', 'static', 'chunks'), p).split('\\').join('/')).filter((r) => r.includes('['))
  : [];
if (conQuadre.length > 0) {
  const scambi = [];
  for (const rel of conQuadre) {
    const nuovo = senzaQuadre(rel);
    scambi.push([rel.replace(/\[/g, '%5B').replace(/\]/g, '%5D'), nuovo], [rel, nuovo]);
  }
  let toccati = 0;
  for (const radice of ['_next', 'it', 'index.html', 'index.txt', '404.html', '404']) {
    const inizio = join(out, radice);
    if (!existsSync(inizio)) continue;
    for (const p of statSync(inizio).isDirectory() ? cammina(inizio) : [inizio]) {
      if (!/\.(html|txt|js|json)$/.test(p)) continue;
      const prima = readFileSync(p, 'utf8');
      let dopo = prima;
      for (const [vecchio, nuovo] of scambi) dopo = dopo.split(vecchio).join(nuovo);
      // il file che avvia i pezzi (webpack-….js) ne tiene i nomi senza la coda: «app/[locale]/layout»
      if (/[\\/]webpack-[^\\/]+\.js$/.test(p)) dopo = dopo.replace(/"app\/[^"]*"/g, (nome) => senzaQuadre(nome));
      if (dopo !== prima) { writeFileSync(p, dopo); toccati++; }
    }
  }
  // dalle cartelle più interne a quelle più esterne
  const cartelle = new Set();
  for (const rel of conQuadre) {
    const parti = rel.split('/');
    for (let i = 1; i < parti.length; i++) if (/^\[.+\]$/.test(parti[i - 1])) cartelle.add(parti.slice(0, i).join('/'));
  }
  for (const c of [...cartelle].sort((x, y) => y.length - x.length)) {
    const da = join(out, '_next', 'static', 'chunks', c);
    const parti = c.split('/');
    parti[parti.length - 1] = senzaQuadre(parti[parti.length - 1]);
    cpSync(da, join(out, '_next', 'static', 'chunks', parti.join('/')), { recursive: true });
    rmSync(da, { recursive: true, force: true });
  }
  console.log(`Percorsi senza parentesi quadre: ${conQuadre.length} file rinominati, ${toccati} file aggiornati.`);
}
let rimaste = 0;
for (const radice of ['_next', 'it']) {
  for (const p of cammina(join(out, radice))) {
    if (/\.(html|txt|js)$/.test(p) && /chunks\/app\/(%5B|\[)/.test(readFileSync(p, 'utf8'))) rimaste++;
  }
}
if (rimaste > 0) {
  console.error(`In ${rimaste} file restano riferimenti a cartelle con le parentesi quadre: la rinomina non ha coperto tutto.`);
  process.exit(1);
}

// ------------------------------------------------------------------ 1. LibreOffice a pezzi compressi
const lo = join(out, 'libreoffice-wasm');
for (const nome of ['soffice.wasm.bin', 'soffice.data.bin']) {
  const compresso = join(lo, `${nome}.gz`);
  if (!existsSync(compresso)) {
    if (existsSync(join(lo, `${nome}.manifest.json`))) continue; // già fatto
    console.error(`Manca ${compresso}`);
    process.exit(1);
  }
  const dati = readFileSync(compresso);
  let pezzi = 0;
  for (let da = 0; da < dati.length; da += PEZZO) {
    writeFileSync(join(lo, `${nome}.part_${pezzi}`), dati.subarray(da, da + PEZZO));
    pezzi++;
  }
  writeFileSync(join(lo, `${nome}.manifest.json`), JSON.stringify({
    filename: nome, chunks: pezzi, totalSize: dati.length, chunkSize: PEZZO, gzip: true,
  }, null, 2) + '\n');
  rmSync(compresso);
  rmSync(join(lo, nome), { force: true }); // la copia espansa (147 e 100 MB) non si pubblica
  console.log(`LibreOffice: ${nome} in ${pezzi} pezzi compressi (${(dati.length / 1048576).toFixed(1)} MB).`);
}

// ------------------------------------------------------------------ 2. ciò che non serve
for (const p of ['sw.js', '_headers', 'images/logo.png', 'images/og-image.png', 'images/workflow-editor-screenshot.png',
  'pdfjs-annotation-viewer/pdfjs-annotation-extension-testdata.json']) {
  rmSync(join(out, p), { force: true });
}
let mappe = 0;
for (const p of cammina(out)) {
  const nome = p.split(/[\\/]/).pop();
  // i file nascosti (.htaccess, .gitkeep) su tornil non vengono serviti: le regole le dà il cancello del sito
  if (nome.startsWith('.')) { rmSync(p); continue; }
  if (p.endsWith('.map') && !p.includes(`${join('_next', 'static')}`)) { rmSync(p); mappe++; }
}
console.log(`Tolte ${mappe} mappe di debug dei visualizzatori.`);

// ------------------------------------------------------------------ 3. componenti di altri e licenze
const pacchetto = JSON.parse(readFileSync(join(sorgente, 'package.json'), 'utf8'));
const esclusi = /^@tauri-apps\//; // servono solo alla versione da installare, che qui non si compila
const librerie = [];
let testiLicenze = '';
for (const nome of Object.keys(pacchetto.dependencies).sort()) {
  if (esclusi.test(nome)) continue;
  const dir = join(sorgente, 'node_modules', nome);
  const p = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const licenza = typeof p.license === 'string' ? p.license : JSON.stringify(p.license ?? p.licenses ?? 'non dichiarata');
  const casa = typeof p.repository === 'string' ? p.repository : (p.repository?.url ?? p.homepage ?? '');
  librerie.push(`- ${nome} ${p.version} — ${licenza}${casa ? ` — ${casa.replace(/^git\+/, '').replace(/\.git$/, '')}` : ''}`);
  const fileLicenza = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\.|$)/i.test(f));
  if (fileLicenza) {
    testiLicenze += `\n\n${'='.repeat(78)}\n${nome} ${p.version}\n${'='.repeat(78)}\n\n${readFileSync(join(dir, fileLicenza), 'utf8').trim()}\n`;
  }
}

const componenti = `PDFViky: componenti di altri
============================

PDFViky è una versione modificata di PDFCraft (https://github.com/PDFCraftTool/pdfcraft), distribuita con licenza
GNU Affero General Public License versione 3 (file AGPL-3.0.txt in questa cartella).

Contiene programmi e caratteri di altri autori. Ognuno resta dei suoi autori e segue la sua licenza.
Le licenze qui sotto sono quelle dichiarate dai pacchetti stessi alla data della compilazione.


Motori già compilati, usati senza modifiche (stanno tra i file dell'app)
------------------------------------------------------------------------

- PyMuPDF 1.26.3 e MuPDF (Artifex Software) — GNU AGPL 3.0 (oppure licenza commerciale Artifex) — https://github.com/pymupdf/PyMuPDF
- pymupdf4llm 0.0.27 (Artifex Software) — GNU AGPL 3.0 — https://github.com/pymupdf/pymupdf4llm
- pdf2docx 0.5.8 — GPL 3.0 — https://github.com/ArtifexSoftware/pdf2docx
- CoherentPDF per browser, nella versione modificata da BentoPDF — GNU AGPL 3.0 — https://www.coherentpdf.com
- Pyodide (Python per browser) e la libreria standard di Python — MPL-2.0 e Python Software Foundation License — https://pyodide.org
- NumPy, pandas, lxml — BSD a tre clausole
- python-dateutil — Apache-2.0 oppure BSD a tre clausole
- OpenCV per Python (opencv-python) — Apache-2.0
- Pillow — MIT-CMU (HPND)
- openpyxl, python-docx, python-pptx, fonttools, pytz, six, et_xmlfile — MIT
- packaging — Apache-2.0 oppure BSD a due clausole; typing_extensions — Python Software Foundation License
- LibreOffice per browser (@matbee/libreoffice-converter) — MPL-2.0 — https://www.libreoffice.org
- PDF.js (Mozilla), anche nei visualizzatori incorporati — Apache-2.0 — https://github.com/mozilla/pdf.js
- pdfjs-annotation-extension — Apache-2.0 (file pdfjs-annotation-viewer/LICENSE)
- qpdf — Apache-2.0 — https://github.com/qpdf/qpdf
- PDFium, nel motore dell'editor diretto (bentopdf-pdfium) — BSD a tre clausole e Apache-2.0 — https://pdfium.googlesource.com/pdfium
- Tesseract (motore OCR) e i dati delle lingue — Apache-2.0 — https://github.com/naptha/tesseract.js
- Phosphor Icons — MIT — https://phosphoricons.com


Caratteri
---------

- Inter, JetBrains Mono — SIL Open Font License 1.1
- Noto Sans (latino, arabo, ebraico, thai, devanagari, cinese, giapponese, coreano), Noto Naskh Arabic — SIL Open Font License 1.1
  (testi in fonts/OFL-Noto.txt, fonts/OFL-NotoCJK.txt, fonts/OFL-NotoNaskhArabic.txt)
- Liberation Sans — SIL Open Font License 1.1 (fonts/OFL-LiberationSans.txt)


Librerie JavaScript compilate dentro l'app
------------------------------------------

${librerie.join('\n')}

Più Next.js, React e le loro dipendenze (MIT).


Testi delle licenze delle librerie JavaScript
---------------------------------------------
${testiLicenze}`;
mkdirSync(join(out, 'legale'), { recursive: true });
writeFileSync(join(out, 'legale', 'componenti-di-altri.txt'), componenti);
// i testi delle licenze dei caratteri, di PDFium e dei motori con licenza Mozilla (LibreOffice, Pyodide)
for (const f of ['OFL-Inter.txt', 'OFL-JetBrainsMono.txt', 'PDFium.txt', 'MPL-2.0.txt']) {
  cpSync(join(ricetta, 'LICENZE', f), join(out, 'legale', f));
}
if (!existsSync(join(out, 'legale', 'AGPL-3.0.txt'))) cpSync(join(sorgente, 'LICENSE'), join(out, 'legale', 'AGPL-3.0.txt'));

// ------------------------------------------------------------------ 4. archivio del sorgente
// Dentro: il codice di questa versione (già modificato) e la ricetta per compilarla.
// Fuori: i motori già compilati di altri (elencati sopra), che sono gli stessi file serviti dall'app e che
// compila.sh riprende dal repository di PDFCraft alla revisione indicata.
const lavoro = mkdtempSync(join(tmpdir(), 'pdfviky-sorgente-'));
const radiceArchivio = join(lavoro, 'pdfviky-sorgente');
const FUORI = [
  /^node_modules\//, /^\.next\//, /^out\//, /^\.git\//, /^coverage\//,
  /^src-tauri\//, /^extension\//, /^nix\//, /^scratch\//, /^pdfcraft-extension\.zip$/, /^\d+\.pdf$/,
  /^public\/libreoffice-wasm\/soffice\.(wasm|data)\.bin/, /^public\/pymupdf-wasm\/.*\.(whl|wasm|zip)$/,
  /^public\/pymupdf-wasm\/pyodide\.asm\.js$/, /^public\/(pdfjs-viewer|pdfjs-annotation-viewer|web)\//,
  /^public\/direct-pdf-editor\/editcore\.(wasm|js)$/, /^public\/fonts\/.*\.(ttf|otf)$/, /^public\/tesseract\//,
  /^public\/qpdf\.wasm$/, /^public\/images\//, /^public\/workers\/pdf\.worker\./, /^tsconfig\.tsbuildinfo$/,
];
let nelArchivio = 0;
for (const p of cammina(sorgente)) {
  const rel = relative(sorgente, p).split('\\').join('/');
  if (FUORI.some((m) => m.test(rel))) continue;
  cpSync(p, join(radiceArchivio, 'codice', rel));
  nelArchivio++;
}
// solo la ricetta: nella stessa cartella ci sono anche .git e l'app pubblicata
mkdirSync(join(radiceArchivio, 'ricetta'), { recursive: true });
for (const f of ['LEGGIMI.md', 'compila.sh', 'modifiche.patch', 'percorsi.mjs', 'rifinisci.mjs', 'risorse.sh']) {
  cpSync(join(ricetta, f), join(radiceArchivio, 'ricetta', f));
}
cpSync(join(ricetta, 'LICENZE'), join(radiceArchivio, 'ricetta', 'LICENZE'), { recursive: true });
writeFileSync(join(radiceArchivio, 'LEGGIMI.txt'), `PDFViky: sorgente
=================

PDFViky è una versione modificata di PDFCraft (https://github.com/PDFCraftTool/pdfcraft),
distribuita con licenza GNU Affero General Public License versione 3 (codice/LICENSE).

codice/    il codice di questa versione, già modificato (PDFCraft più le modifiche di PDFViky)
ricetta/   ciò che serve per ricostruirla da capo: l'elenco delle modifiche (modifiche.patch), gli script
           e le istruzioni (ricetta/LEGGIMI.md). «bash ricetta/compila.sh <cartella di lavoro> <destinazione>»
           scarica PDFCraft alla revisione giusta, applica le modifiche e compila.

In codice/ mancano solo i motori già compilati di altri progetti (PyMuPDF, LibreOffice, PDF.js, PDFium,
Tesseract, i caratteri…): sono usati senza modifiche, sono gli stessi file che l'app scarica nel browser,
e compila.sh li riprende dal repository di PDFCraft. L'elenco con le licenze è nel file
legale/componenti-di-altri.txt dell'app.
`);
mkdirSync(join(out, 'sorgente'), { recursive: true });
const archivio = join(out, 'sorgente', 'pdfviky-sorgente.tar.gz');
// date e ordine fissi: lo stesso sorgente dà lo stesso archivio, così le pubblicazioni non lo ricaricano ogni volta
execFileSync('tar', ['--sort=name', '--mtime=2026-01-01 00:00:00Z', '--owner=0', '--group=0', '--numeric-owner',
  '-cf', join(lavoro, 'sorgente.tar'), '-C', lavoro, 'pdfviky-sorgente']);
execFileSync('gzip', ['-n', '-9', join(lavoro, 'sorgente.tar')]);
cpSync(join(lavoro, 'sorgente.tar.gz'), archivio);
rmSync(lavoro, { recursive: true, force: true });
console.log(`Archivio del sorgente: ${nelArchivio} file, ${(statSync(archivio).size / 1048576).toFixed(1)} MB.`);

// ------------------------------------------------------------------ 5. nella cartella dell'app
// Nella destinazione restano solo i file che non nascono dalla compilazione (LEGGIMI.md e copertina).
const DA_TENERE = new Set(['LEGGIMI.md', 'copertina.webp']);
mkdirSync(destinazione, { recursive: true });
for (const nome of readdirSync(destinazione)) {
  if (!DA_TENERE.has(nome)) rmSync(join(destinazione, nome), { recursive: true, force: true });
}
cpSync(out, destinazione, { recursive: true });

let file = 0;
let byte = 0;
let piuGrande = 0;
for (const p of cammina(destinazione)) {
  const s = statSync(p).size;
  file++;
  byte += s;
  if (s > piuGrande) piuGrande = s;
}
console.log(`PDFViky pronto in ${destinazione}: ${file} file, ${(byte / 1048576).toFixed(0)} MB, il più grande ${(piuGrande / 1048576).toFixed(1)} MB.`);
