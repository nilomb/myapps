#!/bin/sh
set -eu
cd "$(dirname "$0")"

required="index.html styles.css app.js favicon.svg .nojekyll"
for file in $required; do
  if [ ! -f "$file" ]; then
    echo "Manca $file" >&2
    exit 1
  fi
done

python3 - <<'PY'
from pathlib import Path
html = Path("index.html").read_text(encoding="utf-8")
js = Path("app.js").read_text(encoding="utf-8")
needed = [
    "Indice delle pagine",
    "https://nilomb.github.io/puerto-rico-2014/",
    "https://nilomb.github.io/flip7/",
    "https://nilomb.github.io/corinth/",
    "https://nilomb.github.io/Decrypto-multiplayer-main/",
    "https://nilomb.github.io/decrypto-italiano/",
    "https://nilomb.github.io/wavelita/",
]
missing = [item for item in needed if item not in html and item not in js]
if missing:
    raise SystemExit("Mancano riferimenti: " + ", ".join(missing))
excluded = ["decrypto-scoresheet", "PianoAlimentare", "https://nilomb.github.io/Decrypto-multiplayer/"]
for item in excluded:
    if item in html:
        raise SystemExit("Pagina esclusa presente in index.html: " + item)
print("Build ok: sito statico pronto in root.")
PY
