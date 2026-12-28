#!/bin/sh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v node >/dev/null || { echo "Cài Node.js 24 tại https://nodejs.org/ rồi mở lại"; exit 1; }
exec node scripts/start-team.mjs
