# Ramp Challenge (first playable slice) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web app in which a child (or a teacher at a projector) can open the activity library, play the Ramp Challenge from Predict to Explain, and see their progress remembered.

**Architecture:** A static single-page app with no server. Everything a test can check without a screen (ball motion, activity rules, answer checking, saved progress) lives in pure TypeScript modules; React components only draw state and dispatch actions. The whole app is drawn on a fixed 1024×768 stage that is scaled to fit the window, so a tablet, a laptop and a projector show the same layout.

**Tech Stack:** Vite, React, TypeScript, Vitest with React Testing Library and jsdom, plain CSS with custom properties, `@fontsource/baloo-2` and `@fontsource/atkinson-hyperlegible` (fonts are bundled, so nothing is fetched from a third party), `localStorage`, the browser's `speechSynthesis`.

**Spec:** There is no single spec document. The plan argues from three sources, in this order of authority:

1. The "Fixed content" section of this plan (rules, copy and numbers decided during UX work).
2. The agreed screens in `docs/design/ramp-ux/screens/` with renders in `docs/design/ramp-ux/renders/`. `PredictFinal` and `LensTrackFinal` are the approved finished look. The other nine are wireframes: they fix layout, copy and flow, not the look.
3. The concept document `/Users/navnit/Downloads/energy-detectives-game-idea.md` (Level 3, "Ramp Challenge", and "Teacher-led use"). Where it disagrees with 1 or 2, they win.

## Global Constraints

- Nothing is locked. Every step pill and every built activity can be opened at any time, in any order.
- Colour means energy and nothing else. With the lens off, the app uses only ink, white and blue-greys. Energy colours appear only in the lens view and on energy tiles.
- Stored energy is drawn as a rectangle, energy in action as a pill. Gravitational, chemical and elastic are stored. Kinetic, thermal, sound and light are in action.
- The lens describes energy ("Stored energy, waiting", "Moving", "Warming") and never names the form. The child names it in Explain.
- The lens shows stored energy only for starts the child has already tested.
- Thermal is shown as particles that jiggle. Warm particles jiggle faster; cool particles still jiggle, more slowly. Never show cool particles as still.
- Never say energy is "used up", "lost" or "gone". It warms the track, the ball and the air.
- Stage is 1024×768, landscape. Every tappable target is at least 44×44 px on the stage. Text a child reads is at least 16 px; short labels may be 14 px.
- Every control is a real `<button>` or `<a>` and works from the keyboard with a visible focus ring.
- With `prefers-reduced-motion: reduce`, particle jiggle and glow pulses are static. The ball's roll still plays, because it is the content.
- Fonts: Baloo 2 (600, 700, 800) for titles and buttons, Atkinson Hyperlegible (400, 700) for reading text.
- No accounts, no network requests after load, no analytics. Demo mode saves nothing.
- All child-facing text lives in `src/ramp/copy.ts` or `src/library/copy.ts`, never inline in components.
- Copy rules: sentence case, no exclamation marks, no em dashes.

## Fixed content

### Scene geometry (SVG user units, scene viewBox `0 0 1024 508`)

| Thing | Value |
|---|---|
| Ramp surface | line from (90, 110) to (470, 400) |
| Track surface | y = 400, from x = 470 to x = 1000 |
| Ball radius | 18 |
| Ball centre where the ramp meets the track (`KINK`) | (476, 382) |
| Flag pole | x = 880 |
| Start centres | High (138, 124), Medium (251, 210), Low (363, 296) |
| Blocks of stored energy | High 3, Medium 2, Low 1 |
| Stop centre | x = 476 + 128 × blocks, y = 382, so Low 604, Medium 732, High 860 |
| Reaches the flag | High only |

The start centres sit at heights 258, 172 and 86 above the resting centre, a ratio of 3 : 2 : 1, so the block counts are true. These replace the wireframe positions (131, 119), (272, 226), (397, 322), which were not in that ratio.

### Ball motion

The ball centre travels the straight line from its start centre to `KINK` with constant acceleration 300 units/s² from rest, then along y = 382 with constant deceleration to rest at its stop centre. Speed is continuous at `KINK`. Resulting durations are about 1.85 s (Low), 2.62 s (Medium) and 3.20 s (High).

### Colours

| Token | Value | Use |
|---|---|---|
| `--ink` | `#14202E` | outlines, text, primary buttons |
| `--edge` | `#B9C3CF` | solid lower edge of light buttons |
| `--edge-ink` | `#04090F` | solid lower edge of ink buttons |
| `--grav` | `#36C9C6` | stored energy in the lens |
| `--kinetic` | `#4BD97F` | moving in the lens |
| `--thermal` | `#FF6A5B` | warming in the lens |

Every other colour (wall, bench, plank, sandpaper, dimmed lab) is copied from `PredictFinal.dc.html` and `LensTrackFinal.dc.html`. Tile colours on the light Explain screen use the wireframe palette: gravitational `#0E8686`, chemical `#D9700F`, elastic `#CF4687`, kinetic `#23914B`, thermal `#CC3B33`, sound `#7447C2`, light `#C79200`.

### Steps and copy

Header on every activity screen: back arrow (aria-label "Back to the activity library"), title "Ramp Challenge", step pills "1 Predict", "2 Test", "3 Look closer" (with the lens icon), "4 Explain", and a "Notebook" button. The guide is the badger with a speech bubble and a "Hear this again" button.

