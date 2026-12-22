# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Energy Detectives: a science game about energy for primary school children (ages 7 to about 11), used by a child alone and by a teacher at a classroom projector. It is a static single-page app (Vite, React, TypeScript) with no server, no accounts and no network requests after load. Sixteen activities are built: Evidence Hunt and Kitchen Clues, Level 1 (both in `src/evidence/`: one hunt, two settings), Scan the Town, Level 2 (`src/scan/`), and in Level 3, Waiting or Happening? (`src/sort/`: let four stored things go, then sort cards into waiting and happening now) the Ramp Challenge (`src/ramp/`), and the Elastic Launcher (`src/launcher/`: squash a spring, the car stops short, on the mat or past it; distances 1 : 2 : 3 like the Ramp) and the Wind-up Toy (`src/windup/`: wind a robot one to three turns; Explain has the first multi-tile question and asks where the winding energy came from) and Battery and Torch (`src/torch/`: a torch drawn cut open; big, medium and tiny batteries; Explain builds a three-step chain) and Fuel for the Detective (`src/fuel/`: every snack works the same, never one food better than another; Explain ends on energy never being used up). Level 3 is complete. Level 4 has Where Did It Go? (`src/follow/`: seven short cases; watch, then tap where the energy came from and where it went to draw an arrow; one case is reversed so the direction is reasoned, not remembered). Level 5 has Shapeshifter Workshop (`src/shift/`: pick the machine for a job, and a wrong machine still runs and shows what it makes; the wanted output, with the others acknowledged; transfer, change or both). Level 6 has Chain Builder (`src/chain/`: build two- and three-stage chains, fill a missing link, fix a chain by swapping tiles, and build a branch for a mixer). Level 7 has The Stopped Car (`src/car/`: push a toy car and find three clues to where its energy went; ten tokens move, frame by frame with the car, from Moving into Warming and Sound and are counted; the same push on a smooth floor and a carpet; Explain answers a case-file note that the energy vanished) and Ten Tokens (`src/tokens/`: guess, then watch a swing, a bell and a bouncing ball slow down and send their ten tokens into warming and sound; a fan sends ten electrical tokens into moving air, warming and sound; two fans compared; every split is labelled a model). Level 8 has Spark Town (`src/town/`: seven jobs on a town map; for each, choose an energy source and a device and try them; a wrong device says what it gives out, a wrong source says why it cannot work there; every scientifically valid pair is accepted, and the chain question follows the pair chosen; the place is drawn working once fixed) and The Town Festival (`src/festival/`, the last challenge: get the lights, the music and the ride ready on the town green at night; each station asks for a source that is there tonight, then everything that comes out (the wanted output and the warming or sound too), then its energy chain, each part only after the one before; starting the festival closes the case and opens the Energy Detective title with one fixed finding per level, ticked where a case in that level is closed; the title never depends on other activities). Plus the activity library (`src/library/`). Within a level, `ACTIVITIES` order is the recommended order: Waiting or Happening? comes before the Ramp because it teaches stored versus in action and the word "potential", which the Ramp's lens relies on. All eight planned levels are built.

## Commands

```bash
npm run dev                                   # dev server, http://localhost:5173
npm test                                      # all tests (vitest run)
npx vitest run src/ramp/state.test.ts         # one file
npx vitest run src/ramp -t "double tap"       # tests matching a name
npm run typecheck                             # tsc -b (plain `tsc --noEmit` checks nothing: the tsconfig uses project references)
npm run lint                                  # oxlint
npm run build && npm run preview -- --port 4173 --strictPort
npm run playthrough                           # real-Chrome checks against the preview on :4173
```

`npm run playthrough` drives installed Chrome (playwright-core, `channel: 'chrome'`) through the whole app: three window sizes, keyboard only, reduced motion, demo mode, voices, resets. It prints `ok`/`FAIL` lines and exits non-zero on failure. Pass a folder as the second argument to keep screenshots: `node scripts/playthrough.mjs http://localhost:4173/ /tmp/shots`. `scripts/shots.mjs <out-dir> <base-url> <steps-file>` takes ad-hoc screenshots.

Run the play-through for anything touching focus, audio, layout or dialogs. jsdom has passed tests for behaviour that was broken in a real browser (lost focus after a modal closed, a held key closing a dialog).

## Architecture

**Logic is separate from drawing.** Everything a test can check without a screen is a pure module; components only draw state and dispatch actions.

