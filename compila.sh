#!/usr/bin/env bash
# PDFViky: ricostruisce l'app da capo.
#
#   bash compila.sh <cartella di lavoro> [destinazione]
#
# La cartella di lavoro sta FUORI da questo repository (pesa più di 1 GB): lì viene scaricato PDFCraft alla
# revisione indicata qui sotto, con le modifiche di PDFViky applicate sopra. La destinazione, se non è indicata,
# è sito/ di questo repository. Servono git, Node 22, npm, curl, tar e una connessione a Internet
# (GitHub, npm e Google Fonts, solo durante la compilazione).
set -euo pipefail

QUI="$(cd "$(dirname "$0")" && pwd)"
LAVORO="${1:?Indica la cartella di lavoro, fuori dal repository (es. ~/pdfviky-lavoro)}"
DESTINAZIONE="${2:-$QUI/sito}"

# ---- Che cosa si compila. Per aggiornare PDFViky a un PDFCraft più nuovo si cambia REVISIONE (vedi LEGGIMI.md).
ORIGINE="https://github.com/PDFCraftTool/pdfcraft"
REVISIONE="98e89d4ac5f9a24f21b6d9317ab857aba64745ed"
BASE="/apps/pdfviky"            # la cartella dell'app nel sito: dev'essere quella del Portale
VERSIONE="2026.11.12-${REVISIONE:0:7}"
DATA="2026-11-12T00:00:00.000Z" # data scritta nell'app: fissa, così la stessa ricetta dà gli stessi file

mkdir -p "$LAVORO"
LAVORO="$(cd "$LAVORO" && pwd)"
mkdir -p "$DESTINAZIONE"
DESTINAZIONE="$(cd "$DESTINAZIONE" && pwd)"

echo "== 1. Sorgente di PDFCraft alla revisione ${REVISIONE:0:12}"
if [ ! -d "$LAVORO/.git" ]; then
  git clone --quiet "$ORIGINE" "$LAVORO"
fi
cd "$LAVORO"
git cat-file -e "$REVISIONE^{commit}" 2>/dev/null || git fetch --quiet origin
git checkout --quiet --force "$REVISIONE"
# via i resti di una compilazione precedente; node_modules e le risorse già scaricate si tengono
git clean -fdq -e node_modules -e public/fonts -e public/tesseract

echo "== 2. Modifiche di PDFViky"
git apply --whitespace=nowarn "$QUI/modifiche.patch"
node "$QUI/percorsi.mjs" "$LAVORO" "$BASE"

echo "== 3. Dipendenze e risorse locali"
# DOCKER_BUILD=true dice agli script di PDFCraft di non espandere LibreOffice (247 MB che qui non servono)
DOCKER_BUILD=true npm ci --no-audit --no-fund
bash "$QUI/risorse.sh" "$LAVORO"

echo "== 4. Compilazione"
rm -rf out .next
BASE_PATH="$BASE" NEXT_PUBLIC_BASE_PATH="$BASE" DISABLE_UPDATE_CHECK=true \
  APP_VERSION="$VERSIONE" BUILD_DATE="$DATA" NEXT_TELEMETRY_DISABLED=1 npx next build
node scripts/ensure-pdfjs-viewer-js.js out

echo "== 5. Rifinitura e copia in $DESTINAZIONE"
node "$QUI/rifinisci.mjs" "$LAVORO" "$QUI" "$DESTINAZIONE"

# Nessun indirizzo di altri siti deve restare tra ciò che l'app scarica da sola
# (gli indirizzi predefiniti dentro la libreria Tesseract restano nel codice ma non vengono usati: l'app indica i suoi)
if grep -rlE "cdn\.jsdelivr\.net/gh/googlefonts|raw\.githack\.com|raw\.githubusercontent\.com/googlefonts|djvu\.js\.org|unpkg\.com/@aspect" \
     "$DESTINAZIONE/_next" "$DESTINAZIONE/workers" >/dev/null 2>&1; then
  echo "ATTENZIONE: nei file compilati è rimasto un indirizzo esterno. Controlla le modifiche." >&2
  exit 1
fi
echo "Fatto."