**Predict.** Guide: "Where should the ball start so it rolls all the way to the flag?" Buttons "Low", "Medium", "High" (the chosen one shows a tick), then "Let it go". Scene labels: "High", "Medium", "Low", "Rough track", "Flag".

**Test.** The ball rolls. When it stops, a "Your tries" panel lists each start as "not tried", "stopped short" or "reached the flag".

| Situation | Guide | Primary | Secondary |
|---|---|---|---|
| One start tested, stopped short | "The ball stopped before the flag. Try another start and see what changes." | "Try another start" | "Watch again", "Look closer" |
| One start tested, reached the flag | "The ball reached the flag. Try another start and see what changes." | "Try another start" | "Watch again", "Look closer" |
| Two or more tested | "Same ball, same track. {Further} rolled further than {Nearer}. Look closer to find out why." using the two most recent different starts | "Look closer" | "Watch again", "Try another start" |

A dashed marker stays where each earlier try stopped, labelled "{Start} stopped here".

**Look closer.** The lab dims. A chip reads "Lens on: this view is a model". Four moments are shown as a row of stops: "At the top", "Rolling down", "On the rough track", "Stopped". Moments 2 to 4 replay the most recent try. Button: "Tell the energy story".

| Moment | What is drawn | Labels | Guide |
|---|---|---|---|
| At the top | Teal glow and blocks on each tested start. Untested starts show "{Start}: test it to see". | Tile "Stored energy, waiting" / "More blocks mean more is waiting." | "The glow is energy waiting in the ball. Compare your starts, then follow the roll." |
| Rolling down | Ball halfway down, green streaks behind it, a dashed teal outline at the start. | "Stored energy" / "less is waiting now"; "Moving" / "faster and faster" | "As the ball rolls down, the waiting energy turns into moving." |
| On the rough track | As `LensTrackFinal`. | "Stored energy" / "was waiting here at the start"; "Moving" / "the ball rolls along"; "Warming" / "track and ball, just a little"; "Zoomed in: a model of the tiny particles"; "Warm track" / "jiggling faster"; "Cool track" / "still jiggling, more slowly" | "The ball is moving and the track is warming. Both are energy in action." |
| Stopped | Ball at rest, no green, the track it crossed glows faint red, both particle views. | "Stopped" / "nothing is moving now"; "Warmer" / "track, ball and air, just a little" | "The ball has stopped, but the energy has not vanished. It warmed the track, the ball and the air a little, and some of it was the sound you heard." |

With no start tested: only "At the top" is available, all three starts read "test it to see", the other three stops are disabled, and the guide says "Let the ball go in step 2, then look closer."

**Explain, part 1 (story).** Guide: "Tell the ball's energy story. Fill the two empty spaces." Three panels: "At the top" (empty, "Tap a tile, then tap here"), "Rolling down" (given: "Kinetic" / "movement energy"), "Stopped at the flag" (empty, "More than one tile fits here"). Tiles: "Gravitational potential" / "stored because of height"; "Chemical" / "stored in food and fuel"; "Elastic potential" / "stored in a stretch"; "Thermal" / "warming"; "Sound" / "what you hear"; "Light" / "what you see". Buttons: "A clue", "Check". Tapping a filled space empties it.

Accepted: top is Gravitational potential; end is Thermal or Sound.

| Case | Guide |
|---|---|
| Check with an empty space | "Fill both empty spaces first." |
| Top is Chemical or Elastic potential | "That energy is stored, but not because of height. What made energy wait in the ball at the top?" |
| Top is Thermal, Sound or Light | "At the top the ball is not moving yet. Look for a stored energy." |
| Top right, end is a stored tile | "Stored energy is waiting. At the end something was happening. What was it?" |
| Top right, end is Light | "Nothing lit up. Think about what the lens showed on the rough track." |
| Clue while top is not right | "The ball was high up on the ramp." |
| Clue while top is right | "Remember the jiggling particles on the track." |
| Right | "That is the story: stored energy at the top, movement on the way down, then warming and a little sound." then a "Next" button |

**Explain, part 2 (why).** Guide: "Why did the ball from High roll further?" Two pictures: "Medium start" / "stopped short", "High start" / "reached the flag". Hint line: "Not sure? Tap 3 Look closer to see the lens again." Answers: "It had more stored energy at the start." (right), "The ball was heavier.", "The track was smoother." Buttons: "A clue", "Check".

| Case | Guide |
|---|---|
| "The ball was heavier." | "It was the same ball both times. What was different about the start?" |
| "The track was smoother." | "It was the same track both times. What was different about the start?" |
| Clue | "Count the blocks at the top for High and for Medium." |
| Right | "Yes. A higher start means more stored energy, so the ball can roll further." then "Back to the library" |

Both Explain parts use fixed pictures of the Medium and High runs, so they work when opened cold.

**Notebook.** A dialog titled "Detective notebook" with "Your tries" and, once the activity is complete, "At the top: gravitational potential, stored. Rolling down: kinetic, in action. At the end: thermal and sound, in action." and "A higher start means more stored energy."

### Library

Title "Energy Detectives", heading "Activity library", note "Every level is open. The numbers show a good order to try them in." Eight levels: 1 "Find the Evidence", 2 "Scan the Town", 3 "Unlock Hidden Energy", 4 "Follow the Energy", 5 "Energy Shapeshifter", 6 "Connect the Energy Chain", 7 "The Missing Energy Mystery", 8 "Power the Town". Level 3 opens first: "Level 3 · Science laboratory", "Discover energy that is stored even when nothing is moving." Six cards: "Ramp Challenge" / "Pick where the ball starts. Will it reach the flag?"; "Elastic Launcher" / "Squash a spring to launch a toy car."; "Wind-up Toy" / "Wind it, guess, then let it go."; "Battery and Torch" / "Put the battery in and switch on."; "Fuel for the Detective" / "Choose food for a detective's run."; "Waiting or Happening?" / "Sort cards: stored or in action."

