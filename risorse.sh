#!/usr/bin/env bash
# PDFViky: porta tra i file dell'app ciò che PDFCraft scaricava da altri siti mentre lo si usa
# (caratteri Noto, motore e lingue del riconoscimento del testo) e i testi delle licenze.
#
# Uso: risorse.sh <cartella del sorgente, con node_modules già installato>
set -euo pipefail

SORGENTE="$(cd "$1" && pwd)"
PUB="$SORGENTE/public"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

scarica() { # scarica <indirizzo> <file>   (salta se c'è già)
  [ -s "$2" ] && return 0
  curl -fsSL --retry 4 --retry-delay 3 --max-time 300 -o "$2.parziale" "$1"
  mv "$2.parziale" "$2"
}

# ---- Caratteri Noto (SIL Open Font License 1.1), dalle raccolte ufficiali di Google Fonts su GitHub
NOTO="https://raw.githubusercontent.com/googlefonts/noto-fonts/main"
CJK="https://raw.githubusercontent.com/googlefonts/noto-cjk/main"
mkdir -p "$PUB/fonts"
scarica "$NOTO/hinted/ttf/NotoSans/NotoSans-Regular.ttf"                         "$PUB/fonts/NotoSans-Regular.ttf"
scarica "$NOTO/hinted/ttf/NotoSansArabic/NotoSansArabic-Regular.ttf"             "$PUB/fonts/NotoSansArabic-Regular.ttf"
scarica "$NOTO/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Regular.ttf"             "$PUB/fonts/NotoSansHebrew-Regular.ttf"
scarica "$NOTO/hinted/ttf/NotoSansThai/NotoSansThai-Regular.ttf"                 "$PUB/fonts/NotoSansThai-Regular.ttf"
scarica "$NOTO/unhinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf"   "$PUB/fonts/NotoSansDevanagari-Regular.ttf"
scarica "$CJK/Sans/OTF/TraditionalChinese/NotoSansCJKtc-Regular.otf"             "$PUB/fonts/NotoSansCJKtc-Regular.otf"
scarica "$CJK/Sans/OTF/Japanese/NotoSansCJKjp-Regular.otf"                       "$PUB/fonts/NotoSansCJKjp-Regular.otf"
scarica "$CJK/Sans/OTF/Korean/NotoSansCJKkr-Regular.otf"                         "$PUB/fonts/NotoSansCJKkr-Regular.otf"
scarica "$NOTO/LICENSE"                                                          "$PUB/fonts/OFL-Noto.txt"
scarica "$CJK/Sans/LICENSE"                                                      "$PUB/fonts/OFL-NotoCJK.txt"

# ---- Riconoscimento del testo: Tesseract.js (Apache-2.0), dai pacchetti npm già installati
T="$PUB/tesseract"
mkdir -p "$T/core" "$T/lingue"
cp "$SORGENTE/node_modules/tesseract.js/dist/worker.min.js" "$T/worker.min.js"
cp "$SORGENTE/node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt" "$T/worker.min.js.LICENSE.txt"
cp "$SORGENTE/node_modules/tesseract.js/LICENSE.md" "$T/LICENZA-tesseract.js.txt" 2>/dev/null \
  || cp "$SORGENTE/node_modules/tesseract.js/LICENSE" "$T/LICENZA-tesseract.js.txt"
# l'app usa solo il motore «LSTM»: servono le due varianti con quel nome (con e senza SIMD)
cp "$SORGENTE/node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js" \
   "$SORGENTE/node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js" "$T/core/"
cp "$SORGENTE/node_modules/tesseract.js-core/LICENSE" "$T/core/LICENZA-tesseract.js-core.txt"

# Le lingue offerte dall'attrezzo OCR. I dati stanno nei pacchetti npm @tesseract.js-data/<lingua> (Apache-2.0):
# si scarica l'archivio del pacchetto e se ne estrae un file solo, senza eseguire nulla.
for lingua in ita eng chi_sim chi_tra jpn kor spa fra deu por ara hun ori; do
  destinazione="$T/lingue/$lingua.traineddata.gz"
  [ -s "$destinazione" ] && continue
  (cd "$TMP" && npm pack --silent "@tesseract.js-data/$lingua" >/dev/null)
  tar -xzf "$TMP"/tesseract.js-data-"$lingua"-*.tgz -C "$TMP" "package/4.0.0_best_int/$lingua.traineddata.gz"
  mv "$TMP/package/4.0.0_best_int/$lingua.traineddata.gz" "$destinazione"
  rm -rf "$TMP/package" "$TMP"/tesseract.js-data-"$lingua"-*.tgz
done

# ---- Testi di legge
mkdir -p "$PUB/legale"
cp "$SORGENTE/LICENSE" "$PUB/legale/AGPL-3.0.txt"

echo "Risorse pronte:"
du -sh "$PUB/fonts" "$T" "$PUB/legale"