**Each activity is a folder with the same parts:** `model.ts` (what is in it), `state.ts` (one reducer for the whole activity, including a `memory` of what the child has done), `copy.ts` (all wording, the function that picks the guide's line, and the list of every line that can be spoken), and an `…Activity.tsx` that wires the reducer to saving, voice, focus and the screens. What every activity shares lives in `src/ui/activity.tsx`: the header with its steps, the guide's row and voice (`useGuideVoice`), focus handling (`useFocusOnGuide`) and the notebook frame with "Start this activity again". Shared wording is in `src/ui/shared-copy.ts`; shared layout styles are in `src/styles/activity.css`.

Energy tiles are the same everywhere: names, captions and shapes in `ENERGY_TILE` (`src/ui/shared-copy.ts`), colours in `src/ui/tiles.ts` (`tileInfo(form)`). Scan the Town (Level 2) is where the names are taught: scan seven things in a living room, name six pictures, then put tiles in "Goes in" and "Comes out" for a fan and a TV (`applianceFeedback` in `src/scan/state.ts`).

The two Level 1 hunts share one screen (`EvidenceActivity`) and one set of rules (`makeEvidenceReducer`). Each is a `HuntPack` in `src/evidence/packs.ts`: its things and what each shows (`model.ts`), its wording (`copy.ts`), and its two pictures (`Scenes.tsx`, `KitchenScenes.tsx`). A third setting would be a third pack.

Check new drawings in close-up, not at screen size (a 2x clipped screenshot of each object, idle and acting, with its label hidden): would a seven-year-old name it without the label? Many first drafts did not read as the thing they were meant to be (a banana drawn as a thin crescent, a sandwich as stacked planks, a stretched band as a dumbbell). Animations must move the way the real thing would: parts that move together are drawn from one frame-by-frame value (`usePlayback` in `src/ui/usePlayback.ts`: a catapult's band carries its stone, a ball rolls along a slope's surface, not through it), rolling things turn as they roll, and something inside a container is drawn back to front (container back, the thing, the water over it, the container's front edge). Check them as a strip of frames, not only the start and end. Label an object in a picture only where the guide or a button names it and the picture alone does not (`src/ui/SceneLabel.tsx`, plain text, never a pill).

To add an activity: add its key and progress shape to `src/lib/storage.ts` (`Saved`, `ActivityKey`, `activityStatus`, validation in `loadSaved`), its steps in `ACTIVITY_STEPS` (`src/lib/route.ts`), a route in `App.tsx` passing `startStep`, its step labels in `src/library/Lessons.tsx`, an entry with `href` and `saved` in `ACTIVITIES` in `src/library/copy.ts`, its lines in `allVoiceLines()`, and a section in `scripts/playthrough.mjs`. Its component saves through `useCaseRecord`, never by itself.

The Ramp Challenge in particular:

- `src/ramp/model.ts`: scene geometry and ball motion. Start heights are in the ratio 1 : 2 : 3, matching the 1, 2 and 3 blocks of stored energy, and stop distance is proportional to blocks. All positions are in the lab scene's SVG units (`viewBox 0 0 1024 508`).
- `src/ramp/state.ts`: `rampReducer`. `state.memory` is what the guide remembers (returning visit, repeated rolls, wrong Checks and clues counted per place).
- `src/ramp/dialogue.ts`: `guideLine(state, …)` picks what the guide says from that state. `src/ramp/explain.ts` checks answers and picks clues.
- `src/lib/storage.ts`: saved progress and device settings in `localStorage`, tolerant of missing, blocked or junk storage.
- `src/ramp/RampActivity.tsx` wires it together: reducer, the rolling animation (`useRun`), saving, speech, focus, and the per-step panels.

**All wording lives in each activity's `copy.ts`, `src/library/copy.ts` and `src/ui/shared-copy.ts`**, never inline in components.

**The stage.** `src/ui/Stage.tsx` draws everything at a fixed 1024×768 and scales it to fit the window. Modal dialogs (`src/ui/Dialog.tsx`, native `<dialog>`) render outside that transform, so they apply `--stage-scale` themselves.

**Progress.** `App.tsx` holds saved progress in memory and copies it to `localStorage`, so the library stays current even where storage is blocked. Each activity takes `saved`/`onSave` props (and loads by itself when rendered alone, as tests do). The library opens on the level the child just came from, otherwise on the level of "Try this next": the first activity not finished, or, once all are finished, the first still at "Practising". `useCaseRecord` (`src/ui/useCaseRecord.ts`) keeps every activity's record, by one rule (`caseAfter` in `src/lib/storage.ts`): a wrong answer or a clue in an unfinished go is saved as `slipped`, so leaving and coming back does not forget it, and "Can do alone" needs a case closed without one. A closed case offers "Play again" (`ClosedButtons`), and a lesson link to a finished activity opens its step afresh; both leave the saved record alone until the case closes again, and can then only earn "Can do alone". Teacher demo mode (`#/ramp/demo`) starts empty and saves nothing. Routes are hash-based (`src/lib/route.ts`); anything unknown is the library. Every step has its own address (`#/chain/fix`, from `ACTIVITY_STEPS`): the activity opens on that step through `openOnStep` (`src/ui/openOnStep.ts`), as if the step had been tapped, without "Welcome back". An unknown step opens the activity at its usual start. `#/lessons` (`src/library/Lessons.tsx`, opened from the Grown-ups panel) lists every step as a link for teachers, in two columns. Playback that drives several moving parts from one clock and ends with an event uses `useClock` (`src/ui/useClock.ts`). A new activity adds its steps to `ACTIVITY_STEPS`, its step labels to `Lessons.tsx`, and its `startStep` prop.

**Sound effects.** Things that make sound are heard: bells ring, a radio plays, a ball rumbles as it rolls. Every sound is made in the browser with Web Audio (`src/lib/sfx.ts`), so nothing is downloaded. Each activity lists its cues in its own `sounds.ts`, and `useSoundCues` (`src/ui/useSoundCues.ts`) plays them from what a tap does, worked out by the activity's own reducer: a tap the rules ignore makes no sound. A sound that goes with a movement lasts as long as the movement. Sounds are soft and short, and the Grown-ups panel has a separate Sound effects setting (`sounds` in `Saved`).

**The detective** (`src/ui/Detective.tsx`) has sleeves with mitten hands and legs with shoes. Hands hang at the sides unless a scene puts them somewhere (`hands={{ right: [x, y] }}`, in the detective's own units), such as pushing the car or holding a drumstick.

**Voice.** Every line the guide can say has a recorded clip per voice in `public/voice/<voice>/`, named by a hash of the line's text, listed in `src/voice/manifest.json`. `src/lib/speech.ts` plays the clip and falls back to the browser's `speechSynthesis` for a line with no clip. Because lines are recorded, `guideLine` must only ever return a line from the fixed set in `allSpokenLines()` (`src/ramp/copy.ts`): nothing is generated at run time.

After adding or rewording any spoken line:

1. Add it to the activity's list of lines (`allSpokenLines()` for the ramp, `allEvidenceLines()` for the Level 1 hunts, `allScanLines()` for Scan the Town, `allSortLines()` for Waiting or Happening?, `allLauncherLines()` for the Elastic Launcher, `allWindupLines()` for the Wind-up Toy, `allTorchLines()` for Battery and Torch, `allFuelLines()` for Fuel for the Detective, `allFollowLines()` for Where Did It Go?, `allShiftLines()` for Shapeshifter Workshop, `allChainLines()` for Chain Builder, `allCarLines()` for The Stopped Car, `allTokensLines()` for Ten Tokens, `allTownLines()` for Spark Town, `allFestivalLines()` for The Town Festival), which `allVoiceLines()` in `src/voice/lines.ts` gathers. `scripts/voice/clips.test.ts` fails until every voice has every line.
2. Record: `sh scripts/voice/record-all.sh --only-missing` (needs an Apple Silicon Mac and `uv`; runs Qwen3-TTS locally through mlx-audio, about 9 GB of models on first use). It records several takes per line, transcribes each back and keeps the calmest take with every word right. Lines it flags need a listen.

Voices are described in words in `scripts/voice/voices.json`; `scripts/voice/design.py <name>` makes a reference recording from a description. `said_as` in that file gives alternative punctuation for lines that came out rushed.

## Testing conventions

- Tests sit beside the file they test. Work is done test-first; watch the test fail before implementing.
- Component tests mock `./useRun` so a roll ends at once; the animation itself is covered in `useRun.test.ts` with fake timers.
- `src/test-setup.ts` sets `settle.ms = 0` (the pause that ignores taps just after a screen change), clears recorded clips and stubs media playback. Tests that care set these themselves (`Settle.test.tsx`, `Demo.test.tsx`).
- Tests assert on roles and visible text, with a comment saying why the behaviour matters to a child or teacher.

## Rules of the design (these are requirements, not style)

Science:

- Colour means energy and nothing else. With the lens off the app is ink, white and blue-greys. Energy colours appear only in the lens and on energy tiles.
- Stored energy is drawn as a rectangle, energy in action as a pill.
- Level 1 uses no scientific names at all: only what energy can be seen to do (it moved, it lit up, it made a sound, it got warmer, it changed shape).
- What a thing does is drawn in plain ink until the child has named or found it, and only then takes its colour. Colour is the reward for noticing, never a clue to the answer.
- A thing at rest is never said to have no energy: "Nothing is happening there right now."
- In Level 3 (the Ramp, the Elastic Launcher, the Wind-up Toy, Battery and Torch and Fuel for the Detective) the lens describes ("Stored energy, waiting", "Moving", "Warming") and never names the energy form; the child names it in Explain. A test checks the words gravitational, kinetic and thermal never appear in that lens. Level 2 is the exception on purpose: its lens teaches the names, and Level 3 makes the child use them.
- Food is never judged: no food is better than another, and no amounts are shown (the concept's rule: no calorie counting, body scoring or food morality).
- A battery is not electrical energy: it stores chemical energy, which a working circuit carries away electrically.
- The lens shows stored energy only for starts the child has already tested. A lens that shows blocks to count says it is a model (`LensModelNote`).
- Cool particles still jiggle, more slowly. Never show them still.
- Never say energy is "used up", "lost" or "gone". The ball stops because the rough track rubs on it; the energy went into warming and sound.

Attention and accessibility (the user requires the design to work for children with ADHD):

- Nothing is locked: every step can be opened at any time. Steps are drawn as raised buttons, never as a flat progress bar, so they read as tappable.
- One clear next action per screen, bottom right. What the child is currently looking for stays on screen while the guide's line changes to feedback: a question is never only in the guide's line, because a wrong answer replaces it (`.name__question` on the page, `.scene-goal` over a scene; `src/ui/wrong-answers.test.tsx` lists the screens). Buttons never change places within a step; only the highlight may move. A button that gains a tick when chosen keeps its width: `.keeps-width` on the row, or the tick in place of the button's picture (`.tick-slot`).
- The guide and its line sit in one row under the header on every step.
- No movement lasts more than about five seconds unless the child asks for it again, and "Calm" switches it off. The one exception, asked for by the user: a fan that is switched on keeps turning (`.fan-spin` in `src/styles/activity.css`), as a running fan does, and Calm and reduced motion still stop it. `prefers-reduced-motion` is honoured; the ball's roll always plays because it is the content.
- The child can stop the voice. Reading aloud, movement, sound effects, support level and voice are separate settings in the Grown-ups panel.
- Feedback is shown where the answer is, not only in the guide's line. A mark never covers words. Once answered, the wrong answers fade back and the right one stays clear: give it `selected` (a tile) or `aria-pressed` (an `.answer`).
- Nothing looks tappable unless it does something.
- Targets are at least 44×44 px on the stage; text a child reads is at least 16 px (short labels 14).
- Every control is a real button or link and works from the keyboard. A tap that disables the focused button (a placed tile, a sorted card) must not drop focus to the page: use `useFocusStaysIn` (`src/ui/activity.tsx`) on the bottom bar. Focus moves to the guide's line when the screen changes; its ring is drawn only while the keyboard is in use (`src/ui/inputMode.ts`), because to a child tapping it looks like a box to type in.

Asking (from an outside review; these are requirements too):

- Never ask what a child could not have seen or worked out. A token split is a model: say so on screen, and never ask which box got "most". Ask what can be noticed (you heard it ring, the clues showed warmer wheels) and that all ten are still there.
- Nothing on screen names a result before the child has seen it: a follow-up question appears only after the event, and first asks what was noticed, then why. Marks on a track are named by place (Near, Middle, Far), not numbered to match the answer.
- When one rule sorts several cards, each card says which energy it asks about (everything has jiggling particles, so "the banana" alone is ambiguous).
- A case closes only when the experiment is done as well as the questions answered. Answering Explain from a lesson link shows "Nearly there" (`NearlyNote` in `src/ui/activity.tsx`) and a button to the step that is left.
- Tile captions must hold wherever the tile appears (elastic: stored when stretched or squashed; chemical: in food, fuel and batteries; thermal: jiggling particles). "Warming" is for an observed rise in temperature.

Wording: sentence case, no exclamation marks, no em dashes, short sentences a seven-year-old can follow.

Shared devices: each activity has "Start this activity again" in its notebook (clears that activity only), and the Grown-ups panel has "New student" (clears every activity). Both ask first and keep device settings. New activities follow the same pattern.

## Reference material

- `docs/design/ramp-ux/`: the agreed screens. `PredictFinal` and `LensTrackFinal` are the approved look; the rest are wireframes. The app has since moved on in places (the guide is now at the top, the lens has five stops).
- `docs/superpowers/plans/`: the original build plan and a ledger of decisions made during the build, including review findings that were deferred.
- The concept document is outside the repo (`~/Downloads/energy-detectives-game-idea.md`) and is out of date where it disagrees with the app.