Only Ramp Challenge is built. The other five cards, and the other seven levels, show "Coming soon" and cannot be opened. Ramp Challenge shows its status: "Not tried yet", "Practising with clues" or "Can do alone".

A button "Grown-ups · press and hold" (aria-label "Grown-ups: press and hold to open teacher and support settings") opens after a 1.5 s hold, or on Enter held for 1.5 s. It shows "Support" with "Full" and "Reduced", and "Start teacher demo".

### Support, speech and demo mode

- **Full support:** guide lines are read aloud when they change; tile sub-captions are shown; "A clue" is always available.
- **Reduced support:** nothing is read aloud unless "Hear this again" is tapped; tile sub-captions are hidden; "A clue" appears only after one wrong Check.
- **Demo mode** (`#/ramp/demo`): a dark bar above the header with "Demo mode", "nothing is saved", "Support" ("Full" / "Reduced"), a hold toggle ("Release hold" while held, "Hold at Predict" otherwise), "Reset", "Skip talking", "Exit". It opens held. While held, "Let it go" is disabled and reads "Let it go" / "on hold", and the guide area shows "Which start will get the ball to the flag?" at 30 px with "Talk to your partner, then hands up." Demo mode starts from an empty state, reads nothing from storage and writes nothing.
- **Status:** "Not tried yet" until a run finishes; "Can do alone" when the latest completion used no clue and had no wrong Check; otherwise "Practising with clues".

## Review Focus

1. Tapping "Let it go", "Watch again" or a step pill while the ball is rolling: the roll is cancelled cleanly, nothing is recorded for it, and no second animation runs. (Tasks 3 and 4)
2. Opening "3 Look closer" or "4 Explain" with nothing tested: the screen explains what to do, does not crash and does not reveal which start has more energy. (Tasks 5 and 6)
3. `localStorage` missing, throwing, or holding junk from an older version (school browsers, private windows): the app starts with defaults and keeps working. (Task 3)
4. Windows that are not 4:3 (1366×768 laptop with browser bars, 1920×1080 projector, resizing mid-roll): the stage scales to fit, stays centred and nothing is cut off. (Task 1)
5. No speech voices, or `speechSynthesis` undefined: "Hear this again" and "Skip talking" are hidden and nothing throws. (Task 8)

## File Structure

```
index.html
src/main.tsx                 entry; imports fonts and tokens.css
src/App.tsx                  hash route to Library or RampActivity, inside Stage
src/styles/tokens.css        colour, type and button tokens; focus ring; reduced motion
src/lib/route.ts             parseRoute(hash)
src/lib/storage.ts           loadSaved, saveSaved, rampStatus
src/lib/speech.ts            speak, stopSpeaking, speechAvailable
src/ui/Stage.tsx             1024×768 scale-to-fit; exports fitScale
src/ui/ChunkyButton.tsx      button and link with the solid lower edge
src/ui/StepPills.tsx         the four step pills
src/ui/Guide.tsx             badger, speech bubble, "Hear this again"
src/ui/Badger.tsx            the badger SVG
src/ramp/model.ts            geometry, starts, simulateRun
src/ramp/state.ts            RampState, RampAction, rampReducer
src/ramp/explain.ts          storyFeedback, whyFeedback, clue text selection
src/ramp/copy.ts             every string in "Steps and copy"
src/ramp/useRun.ts           requestAnimationFrame hook driving the ball
src/ramp/LabScene.tsx        the lab SVG, lights on or dimmed, ball and markers
src/ramp/LensOverlay.tsx     glows, blocks, streaks, warm strip, particle views
src/ramp/RampActivity.tsx    header, pills, scene, bottom panel for the current step
src/ramp/PredictPanel.tsx, TestPanel.tsx, LensPanel.tsx, ExplainStory.tsx, ExplainWhy.tsx
src/ramp/Notebook.tsx        the notebook dialog
src/ramp/TeacherBar.tsx      demo mode bar
src/library/copy.ts          every string in "Library"
src/library/Library.tsx      level list and cards
src/library/GrownUps.tsx     press-and-hold button and its panel
```

Tests sit beside the file they test as `*.test.ts(x)`.

---

