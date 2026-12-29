# PDFViky

Strumenti per i PDF che lavorano tutti dentro il browser. È una versione modificata di [PDFCraft](https://github.com/PDFCraftTool/pdfcraft).

- `LEGGIMI.md`, `compila.sh`, `modifiche.patch`: la ricetta per ricostruirla
- `sito/`: il risultato compilato, che non si modifica a mano
- `LICENZE/`: testi e sorgenti dei componenti di altri

## Compilare e provare

```bash
bash compila.sh ~/pdfviky-lavoro
```

## Controlli e pubblicazione

Ogni push su `main` che tocca `sito/` esegue i controlli (`.github/workflows/verifica.yml`) e poi pubblica su Aruba, nella cartella
`_privato/apps/pdfviky/` del sito. Per pubblicare servono i Secrets `FTP_SERVER`, `FTP_USERNAME` e `FTP_PASSWORD`: finché mancano,
il flusso controlla soltanto. Dopo il caricamento il flusso rilegge dal server la versione pubblicata.

Se una pubblicazione va male: si legge il passo in errore in Actions, si corregge e si fa un nuovo push. Per tornare
indietro si annulla il commit con `git revert`.

## Licenza

GNU AGPL 3.0 (`LICENSE`). Componenti di altri: `sito/legale/componenti-di-altri.txt` e `LICENZE/SORGENTI.md`.
