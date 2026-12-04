#!/usr/bin/env bash
set -eu

selection=${1:-both}
case "$selection" in
  codex|claude|both) ;;
  *) printf 'Usage: bash install.sh [codex|claude|both]\n' >&2; exit 2 ;;
esac
if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' 2>/dev/null; then
  printf 'Install Python 3.9 or newer to run AI Wrapped.\n' >&2
  exit 1
fi

here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
source_dir="$here/skills/ai-wrapped"

install_skill() (
  parent=$1
  target="$parent/ai-wrapped"
  mkdir -p -- "$parent"
  if [ -e "$target" ] || [ -L "$target" ]; then
    if [ -d "$target" ] && diff -qr -x __pycache__ -- "$source_dir" "$target" >/dev/null; then
      printf 'Already installed at %s\n' "$target"
      exit 0
    fi
    printf '%s already exists. Move that copy first to install this version.\n' "$target" >&2
    exit 1
  fi
  temp=$(mktemp -d "$parent/.ai-wrapped.XXXXXX")
  trap 'rm -r -- "$temp"' EXIT
  mkdir -p -- "$temp/ai-wrapped/scripts"
  cp -R -- "$source_dir/SKILL.md" "$source_dir/assets" "$temp/ai-wrapped/"
  cp -- "$source_dir/scripts/wrapped.py" "$temp/ai-wrapped/scripts/"
  mv -- "$temp/ai-wrapped" "$target"
  printf 'Installed at %s\n' "$target"
)

if [ "$selection" = codex ] || [ "$selection" = both ]; then
  install_skill "$HOME/.agents/skills"
fi
if [ "$selection" = claude ] || [ "$selection" = both ]; then
  install_skill "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"
fi
printf '\nOpen a new agent session. Use $ai-wrapped in Codex or /ai-wrapped in Claude Code.\n'
