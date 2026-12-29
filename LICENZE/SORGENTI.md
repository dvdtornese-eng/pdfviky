# Sorgenti dei componenti di altri

Completa l'elenco di `sito/legale/componenti-di-altri.txt`. I motori sono usati compilati, così come li distribuiscono
i loro progetti; qui sotto c'è il sorgente della versione usata, dove il progetto la dichiara.

| Componente | Licenza | Sorgente |
|---|---|---|
| PDFCraft, revisione `98e89d4` (la base di PDFViky) | AGPL-3.0 | https://github.com/PDFCraftTool/pdfcraft/tree/98e89d4ac5f9a24f21b6d9317ab857aba64745ed |
| Modifiche di PDFViky | AGPL-3.0 | `modifiche.patch`, e il codice completo in `sito/sorgente/pdfviky-sorgente.tar.gz` |
| PyMuPDF 1.26.3 | AGPL-3.0 | https://github.com/pymupdf/PyMuPDF/tree/1.26.3 |
| MuPDF, compilato dentro PyMuPDF 1.26.3 | AGPL-3.0 | https://github.com/ArtifexSoftware/mupdf (versione indicata dal sorgente di PyMuPDF 1.26.3) |
| pymupdf4llm 0.0.27 | AGPL-3.0 | https://github.com/pymupdf/pymupdf4llm/tree/v0.0.27 |
| pdf2docx 0.5.8 | GPL-3.0 | https://github.com/ArtifexSoftware/pdf2docx/tree/v0.5.8 |
| CoherentPDF per browser, modificato da BentoPDF | AGPL-3.0 | originale: https://github.com/coherentgraphics/coherentpdf.js; versione modificata: https://github.com/alam00000/bentopdf. PDFCraft non indica la revisione esatta |
| PDFium, nel motore dell'editor diretto | BSD a tre clausole e Apache-2.0 | https://github.com/alam00000/bentopdf-pdfium; testo in `PDFium.txt` |
| LibreOffice per browser, in @matbee/libreoffice-converter 2.6.0 | MPL-2.0 | https://github.com/matbeedotcom/libreoffice-document-converter (come si compila: `docs/API.md` lì dentro); LibreOffice: https://git.libreoffice.org/core. Il pacchetto non indica la revisione esatta di LibreOffice; testo in `MPL-2.0.txt` |
| Pyodide 0.28.0a3, con Python 3.13.2 | MPL-2.0 e Python Software Foundation License | https://github.com/pyodide/pyodide/tree/0.28.0a3; testo in `MPL-2.0.txt` |
| qpdf 11.7.0 | Apache-2.0 | https://github.com/qpdf/qpdf/tree/v11.7.0 |
| tesseract.js-core 6.0.0 | Apache-2.0 | https://github.com/naptha/tesseract.js-core |
| Inter, JetBrains Mono | SIL OFL 1.1 | testi in `OFL-Inter.txt` e `OFL-JetBrainsMono.txt` |