### Task 1: Project, tokens and stage

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css`, `src/ui/Stage.tsx`, `src/ui/ChunkyButton.tsx`, `src/test-setup.ts`
- Test: `src/ui/Stage.test.tsx`, `src/ui/ChunkyButton.test.tsx`

**Interfaces:**
- Produces: `fitScale(windowW: number, windowH: number): number`; `<Stage>{children}</Stage>`; `<ChunkyButton variant="primary" | "secondary" href?: string disabled?: boolean onClick?>`; CSS custom properties from the Colours table; npm scripts `dev`, `build`, `test` (`vitest run`), `typecheck` (`tsc --noEmit`).

- [ ] **Step 1: Scaffold.** The repo root already holds `docs/` and `.remember/`, so run `npm create vite@latest scaffold-tmp -- --template react-ts`, move its files to the root, delete `scaffold-tmp`. Remove the template's demo component, CSS and SVGs. Install `vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @fontsource/baloo-2 @fontsource/atkinson-hyperlegible`. Configure Vitest with `environment: 'jsdom'` and `src/test-setup.ts` importing `@testing-library/jest-dom/vitest`. Add `.remember/`, `node_modules/` and `dist/` to `.gitignore`. Run `git init`.

- [ ] **Step 2: Write the failing tests**

```ts
// src/ui/Stage.test.tsx
test('fitScale fills a 4:3 window exactly', () => { expect(fitScale(1024, 768)).toBe(1); });
test('fitScale is limited by height on a wide window', () => { expect(fitScale(1920, 1080)).toBeCloseTo(1080 / 768); });
test('fitScale is limited by width on a tall window', () => { expect(fitScale(800, 1200)).toBeCloseTo(800 / 1024); });
test('fitScale shrinks for a short laptop window', () => { expect(fitScale(1366, 650)).toBeCloseTo(650 / 768); });
test('fitScale never returns zero or a negative number', () => { expect(fitScale(0, 0)).toBeGreaterThan(0); });
test('Stage rescales when the window is resized', () => {
  // render <Stage>, set window.innerWidth/innerHeight to 512×384, fire 'resize',
  // expect the stage element's style.transform to contain 'scale(0.5)'
});
```

```tsx
// src/ui/ChunkyButton.test.tsx
test('renders a button by default and a link when href is given', ...);   // role 'button' vs role 'link'
test('a disabled button does not call onClick', ...);
```

- [ ] **Step 3: Run `npm test`.** Expected: FAIL, `fitScale` and `ChunkyButton` are not defined.

- [ ] **Step 4: Implement `fitScale`, `Stage` and `ChunkyButton`.** `fitScale` returns `Math.max(0.1, Math.min(w / 1024, h / 768))`. `Stage` is a 1024×768 box, `transform-origin: top left`, centred in the window with the leftover space in `--ink`. `tokens.css` defines the Colours table, the two font families, the 3 px focus ring, and the button edge: `box-shadow: 0 4px 0 var(--edge)` (light) or `var(--edge-ink)` (ink), moving down 2 px while pressed. `min-height: 48px` on every button.

- [ ] **Step 5: Run `npm test && npm run typecheck && npm run build`.** Expected: all pass.

- [ ] **Step 6: Commit** `chore: scaffold app with scaled stage and chunky buttons`

---

### Task 2: Ball model

**Files:**
- Create: `src/ramp/model.ts`
- Test: `src/ramp/model.test.ts`

**Interfaces:**
- Produces:

```ts
export type StartId = 'low' | 'medium' | 'high';
export interface Point { x: number; y: number }
export const BALL_R = 18;
export const KINK: Point;                       // (476, 382)
export const FLAG_X = 880;
export const START_ORDER: StartId[];            // ['low', 'medium', 'high']
export const STARTS: Record<StartId, { blocks: 1 | 2 | 3; centre: Point }>;
export function stopCentre(start: StartId): Point;
export function reachesFlag(start: StartId): boolean;
export interface Run {
  start: StartId;
  duration: number;                             // seconds
  kinkTime: number;                             // seconds
  centreAt(t: number): Point;                   // clamps t to [0, duration]
  speedAt(t: number): number;                   // units per second, clamps the same way
}
export function simulateRun(start: StartId): Run;
```

- [ ] **Step 1: Write the failing tests**

```ts
test.each([['low', 604], ['medium', 732], ['high', 860]])('%s stops at x=%i', (s, x) => {
  expect(stopCentre(s as StartId)).toEqual({ x, y: 382 });
});
test('only High reaches the flag', () => {
  expect(START_ORDER.map(reachesFlag)).toEqual([false, false, true]);
});
test('start heights are in the ratio 1 : 2 : 3, matching the blocks', () => {
  const h = (s: StartId) => 382 - STARTS[s].centre.y;
  expect(h('medium') / h('low')).toBeCloseTo(2, 1);
  expect(h('high') / h('low')).toBeCloseTo(3, 1);
});
test.each(START_ORDER)('%s run starts at its start centre and ends at its stop centre', (s) => {
  const run = simulateRun(s);
  expect(run.centreAt(0)).toEqual(STARTS[s].centre);
  expect(run.centreAt(run.duration).x).toBeCloseTo(stopCentre(s).x, 3);
  expect(run.centreAt(run.duration).y).toBeCloseTo(382, 3);
});
test.each(START_ORDER)('%s passes through the kink at kinkTime', (s) => {
  const run = simulateRun(s);
  expect(run.centreAt(run.kinkTime).x).toBeCloseTo(476, 1);
  expect(run.centreAt(run.kinkTime).y).toBeCloseTo(382, 1);
});
test.each(START_ORDER)('%s never moves backwards and never dips below the track', (s) => {
  const run = simulateRun(s);
  let lastX = -Infinity;
  for (let i = 0; i <= 200; i++) {
    const p = run.centreAt((run.duration * i) / 200);
    expect(p.x).toBeGreaterThanOrEqual(lastX - 1e-6);
    expect(p.y).toBeLessThanOrEqual(382 + 1e-6);
    lastX = p.x;
  }
});
test('speed is zero at both ends and continuous at the kink', () => {
  const run = simulateRun('high');
  expect(run.speedAt(0)).toBe(0);
  expect(run.speedAt(run.duration)).toBeCloseTo(0, 3);
  expect(run.speedAt(run.kinkTime - 0.001)).toBeCloseTo(run.speedAt(run.kinkTime + 0.001), 0);
});
test('durations', () => {
  expect(simulateRun('low').duration).toBeCloseTo(1.85, 1);
  expect(simulateRun('medium').duration).toBeCloseTo(2.62, 1);
  expect(simulateRun('high').duration).toBeCloseTo(3.20, 1);
});
test('time outside the run is clamped', () => {
  const run = simulateRun('medium');
  expect(run.centreAt(-5)).toEqual(run.centreAt(0));
  expect(run.centreAt(99)).toEqual(run.centreAt(run.duration));
});
```

- [ ] **Step 2: Run `npx vitest run src/ramp/model.test.ts`.** Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/ramp/model.ts`** from the "Scene geometry" and "Ball motion" sections. With slope length `L` from start centre to `KINK` and track distance `d = 128 × blocks`: `kinkTime = sqrt(2L / 300)`, speed at the kink `v = sqrt(600 L)`, track time `2d / v`, track deceleration `v² / (2d)`.

