#!/usr/bin/env bash
# Convenience wrapper: build (if needed) and feed a WAV into og.audiod.
#   ./tools/audio-feeder/feed.sh path/to/array.wav [--fast] [--loop] ...
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"
[ -d node_modules ] || npm install
npm run --silent build
exec node dist/cli.js "$@"
