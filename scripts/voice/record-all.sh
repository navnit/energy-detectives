#!/bin/sh
# Records every voice in voices.json. Add --only-missing to record just the lines
# a voice has no clip for yet (for example after adding one new line).
# Usage: sh scripts/voice/record-all.sh [--only-missing]
set -e
RUN="${VOICE_RUN:-uv run}"
for v in $(node -p "Object.keys(JSON.parse(require('fs').readFileSync('scripts/voice/voices.json','utf8')).voices).join(' ')"); do
  $RUN scripts/voice/generate.py "$v" "$@"
done
