# Energy Detectives

A science game about energy for primary school children (ages 7 to 11). Sixteen activities across all eight levels are built, ending with the Town Festival, and opened from the activity library (including a teacher demo mode for the Ramp Challenge and per-step lesson links).

- **Run it:** `npm install`, then `npm run dev` and open the address it prints.
- **Test it:** `npm test` (rules and screens) and `npm run typecheck`.
- **Build it:** `npm run build` writes a static site to `dist/`; `npm run preview` serves it.
- **Play it through in Chrome:** with the preview running, `npm run playthrough` checks the whole app at several window sizes, by keyboard, with reduced motion, and in demo mode.

## Sharing one device between students

Progress (the starts tried, the finding and the notebook) is kept in the browser on that device, with no accounts. For the next student, press and hold "Grown-ups" in the library and choose "Clear tries and notebook". It asks first. The device's settings (support, voice, reading aloud, movement) stay as they are.

To clear one activity only, open that activity's Notebook and choose "Start this activity again". It also asks first.

## The guide's voice

The guide's lines are recorded clips, one per line per voice, in `public/voice/<voice>/`. `src/voice/manifest.json` lists the voices and lines. The voice is chosen in the app's Grown-ups panel (press and hold "Grown-ups" in the library), which plays a hello in the voice you pick and remembers it on that device.

The clips are made on an Apple Silicon Mac with an open speech model (Qwen3-TTS, run locally with mlx-audio; nothing is sent to a service).

- **Voices** are described in words in `scripts/voice/voices.json`, which also names the usual voice (`default`). To add one, add its description there and run `uv run scripts/voice/design.py <name>`, which turns the description into a short reference recording in `scripts/voice/refs/`.
- **Record a voice:** `uv run scripts/voice/generate.py <name>`. It records each line a few times, checks every take by transcribing it back, and keeps the one with every word right at the calmest pace. What it measured is kept in `scripts/voice/reports/`.
- **After changing any wording:** `sh scripts/voice/record-all.sh --only-missing` records the new lines in every voice. `npm test` fails until every voice has every line; in the app, a line without a clip is read by the browser's own voice.
- A voice appears in the app's picker once it has a clip for every line.

The agreed screens are in `docs/design/ramp-ux/` and the build plan is in `docs/superpowers/plans/`.
