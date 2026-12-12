#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:/Library/Frameworks/Python.framework/Versions/3.12/bin:$PATH"
url="http://127.0.0.1:${AURORA_PORT:-5173}/"
if curl -fsS --max-time 2 "$url" 2>/dev/null | grep -q 'AURORA'; then
  open "$url"
  exit 0
fi
if ! command -v npm >/dev/null && [[ -x .local/bin/npm ]]; then
  export PATH="$PWD/.local/bin:$PATH"
fi
if ! command -v npm >/dev/null || ! command -v node >/dev/null; then
  echo "Install Node.js 24 with npm from https://nodejs.org then run again."
  read -k1
  exit 1
fi
[[ -x node_modules/.bin/vite ]] || npm ci || exit 1
npm run dev -- --open
