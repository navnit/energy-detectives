#!/bin/sh
# Records every voice in voices.json into voice-candidates/ for listening,
# builds the listening page, and puts one of them in the app.
# Usage: sh scripts/voice/record-all.sh <voice-for-the-app> [python command]
set -e
APP_VOICE="$1"
RUN="${2:-uv run}"
for v in $(node -p "Object.keys(JSON.parse(require('fs').readFileSync('scripts/voice/voices.json','utf8')).voices).join(' ')"); do
  $RUN scripts/voice/generate.py "$v" --out "voice-candidates/$v"
done
node scripts/voice/use.mjs "$APP_VOICE"
node scripts/voice/audition.mjs
