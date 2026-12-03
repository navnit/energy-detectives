import { CASES, CASE_ORDER } from './model'
import type { CaseId, Side, Step } from './model'
import type { FollowState } from './state'

/** Every piece of text in Where Did It Go?. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { moving: '1 Moving', heating: '2 Heating', carried: '3 Light and sound', new: '4 New case' }

export const THING_LABEL: Record<CaseId, Record<Side, string>> = {
  marbles: { a: 'Rolling marble', b: 'Still marble' },
  kick: { a: 'Foot', b: 'Ball' },
  spoon: { a: 'Warm water', b: 'Cool spoon' },
  spoonBack: { a: 'Cold water', b: 'Warm spoon' },
  torch: { a: 'Torch', b: 'Wall' },
  bell: { a: 'Bell', b: 'Detective' },
  sun: { a: 'Sun', b: 'Puddle' },
}

/** What the guide says before Go: what is in the picture, and to watch. */
const INTRO: Record<CaseId, string> = {
  marbles: 'One marble is rolling towards one that is still. Tap Go and watch.',
  kick: 'The detective is about to kick a ball. Tap Go and watch.',
  spoon: 'A cool spoon goes into warm water. Watch the thermometers. Tap Go.',
  spoonBack: 'This time a warm spoon goes into cold water. Watch the thermometers. Tap Go.',
  torch: 'A torch is pointed at a wall. Tap Go and watch.',
  bell: 'The detective is across the room from a bell. Tap Go and listen.',
  sun: 'A puddle is lying in the sunshine. Tap Go and watch.',
}

const RIGHT: Record<CaseId, string> = {
  marbles: 'Yes. The rolling marble passed energy to the still one, and set it moving.',
  kick: 'Yes. The moving foot passed energy to the ball.',
  spoon: 'Yes. Energy went from the warm water to the cooler spoon, so the spoon warmed up.',
  spoonBack: 'Yes. This time the spoon was warmer, so energy went from the spoon to the water.',
  torch: 'Yes. Light carried energy from the torch to the wall.',
  bell: 'Yes. Sound carried energy through the air from the bell to the detective.',
  sun: 'Yes. Light from the sun carried energy to the puddle, and warmed it until it dried.',
}

/** An arrow the wrong way round: which one had the energy first? */
const HINT: Record<CaseId, string> = {
  marbles: 'Look again. Which marble was moving before they hit?',
  kick: 'Look again. Which one was moving first, the foot or the ball?',
  spoon: 'Look again at the thermometers. Which was warmer at the start?',
  spoonBack: 'Look again at the thermometers. Which was warmer at the start this time?',
  torch: 'Look again. Where did the light start?',
  bell: 'Look again. Where did the sound start?',
  sun: 'Look again. Where does the sunlight come from?',
}

export const COPY = {
  title: 'Where Did It Go?',
  intro: (c: CaseId) => INTRO[c],
  draw: 'Where did the energy go? Tap where it came from, then where it went.',
  drawShort: 'Tap where the energy came from, then where it went.',
  pickTo: 'Now tap where the energy went.',
  watchFirst: 'Watch it first. Tap Go.',
  right: (c: CaseId) => RIGHT[c],
  hint: (c: CaseId) => HINT[c],
  hintMore: 'Not that way either. Start the arrow at the thing that had the energy first.',
  welcomeBack: 'Welcome back, detective. Carry on following the energy.',
  doneLine: 'Case closed. Energy transfer means energy moves from one thing to another. You followed it every time.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  go: 'Go',
  again: 'Watch again',
  nextCase: 'Next case',
  next: 'Next',
  thingsLabel: 'Things in the picture',
  caseCount: (n: number, of: number) => `Case ${n} of ${of}`,
  from: 'from here',
  thermoWater: 'Water',
  thermoSpoon: 'Spoon',
  wrongWay: 'Wrong way round',
  doneTitle: 'Case closed',
  doneFound: 'Energy transfer means energy moves from one thing to another.',
  backToLibrary: 'Back to the library',
  sceneLabel: (c: CaseId, played: boolean) => `${THING_LABEL[c].a} and ${THING_LABEL[c].b}${played ? ', after it happened' : ''}`,
  notebook: {
    arrows: 'Arrows drawn',
    notYet: 'not yet',
    finding: 'Energy transfer means energy moves from one thing to another: by movement, by heating, by light and by sound. Heating goes from the warmer thing to the cooler one.',
  },
} as const

/** What the guide says now: feedback if there is some, otherwise what to do next in this case. */
export function followLine(state: FollowState): string {
  if (state.message !== null) return state.message
  if (state.solved.length === CASE_ORDER.length && state.step === 'new') return state.memory.returning ? COPY.welcomeBackDone : COPY.doneLine
  const c = CASES[state.step][state.index]
  if (state.solved.includes(c)) return COPY.right(c)
  if (state.memory.returning) return COPY.welcomeBack
  if (!state.played.includes(c)) return COPY.intro(c)
  return state.from === null ? COPY.draw : COPY.pickTo
}

export function allFollowLines(): string[] {
  return [
    ...new Set<string>([
      ...CASE_ORDER.flatMap((c) => [INTRO[c], RIGHT[c], HINT[c]]),
      COPY.draw,
      COPY.pickTo,
      COPY.watchFirst,
      COPY.hintMore,
      COPY.welcomeBack,
      COPY.doneLine,
      COPY.welcomeBackDone,
    ]),
  ]
}
