# PDFViky: la ricetta

PDFViky è l'app dei PDF del Portale di tornil.it. È una **versione modificata di PDFCraft**
(https://github.com/PDFCraftTool/pdfcraft), un programma libero che lavora tutto nel browser: i file non vengono
inviati a nessun server.

In questa cartella non c'è il codice dell'app: c'è la **ricetta** per ricostruirla. Il risultato compilato sta in
`sito/` ed è quello che va online. `sito/` non si modifica a mano: si cambia la ricetta e si ricompila.

| File | A che cosa serve |
|---|---|
| `compila.sh` | Fa tutto: scarica PDFCraft alla revisione scelta, applica le modifiche, compila, rifinisce |
| `modifiche.patch` | Tutte le modifiche al codice di PDFCraft, in un file solo |
| `percorsi.mjs` | Riscrive i percorsi dei file per la cartella `/apps/pdfviky` (vedi sotto) |
| `risorse.sh` | Porta tra i file dell'app caratteri, motore e lingue dell'OCR, testi delle licenze |
| `rifinisci.mjs` | Dopo la compilazione: pezzi di LibreOffice, pulizia, elenco delle licenze, archivio del sorgente |

## La licenza, in parole semplici

PDFCraft è distribuito con la licenza **GNU AGPL versione 3**. Permette di usarlo, modificarlo e metterlo online,
anche con un altro nome, a queste condizioni:

1. **Chi usa PDFViky deve poter avere il sorgente della nostra versione**, senza costi. Per questo l'app ha la pagina
   «Licenza e sorgente» (la bilancia in alto a destra e il collegamento in fondo a ogni pagina) da cui si scarica
   `sorgente/pdfviky-sorgente.tar.gz`. L'archivio lo prepara `rifinisci.mjs` a ogni compilazione.
2. **Bisogna dire che è una versione modificata**, di che cosa, e quando è stata modificata. Lo dice la stessa pagina
   (i dati stanno in `src/config/pdfviky.ts`, dentro `modifiche.patch`).
3. **La nostra versione resta AGPL**: chiunque la riceva ha gli stessi diritti.
4. **Le note di licenza degli altri componenti restano**: sono in `legale/componenti-di-altri.txt` e nei file
   `LICENSE` accanto ai componenti.

Quindi, finché PDFViky è online, **non vanno tolti**: la pagina «Licenza e sorgente», i collegamenti che ci portano,
la cartella `legale/` e l'archivio in `sorgente/`. Se si cambia il codice va ricompilato tutto, così l'archivio
corrisponde a ciò che è online.

Il nome e il logo di PDFCraft non sono compresi nella licenza: per questo l'app si chiama PDFViky, ha un suo segno e
cita PDFCraft solo per dire da dove viene.

Le licenze dei componenti inclusi (PyMuPDF e CoherentPDF: AGPL; pdf2docx: GPL 3; LibreOffice e Pyodide: MPL 2;
PDF.js, qpdf, Tesseract: Apache 2; il resto MIT, BSD, ISC; i caratteri: SIL OFL) sono state lette dai pacchetti
stessi e sono compatibili con l'AGPL. Questo è il risultato di un controllo tecnico, **non un parere legale**.

## Come si ricompila

Servono git, Node 22, npm, curl, tar e Internet. La cartella di lavoro sta **fuori** dal repository (supera 1 GB).

```bash
bash compila.sh ~/pdfviky-lavoro
```

Dura qualche minuto e riscrive `sito/` (circa 360 MB, 1 600 file, nessuno sopra i 17 MB). Poi si prova come
ogni altra app (`npm run build`, server locale, `http://127.0.0.1:8000/apps/pdfviky/`) e si salva su git.

La stessa ricetta dà gli stessi file: la data scritta nell'app e il nome della compilazione sono fissi
(`VERSIONE` e `DATA` in `compila.sh`). Così una pubblicazione non ricarica 360 MB se non è cambiato niente.

## Che cosa è stato cambiato rispetto a PDFCraft

- **Nome e marchio**: PDFViky al posto di PDFCraft nei testi; icona nuova; tolti logo, immagine di anteprima, profili
  social, pagina dei contatti e modulo di contatto (erano quelli della squadra di PDFCraft).
- **Lingua**: si compila solo l'italiano (`src/lib/i18n/config.ts`). Le altre 17 lingue restano nel sorgente.
- **Niente siti esterni mentre lo si usa**: PDFCraft scaricava il motore OCR e le sue lingue da cdn.jsdelivr.net,
  i caratteri Noto da GitHub e simili, e chiedeva a GitHub se c'erano aggiornamenti. Ora tutto sta tra i file
  dell'app (`risorse.sh`) e il controllo degli aggiornamenti è spento.
- **Percorsi**: PDFCraft chiama molti suoi file dalla radice del sito (`/workers/…`, `/fonts/…`), cosa che funziona
  solo se l'app occupa tutto il sito. `percorsi.mjs` li riscrive con `/apps/pdfviky` davanti. È ripetibile e si
  ferma ai file scritti da PDFCraft (non tocca i motori compilati).
- **LibreOffice** (conversioni da Word, Excel, PowerPoint, RTF): i suoi due file (147 e 100 MB) restano compressi e
  sono divisi in pezzi da 16 MB; il browser li riunisce e li espande (`src/lib/utils/asset-loader.ts`). Il cancello
  di tornil non comprime i file, e GitHub non accetta file sopra i 100 MB.
- **Cartelle senza parentesi quadre**: Next chiama `[locale]` le cartelle dei pezzi delle pagine; `rifinisci.mjs`
  le rinomina (`_locale_`) e aggiorna i riferimenti, perché non tutti i server le trattano allo stesso modo.
- **OCR**: aggiunto l'italiano, che è la lingua di partenza. Corretto un difetto di PDFCraft: con la libreria
  Tesseract.js 6 il PDF «ricercabile» usciva senza testo.
- **DjVu in PDF: spento.** Dipende dalla libreria DjVu.js, che PDFCraft scarica da djvu.js.org a ogni uso. Per
  riaccenderlo: compilare DjVu.js dal suo sorgente (https://github.com/RussCoder/djvujs, licenza GPL 2 o successive),
  mettere `djvu.js` in `public/djvu/` e togliere `disabled: true` in `src/config/tools.ts`.
- **Marca temporale: spenta.** Una marca temporale vale solo se la rilascia un servizio di marcatura riconosciuto, e
  lo strumento di PDFCraft non ne interroga nessuno. Per riaccenderlo: collegarlo a un servizio vero (protocollo
  RFC 3161), far passare la sua risposta nel PDF e togliere `disabled: true` in `src/config/tools.ts`.
- **Strumenti spenti**: `disabled: true` li toglie anche dalla ricerca, dallo Studio e dal flusso di lavoro, dove
  PDFCraft li lasciava.
- **Dentro il Portale**: lo script `/assets/tornil-app.js` segna l'apertura; per le conversioni da Office compare
  un avviso con il tasto «Apri in una scheda a parte» (`src/components/common/AvvisoSchedaAParte.tsx`).
- **Pagine**: «Riservatezza» riscritta (quella di PDFCraft parlava a nome di chi gestisce il loro sito); nuova
  pagina «Licenza e sorgente»; tolti mappa del sito, robots e manifest (l'app sta dietro l'accesso).
- **Testata**: il menu orizzontale parte da 1024 px, perché le voci in italiano sono più lunghe.

## Perché le conversioni da Office vogliono una scheda a parte

LibreOffice ha bisogno di «memoria condivisa», che il browser concede solo a una pagina isolata dalle altre.
Aperta in una scheda sua, PDFViky si isola da sola (`coi-serviceworker.js`, già in PDFCraft). Dentro il riquadro
del Portale non può: dovrebbe essere isolato anche il Portale, cioè tutto il sito. Nel riquadro funzionano
comunque i file `.docx`, `.xlsx` e `.csv` (strada di riserva di PDFCraft, senza LibreOffice); per `.doc`, `.xls`,
`.odt`, `.ppt`, `.pptx` e `.rtf` serve la scheda a parte.

## Aggiornare a un PDFCraft più nuovo

1. In `compila.sh` cambiare `REVISIONE` (e `VERSIONE`, `DATA`); in `modifiche.patch` i dati di
   `src/config/pdfviky.ts` (`origine` e `modificato`).
2. Lanciare `compila.sh`. Se `git apply` rifiuta la patch, PDFCraft ha cambiato uno dei file toccati: si applica
   a mano nella cartella di lavoro, si controlla con `npx tsc --noEmit`, e si rigenera la patch con
   `git diff <REVISIONE> > modifiche.patch` (prima di `percorsi.mjs` o dopo: è lo stesso, lo script è ripetibile).
3. Cercare nel codice nuovo altri indirizzi esterni (`grep -rn "https://" src public/workers`) e altri percorsi
   dalla radice: `compila.sh` si ferma se trova quelli già noti, non quelli nuovi.
4. Riprovare almeno: unire, comprimere, OCR in italiano, Word in PDF in una scheda a parte, PDF in Word.

## Limiti

- **Pesa circa 360 MB.** Chi lo usa scarica solo ciò che serve allo strumento aperto: una pagina è 1–2 MB,
  l'OCR circa 6 MB, i motori Python fino a 60 MB, LibreOffice 77 MB (una volta, poi resta nel browser).
- I percorsi sono legati a `/apps/pdfviky`.
- Lo **Studio**, il **flusso di lavoro** e parte dei messaggi degli strumenti sono in inglese anche in PDFCraft.
- La firma remota contatta il servizio scelto da chi la usa: è il suo mestiere.
- Le «domande frequenti» e le descrizioni degli strumenti sono le traduzioni italiane di PDFCraft, non riviste.
