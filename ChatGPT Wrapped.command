#!/bin/bash
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

project=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' 2>/dev/null; then
  printf 'Instala Python 3.9 o posterior y vuelve a abrir el lanzador.\n' >&2
  exit 1
fi

if [ "$#" -gt 0 ]; then
  export_path=$1
  shift
else
  export_path=$(osascript -e 'POSIX path of (choose file with prompt "Elige el ZIP de exportación de ChatGPT")') || exit 0
fi

viewer=$(python3 "$project/skills/ai-wrapped/scripts/wrapped.py" --lang es --chatgpt-export "$export_path" "$@")
open "$viewer"