- [ ] **Step 4: Run the tests.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: ramp ball model`

---

### Task 3: Activity rules and saved progress

**Files:**
- Create: `src/ramp/state.ts`, `src/ramp/explain.ts`, `src/ramp/copy.ts`, `src/lib/storage.ts`
- Test: `src/ramp/state.test.ts`, `src/ramp/explain.test.ts`, `src/lib/storage.test.ts`

**Interfaces:**
- Consumes: `StartId`, `START_ORDER`, `reachesFlag` from Task 2.
- Produces:

```ts
// state.ts
export type Step = 'predict' | 'test' | 'lens' | 'explain';
export type Moment = 'top' | 'down' | 'track' | 'stopped';
export type TileId = 'gravitational' | 'chemical' | 'elastic' | 'thermal' | 'sound' | 'light';
export type WhyId = 'more-stored' | 'heavier' | 'smoother';
export type Checked = 'none' | 'wrong' | 'right';
export interface RampState {
  step: Step;
  chosen: StartId | null;
  running: boolean;
  lastRun: StartId | null;
  tested: StartId[];                 // in order of first finished run, no repeats
  moment: Moment;
  explainPart: 'story' | 'why';
  story: { top: TileId | null; end: TileId | null; checked: Checked };
  why: { answer: WhyId | null; checked: Checked };
  message: string | null;            // feedback or clue currently shown by the guide; null means the step's default line
  usedClue: boolean;
  wrongChecks: number;
  completed: boolean;
  hold: boolean;
}
export type RampAction =
  | { type: 'goStep'; step: Step }
  | { type: 'choose'; start: StartId }
  | { type: 'release' }
  | { type: 'runEnded' }
  | { type: 'watchAgain' }
  | { type: 'tryAnother' }
  | { type: 'setMoment'; moment: Moment }
  | { type: 'placeTile'; slot: 'top' | 'end'; tile: TileId }
  | { type: 'clearSlot'; slot: 'top' | 'end' }
  | { type: 'checkStory' }
  | { type: 'nextPart' }
  | { type: 'chooseWhy'; answer: WhyId }
  | { type: 'checkWhy' }
  | { type: 'clue' }
  | { type: 'setHold'; hold: boolean }
  | { type: 'reset' };
export function initialRampState(opts?: { tested?: StartId[]; hold?: boolean }): RampState;
export function rampReducer(state: RampState, action: RampAction): RampState;

// explain.ts
export function storyFeedback(top: TileId | null, end: TileId | null): { right: boolean; text: string };
export function whyFeedback(answer: WhyId | null): { right: boolean; text: string };
export function clueFor(state: RampState): string;

// copy.ts
export const COPY: { /* every string in "Steps and copy", grouped by step */ };
export function testGuide(tested: StartId[], lastRun: StartId): string;

