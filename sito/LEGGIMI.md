# PDFViky (app del Portale di tornil)

Tutto per i PDF, dentro il browser: unire, dividere, comprimere, convertire, firmare, proteggere, riconoscere il
testo. 130 strumenti; i file non vengono inviati a nessun server.

**Questa cartella è compilata: non si modifica a mano.** Nasce da `compila.sh`, nella radice del repository. Lì c'è anche il
`LEGGIMI.md` che spiega che cosa è stato cambiato, come si ricompila e come si aggiorna.

PDFViky è una versione modificata di **PDFCraft** (https://github.com/PDFCraftTool/pdfcraft), distribuita con
licenza **GNU AGPL 3.0**. La licenza chiede che chi usa l'app possa scaricarne il sorgente: per questo esistono la
pagina «Licenza e sorgente» dell'app, la cartella `legale/` (testo della licenza ed elenco dei componenti di altri)
e l'archivio `sorgente/pdfviky-sorgente.tar.gz`. **Finché l'app è online non vanno tolti.**

## Che cosa c'è qui dentro

- `it/`, `index.html`, `_next/`: le pagine e il codice dell'app (Next.js, esportazione statica, solo italiano).
- `workers/`, `pymupdf-wasm/`, `libreoffice-wasm/`, `qpdf.*`, `coherentpdf.browser.min.js`, `tesseract/`,
  `direct-pdf-editor/`, `pdfjs-viewer/`, `pdfjs-annotation-viewer/`, `web/`: i motori che fanno il lavoro.
- `fonts/`: i caratteri usati dentro i PDF.
- `coi-serviceworker.js`: isola la pagina quando è aperta in una scheda a parte (serve a LibreOffice).
- `legale/`, `sorgente/`: licenza, componenti di altri, sorgente.

## Come si prova

1. `npm run build`, poi `php -S 127.0.0.1:8000 -t dist strumenti/server-locale.php`.
2. In una scheda a parte, `http://127.0.0.1:8000/apps/pdfviky/`: unire due PDF, comprimere, OCR in italiano di
   un'immagine, «Word in PDF» (parte LibreOffice: 77 MB la prima volta), «PDF in Word».
3. Dal Portale (`#/app/pdfviky`): unire due PDF; in «Word in PDF» deve comparire l'avviso «Apri in una scheda a parte».
4. `TORNIL_UTENTE=... TORNIL_PASSWORD=... python3 strumenti/prova-pdfviky.py` controlla che il cancello del sito
   serva i file giusti, con il tipo giusto, e che non restino indirizzi di altri siti.

## Limiti

- **Conversioni da Office dentro un riquadro**: funzionano `.docx`, `.xlsx` e `.csv`; per gli altri formati serve la
  scheda a parte (l'app lo dice e offre il tasto).
- **«DjVu in PDF» è spento**: dipendeva da una libreria scaricata da un altro sito.
- **«Marca temporale» è spenta**: non si rivolgeva a un servizio di marcatura riconosciuto.
- I percorsi sono legati a `/apps/pdfviky`: con un altro indirizzo non funziona.
- Lo Studio, il flusso di lavoro e parte dei messaggi sono in inglese, come in PDFCraft.
