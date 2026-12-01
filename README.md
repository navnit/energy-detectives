# Energy Detectives

A science game about energy for primary school children. This first slice is one activity, the Ramp Challenge, with its activity library and a teacher demo mode.

- **Run it:** `npm install`, then `npm run dev` and open the address it prints.
- **Test it:** `npm test` (rules and screens) and `npm run typecheck`.
- **Build it:** `npm run build` writes a static site to `dist/`; `npm run preview` serves it.
- **Play it through in Chrome:** with the preview running, `npm run playthrough` checks the whole app at several window sizes, by keyboard, with reduced motion, and in demo mode.

## The guide's voice

The guide's lines are recorded clips in `public/voice/`, one per line, listed in `src/voice/manifest.json`. They are made on an Apple Silicon Mac with an open speech model (Qwen3-TTS, run locally with mlx-audio; nothing is sent to a service).

- **Voices** are described in words in `scripts/voice/voices.json`. `uv run scripts/voice/design.py <name>` turns a description into a short reference recording in `scripts/voice/refs/`.
- **Record the app's voice:** `uv run scripts/voice/generate.py <name>`. It records each line a few times, checks every take by transcribing it back, and keeps the one with every word right at the calmest pace.
- **Compare voices:** `sh scripts/voice/record-all.sh <name>` records every voice into `voice-candidates/` and builds `voice-candidates/index.html` to listen to them side by side. `node scripts/voice/use.mjs <name>` then puts any recorded voice in the app at once.
- **After changing any wording**, record again. `npm test` fails until every line has a clip; in the app, a line without a clip is read by the browser's own voice.

The agreed screens are in `docs/design/ramp-ux/` and the build plan is in `docs/superpowers/plans/`.