// storage.ts
export type Support = 'full' | 'reduced';
export type RampStatus = 'not-tried' | 'practising' | 'alone';
export interface Saved { v: 1; support: Support; ramp: { tested: StartId[]; completed: boolean; clean: boolean } }
export const DEFAULT_SAVED: Saved;
export function loadSaved(storage?: Pick<Storage, 'getItem'>): Saved;      // key 'energy-detectives'
export function saveSaved(saved: Saved, storage?: Pick<Storage, 'setItem'>): void;
export function rampStatus(saved: Saved): RampStatus;
```

- [ ] **Step 1: Write the failing tests**

```ts
// state.test.ts — s0 = initialRampState(); run(...actions) folds rampReducer over s0
test('release does nothing until a start is chosen');                       // state unchanged
test('release does nothing while on hold');                                 // hold: true, chosen: 'medium' → unchanged
test('release moves to Test and starts the roll');                          // step 'test', running true, lastRun 'medium'
test('a second release while rolling is ignored');                          // same object back
test('runEnded records the start once');                                    // tested ['medium'] after two medium runs
test('tested keeps the order starts were first tried in');                  // medium then high → ['medium','high']
test('watchAgain replays the last run and is ignored while rolling');
test('tryAnother returns to Predict with no start chosen');
test('leaving Test mid-roll cancels the roll and records nothing');         // goStep 'lens' while running → running false, tested []
test('tryAnother mid-roll cancels the roll and records nothing');
test('every step can be opened from a fresh state');                        // goStep to each of the four → step changes
test('with nothing tested, only the first lens moment can be selected');    // setMoment 'track' → moment stays 'top'
test('with a start tested, any lens moment can be selected');
test('placing a tile fills the slot and clears the last check');
test('clearSlot empties the slot');
test('checkStory with a wrong answer counts a wrong check and sets the message');
test('checkStory with the right answer marks it right, and nextPart moves to why');
test('checkWhy right completes the activity');
test('clue sets usedClue and the message');
test('reset returns to the initial state but keeps hold');
```

```ts
// explain.test.ts
test('gravitational then thermal is right');   // right true
test('gravitational then sound is right');
test.each([
  [null, 'thermal', 'Fill both empty spaces first.'],
  ['chemical', 'thermal', 'That energy is stored, but not because of height. What made energy wait in the ball at the top?'],
  ['elastic', null, 'Fill both empty spaces first.'],
  ['light', 'thermal', 'At the top the ball is not moving yet. Look for a stored energy.'],
  ['gravitational', 'chemical', 'Stored energy is waiting. At the end something was happening. What was it?'],
  ['gravitational', 'light', 'Nothing lit up. Think about what the lens showed on the rough track.'],
])('story %s / %s', (top, end, text) => { expect(storyFeedback(top, end)).toEqual({ right: false, text }); });
test('a wrong top is reported before a wrong end');   // ('thermal','light') → the "not moving yet" line
test.each([
  ['heavier', 'It was the same ball both times. What was different about the start?'],
  ['smoother', 'It was the same track both times. What was different about the start?'],
])('why %s', ...);
test('more-stored is right');
test('clue points at height until the top is right, then at the particles, then at the blocks in part 2');
```

```ts
// storage.test.ts
test('returns defaults when nothing is stored');
test('returns defaults when getItem throws');
test('returns defaults when the value is not JSON');                  // 'not json{'
test('returns defaults when the version is not 1');                   // '{"v":0}'
test('drops unknown start names from tested');                        // tested ['medium','sideways'] → ['medium']
test('saveSaved swallows a throwing setItem');
test('round trip');
test.each([
  [{ tested: [], completed: false, clean: false }, 'not-tried'],
  [{ tested: ['low'], completed: false, clean: false }, 'practising'],
  [{ tested: ['low'], completed: true, clean: false }, 'practising'],
  [{ tested: ['low', 'high'], completed: true, clean: true }, 'alone'],
])('status %o is %s', ...);
```

```ts
// in state.test.ts as well
test('testGuide for one short try', () => {
  expect(testGuide(['medium'], 'medium')).toBe('The ball stopped before the flag. Try another start and see what changes.');
});
test('testGuide for one try that reached the flag', () => {
  expect(testGuide(['high'], 'high')).toBe('The ball reached the flag. Try another start and see what changes.');
});
test('testGuide compares the two most recent starts, further first', () => {
  expect(testGuide(['medium', 'high'], 'high')).toBe('Same ball, same track. High rolled further than Medium. Look closer to find out why.');
  expect(testGuide(['high', 'low'], 'low')).toBe('Same ball, same track. High rolled further than Low. Look closer to find out why.');
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, modules not found.

- [ ] **Step 3: Implement the four modules.** `message` is cleared by `goStep`, `placeTile`, `clearSlot`, `chooseWhy` and `nextPart`. `testGuide` compares `lastRun` with the most recent other entry in `tested`.

- [ ] **Step 4: Run `npm test && npm run typecheck`.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: ramp activity rules, answer checking and saved progress`

---

### Task 4: Lights-on lab, Predict and Test

**Files:**
- Create: `src/ui/Badger.tsx`, `src/ui/Guide.tsx`, `src/ui/StepPills.tsx`, `src/ramp/LabScene.tsx`, `src/ramp/useRun.ts`, `src/ramp/PredictPanel.tsx`, `src/ramp/TestPanel.tsx`, `src/ramp/RampActivity.tsx`
- Modify: `src/App.tsx` (render `<RampActivity />` for now)
- Test: `src/ramp/RampActivity.test.tsx`, `src/ramp/useRun.test.ts`

**Interfaces:**
- Consumes: everything from Tasks 1 to 3.
- Produces:

```ts
export function useRun(start: StartId | null, running: boolean, onEnd: () => void): { centre: Point | null; t: number };
<LabScene dimmed={boolean} ball={Point | null} chosen={StartId | null} markers={StartId[]} ariaLabel={string}>{overlay}</LabScene>
<RampActivity demo?: boolean />      // owns useReducer(rampReducer); loads and saves unless demo
<Guide text={string} large?: boolean />
<StepPills current={Step} onGo={(step: Step) => void} />
```

- [ ] **Step 1: Write the failing tests**

```ts
// useRun.test.ts — vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] })
test('calls onEnd once, after the run duration');
test('stops and does not call onEnd when running turns false mid-roll');
test('does not call onEnd after unmount');
test('restarts from the start centre when running turns true again');
```

```tsx
// RampActivity.test.tsx — mock useRun to end immediately unless a test says otherwise
test('Predict shows the question and three starts');
test('"Let it go" is disabled until a start is chosen');
test('choosing Medium and letting go shows the Test screen with Medium: stopped short');
test('after Medium then High the guide compares them and "Look closer" is the primary button');
test('a marker labelled "Medium stopped here" stays after the High run');
test('tapping the Predict pill mid-roll returns to Predict and records no try');   // useRun not ended
test('every button on Predict and Test has an accessible name');
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.

- [ ] **Step 3: Build the scene and the two panels.** Port the lab SVG from `docs/design/ramp-ux/screens/PredictFinal.dc.html` into `LabScene.tsx` and the badger into `Badger.tsx`, keeping its colours and line weights. Move the three start spots and their labels to the Task 2 centres. The ball is drawn at `ball`, or at the chosen start when `ball` is null. `useRun` drives `centre` from `simulateRun(start).centreAt(elapsed)` using `requestAnimationFrame` and `performance.now()`, cancels its frame on cleanup, and calls `onEnd` exactly once. The "Your tries" panel sits inside the scene, top right. Layout follows `Predict.png`, `Watch.png` and `Watch2.png`.

- [ ] **Step 4: Run `npm test && npm run typecheck`.** Expected: PASS.

- [ ] **Step 5: Compare with the approved look.** Run `npm run dev`, then

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=1024,768 --virtual-time-budget=6000 --screenshot=/tmp/predict.png http://localhost:5173/
```

Open `/tmp/predict.png` beside `docs/design/ramp-ux/renders/PredictFinal.png`. Expected: same lab, same badger, same buttons; start spots slightly moved. Fix any text that overflows or overlaps.

- [ ] **Step 6: Commit** `feat: lab scene with Predict and Test`

---

### Task 5: Look closer (the lens)

**Files:**
- Create: `src/ramp/LensOverlay.tsx`, `src/ramp/LensPanel.tsx`
- Modify: `src/ramp/RampActivity.tsx`, `src/ramp/LabScene.tsx` (dimmed palette), `src/styles/tokens.css` (keyframes `jig`, `jig-small`, `warm`)
- Test: `src/ramp/Lens.test.tsx`

**Interfaces:**
- Consumes: `RampState`, `Moment`, `simulateRun`, `STARTS`, `stopCentre`.
- Produces: `<LensOverlay moment={Moment} tested={StartId[]} lastRun={StartId | null} />` (SVG group rendered inside `LabScene`), `<LensPanel state dispatch />`.

- [ ] **Step 1: Write the failing tests**

```tsx
test('with nothing tested, all three starts read "test it to see" and no blocks are drawn');
test('with nothing tested, the other three moments are disabled and the guide says "Let the ball go in step 2, then look closer."');
test('with Medium and High tested, the top moment shows 2 and 3 blocks and "Low: test it to see"');   // data-testid="blocks-medium" has 2 children
test('the lens never shows the words gravitational, kinetic or thermal');     // across all four moments
test('each moment shows its labels and guide line from the table');           // test.each over the four moments
test('both particle views are drawn on the track and stopped moments, and both have the jiggle class');
test('the chip "Lens on: this view is a model" is shown on every moment');
test('"Tell the energy story" goes to Explain');
```

- [ ] **Step 2: Run `npx vitest run src/ramp/Lens.test.tsx`.** Expected: FAIL.

- [ ] **Step 3: Build the lens.** Port the dimmed lab palette, the glow, streaks, warm strip, particle views and the moments row from `docs/design/ramp-ux/screens/LensTrackFinal.dc.html`. Blocks are teal rectangles (stored), stacked beside each tested start. Ball positions per moment come from the model: `STARTS[lastRun].centre` (top), `centreAt(kinkTime / 2)` (down), `centreAt(kinkTime + (duration - kinkTime) / 2)` (track), `stopCentre(lastRun)` (stopped). The warm strip runs from x = 476 to the ball. Animation speeds: warm particles 0.24 s, cool particles 1.6 s, glow pulse 2.6 s; all three are `animation: none` under `prefers-reduced-motion: reduce`.

- [ ] **Step 4: Run `npm test`.** Expected: PASS.

- [ ] **Step 5: Compare with the approved look.** Screenshot the "On the rough track" moment after a Medium run and compare with `docs/design/ramp-ux/renders/LensTrackFinal.png`. Then check the other three moments for overlapping labels.

- [ ] **Step 6: Commit** `feat: energy lens with four moments`

---

### Task 6: Explain

**Files:**
- Create: `src/ramp/ExplainStory.tsx`, `src/ramp/ExplainWhy.tsx`, `src/ramp/Notebook.tsx`, `src/ui/EnergyTile.tsx`
- Modify: `src/ramp/RampActivity.tsx`
- Test: `src/ramp/Explain.test.tsx`

**Interfaces:**
- Consumes: `storyFeedback`, `whyFeedback`, `clueFor`, `TileId`, `WhyId`, `Support`.
- Produces: `<EnergyTile tile={TileId | 'kinetic'} caption={boolean} selected?: boolean onClick? />` (rectangle for stored, pill for in action), `<ExplainStory state dispatch support />`, `<ExplainWhy state dispatch support />`, `<Notebook open onClose tested completed />`.

- [ ] **Step 1: Write the failing tests**

```tsx
test('opened cold, part 1 shows three panels, six tiles, and Kinetic already placed');
test('stored tiles are rectangles and in-action tiles are pills');            // data-shape="rect" | "pill"
test('tap a tile then a space places it; tapping the filled space empties it');
test('tiles can be placed with the keyboard alone');                           // Tab, Enter
test('Check with Gravitational potential and Thermal shows the story line and a Next button');
test('Check with Gravitational potential and Sound is also right');
test('Check with Chemical on top shows the height hint and keeps the tiles in place');
test('Next shows "Why did the ball from High roll further?" with three answers');
test('choosing "It had more stored energy at the start." and Check shows "Back to the library"');
test('with full support the clue button is always shown and captions are visible');
test('with reduced support captions are hidden and the clue button appears only after a wrong Check');
test('the Notebook lists tries, and shows the story only once the activity is complete');
```

- [ ] **Step 2: Run `npx vitest run src/ramp/Explain.test.tsx`.** Expected: FAIL.

- [ ] **Step 3: Build the two Explain screens and the notebook.** Layout follows `Explain.png` and `Explain2.png`, restyled with Task 1 tokens. The small pictures in the panels reuse `LabScene` at reduced size with fixed positions (High at the top, mid-ramp, High stop; Medium stop and High stop for part 2). The Notebook is a native `<dialog>` opened with `showModal()`.

- [ ] **Step 4: Run `npm test && npm run typecheck`.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: Explain story, Explain why and notebook`

---

### Task 7: Library, routes and saved status

**Files:**
- Create: `src/lib/route.ts`, `src/library/copy.ts`, `src/library/Library.tsx`, `src/library/GrownUps.tsx`
- Modify: `src/App.tsx`, `src/ramp/RampActivity.tsx` (save on run end and on completion; back link)
- Test: `src/lib/route.test.ts`, `src/library/Library.test.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: `loadSaved`, `saveSaved`, `rampStatus`, `Support`.
- Produces: `parseRoute(hash: string): { screen: 'library' } | { screen: 'ramp'; demo: boolean }`; `<Library saved onSupportChange />`; `<GrownUps support onSupportChange />`.

- [ ] **Step 1: Write the failing tests**

```ts
test.each([
  ['', { screen: 'library' }], ['#/', { screen: 'library' }],
  ['#/ramp', { screen: 'ramp', demo: false }], ['#/ramp/demo', { screen: 'ramp', demo: true }],
  ['#/nonsense', { screen: 'library' }],
])('parseRoute(%s)', ...);
```

```tsx
test('the library lists eight levels and opens on Level 3');
test('Ramp Challenge is a link to #/ramp; the other five cards say "Coming soon" and are not links');
test('choosing another level shows "Coming soon"');
test.each([['not-tried', 'Not tried yet'], ['practising', 'Practising with clues'], ['alone', 'Can do alone']])('status %s reads %s', ...);
test('a short press on Grown-ups does nothing; a 1.5 s hold opens the panel');     // fake timers
test('changing Support in the panel is saved');
test('finishing a run saves the start, and the library then shows "Practising with clues"');   // App test with a fake Storage
test('finishing Explain with no clue and no wrong Check shows "Can do alone"');
test('reopening the activity shows earlier tries in "Your tries"');
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.

- [ ] **Step 3: Build the library and wire the routes.** Layout follows `Main.png`, restyled with Task 1 tokens. `App` listens for `hashchange`. `RampActivity` writes `tested` when a run ends and `completed` plus `clean` (`!usedClue && wrongChecks === 0`) when part 2 is answered right.

- [ ] **Step 4: Run `npm test && npm run typecheck`.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: activity library, routes and saved status`

---

### Task 8: Speech and teacher demo mode

**Files:**
- Create: `src/lib/speech.ts`, `src/ramp/TeacherBar.tsx`
- Modify: `src/ui/Guide.tsx`, `src/ramp/RampActivity.tsx`, `src/ramp/PredictPanel.tsx`, `src/library/GrownUps.tsx`
- Test: `src/lib/speech.test.ts`, `src/ramp/Demo.test.tsx`

**Interfaces:**
- Produces: `speechAvailable(): boolean`; `speak(text: string): void` (cancels any current line first); `stopSpeaking(): void`; `<TeacherBar support hold onSupport onHold onReset onSkip />`.

- [ ] **Step 1: Write the failing tests**

```ts
// speech.test.ts
test('speechAvailable is false and speak does not throw when speechSynthesis is undefined');
test('speak cancels the current line before starting the next');      // stubbed speechSynthesis
```

```tsx
// Demo.test.tsx
test('"Hear this again" and "Skip talking" are hidden when speech is unavailable');
test('with full support a new guide line is spoken; with reduced support it is not');
test('"Start teacher demo" opens #/ramp/demo');
test('demo mode opens on hold: "Let it go" is disabled and reads "on hold"');
test('"Release hold" enables "Let it go" and the toggle then reads "Hold at Predict"');
test('demo mode ignores saved tries and saves nothing');               // fake Storage: setItem never called
test('Reset clears tries and returns to Predict, still in demo mode');
test('Exit returns to the library');
test('the teacher bar stays on one line at 1024 px');                  // each control has white-space: nowrap
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.

- [ ] **Step 3: Build speech and the teacher bar.** Layout follows `Teacher.png`. In demo mode the Predict guide area uses the 30 px question and the partner-talk line from "Support, speech and demo mode".

- [ ] **Step 4: Run `npm test && npm run typecheck && npm run build`.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: speech and teacher demo mode`

---

### Task 9: Play it through

**Files:**
- Create: `README.md` (how to run, test and build; four lines)
- Modify: whatever the checks below turn up

- [ ] **Step 1: Play the whole activity** in a real browser at 1024×768: library, Predict Medium, Test, try High, Look closer through all four moments, Explain both parts, back to the library, status shown. Then reload and confirm the tries are remembered.
- [ ] **Step 2: Repeat at 1920×1080 and 1366×650,** and resize the window during a roll. Expected: stage centred, nothing cut off, the roll finishes.
- [ ] **Step 3: Play it with the keyboard only.** Expected: every control reachable, focus always visible.
- [ ] **Step 4: Turn on "Reduce motion" in the OS.** Expected: particles and glow are still, the ball still rolls.
- [ ] **Step 5: Run demo mode from the library:** hold, release, run, reset, exit. Reload. Expected: nothing from the demo was saved.
- [ ] **Step 6: Run `npm test && npm run typecheck && npm run build`.** Expected: all pass, `dist/` produced.
- [ ] **Step 7: Commit** `docs: readme, and fixes from the play-through`
