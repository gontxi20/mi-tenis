#!/usr/bin/env bash
# Revisión diaria de la RFET desde un ordenador local (iSQUAD bloquea GitHub Actions).
# El id del jugador NO va en el repo: lo pone la tarea programada en RFET_ID_JUGADOR.
set -uo pipefail

# En Windows (Git Bash) node no siempre está en el PATH de la tarea programada
command -v node >/dev/null 2>&1 || export PATH="/c/Program Files/nodejs:$PATH"

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG="$REPO/.rfet.log"

{
  echo "===== $(date '+%F %T') ====="
  cd "$REPO" || exit 1

  if [ -z "${RFET_ID_JUGADOR:-}" ]; then
    echo "::error title=RFET::Falta RFET_ID_JUGADOR (se define en la tarea programada)"
    exit 1
  fi

  git pull --rebase --autostash || { echo "git pull falló"; exit 1; }

  node scripts/rfet.mjs || { echo "rfet.mjs falló"; git checkout -- data/federado.json 2>/dev/null; exit 1; }

  if git diff --quiet -- data/federado.json; then
    echo "Sin cambios en data/federado.json"
  else
    git add data/federado.json
    git commit -m "Revisión RFET $(date +%F)" || exit 1
    git push || { echo "git push falló"; exit 1; }
    echo "Subido a GitHub"
  fi
} >> "$LOG" 2>&1
