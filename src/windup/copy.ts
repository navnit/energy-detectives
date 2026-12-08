import { QUESTION_ORDER, TURN_OPTIONS } from './model'
import type { Guess, QuestionId, SourceAnswer, TileAnswer, Turns } from './model'
import type { Moment, Step, WindupState } from './state'

/** Every piece of text in the Wind-up Toy. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { wind: '1 Wind it', lens: '2 Look closer', explain: '3 Explain' }
export const MOMENT_LABEL: Record<Moment, string> = { wound: 'Wound up', walking: 'Walking', stopped: 'Stopped' }
export const GUESS_LABEL: Record<Guess, string> = { walk: 'Walk along', still: 'Stay still' }
export const TURNS_LABEL: Record<Turns, string> = { 1: '1 turn', 2: '2 turns', 3: '3 turns' }
/** The track's marks are named by place, not by number, so the turns are not simply matched to a mark. */
export const MARK_LABEL: Record<Turns, string> = { 1: 'Near', 2: 'Middle', 3: 'Far' }

const RESULT: Record<Turns, string> = {
  1: 'One turn, and it walked to the near line.',
  2: 'Two turns, and it walked to the middle line.',
  3: 'Three turns, and it walked to the far line. More winding, further.',
}
const FIRST: Record<Guess, string> = {
  walk: 'Yes. Wound up, the robot was storing energy. Let go, it walked and whirred.',
  still: 'It did not stay still. Wound up, the robot was storing energy. Let go, it walked and whirred.',
}

const LENS: Record<Moment, string> = {
  wound: 'Wound up, the spring inside is storing energy. Count the blocks.',
  walking: 'Walking, the same blocks are moving, and the robot whirrs.',
  stopped: 'Stopped. The blocks went into warming, and a little sound.',
}

const QUESTION: Record<QuestionId, string> = {
  store: 'When the robot was wound up, which energy was its spring storing?',
  walking: 'While it walked, which energies were happening? Pick every one, then check.',
  source: 'Where did the energy to wind it up come from?',
}
const RIGHT: Record<QuestionId, string> = {
  store: 'Yes. A wound-up spring stores elastic potential energy.',
  walking: 'Yes. It moved and it whirred: kinetic and sound energy, both at once.',
  source: 'Yes. Your arm turned the key. Its energy came from the food you ate.',
}
const HINT_MORE: Record<QuestionId, string> = {
  store: 'Not that one either. Find the tile that says stored when stretched or squashed.',
  walking: 'Look closer again at Walking: the blocks moved, and it whirred.',
  source: 'Not that one either. Who turned the key, and what gives you energy?',
}
const STORE_HINT: Partial<Record<TileAnswer, string>> = {
  gravitational: 'Look again. That energy is stored because of height. Which tile is for a wound or stretched spring?',
  chemical: 'Look again. That energy is stored in food, fuel and batteries. Which tile is for a wound or stretched spring?',
}
export const SOURCE_LABEL: Record<SourceAnswer, string> = {
  you: 'From your arm, and the food you ate',
  key: 'From the key',
  nowhere: 'From nowhere: winding makes energy',
}
const SOURCE_HINT: Partial<Record<SourceAnswer, string>> = {
  key: 'The key only passes it on. What turned the key?',
  nowhere: 'Energy is never made from nothing. What turned the key?',
}
const MISSING: Record<'kinetic' | 'sound', string> = {
  kinetic: 'Right so far, but something else was happening. Watch it walk.',
  sound: 'Right so far, but something else was happening. Listen as it walks.',
}

export const COPY = {
  title: 'Wind-up Toy',
  wind: {
    letGoNow: 'Now let it go and watch.',
    intro: 'Turn the key to wind the robot: one, two or three turns. Then let it go.',
    welcomeBack: 'Welcome back, detective. Wind the robot and let it go.',
    predict: 'Before you let go: what will the robot do?',
    first: (guess: Guess) => FIRST[guess],
    result: (turns: Turns) => RESULT[turns],
    full: 'That is three turns. The key will not turn any more.',
    allTried: 'You tried one, two and three turns. Look closer to see why they went different distances.',
    turnKey: 'Turn the key',
    key: 'Key',
    letGo: 'Let it go',
    lookCloser: 'Look closer',
    turnsNow: (n: number) => `Turns: ${n}`,
    guessLabel: 'What will it do?',
    tries: 'Tries',
    notYet: 'not tried yet',
    reached: (turns: Turns) => `${MARK_LABEL[turns].toLowerCase()} line`,
    sceneLabel: (turns: number) => `A wind-up robot on a table, its key turned ${turns} ${turns === 1 ? 'time' : 'times'}, and three lines marked along the table`,
    walking: 'The robot is walking and whirring',
  },
  lens: {
    line: (moment: Moment) => LENS[moment],
    noGo: 'Wind it and let it go first. Then look closer.',
    stopsLabel: 'Moments',
    stored: 'Stored energy, waiting',
    moving: 'Moving',
    whirr: 'and a little sound',
    warming: 'Warming',
    sceneLabel: (moment: Moment, blocks: number) => `Seen through the lens: ${MOMENT_LABEL[moment].toLowerCase()}, with ${blocks} ${blocks === 1 ? 'block' : 'blocks'} of energy`,
    explain: 'Explain',
    goWind: 'Wind it',
  },
  explain: {
    nearly: 'Nearly there. Try one, two and three turns in step 1 to close the case.',
    goTry: 'Wind it',
    question: (q: QuestionId) => QUESTION[q],
    right: (q: QuestionId) => RIGHT[q],
    hintMore: (q: QuestionId) => HINT_MORE[q],
    storeHint: (tile: TileAnswer) => STORE_HINT[tile] ?? HINT_MORE.store,
    sourceHint: (a: SourceAnswer) => SOURCE_HINT[a] ?? HINT_MORE.source,
    missing: (tile: 'kinetic' | 'sound') => MISSING[tile],
    noLight: 'The robot does not light up. What did it do as it walked?',
    pickFirst: 'Pick at least one tile first.',
    missingMark: 'Something is missing',
    count: (n: number) => `Question ${n} of ${QUESTION_ORDER.length}`,
    answersLabel: 'Answers',
    notThis: 'Not this one',
    check: 'Check',
    next: 'Next question',
    doneLine: 'Case closed. Winding stores energy in a spring. Let go, it moves and makes a sound.',
    welcomeBackDone: 'Welcome back, detective. You closed this case before.',
    doneTitle: 'Case closed',
    doneFound: 'Winding stores energy in a spring. Let go, it moves and makes a sound at the same time.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    tries: 'Goes',
    finding: 'A wound-up spring stores elastic potential energy. Let go, it becomes movement and sound at the same time. The energy to wind it came from you.',
  },
} as const

export function windupLine(state: WindupState): string {
  if (state.message !== null) return state.message
  switch (state.step) {
    case 'wind':
      if (state.memory.returning && state.completed) return COPY.explain.welcomeBackDone
      if (state.turns > 0 && state.tried.length === 0 && state.guess === null) return COPY.wind.predict
      if (state.turns > 0 && state.tried.length === 0) return COPY.wind.letGoNow
      if (state.tried.length === TURN_OPTIONS.length) return COPY.wind.allTried
      return state.memory.returning ? COPY.wind.welcomeBack : COPY.wind.intro
    case 'lens':
      return lensTurns(state) === null ? COPY.lens.noGo : COPY.lens.line(state.moment)
    case 'explain':
      if (state.answered.length === QUESTION_ORDER.length && !state.completed) return COPY.explain.nearly
      if (state.answered.length === QUESTION_ORDER.length) return state.memory.returning ? COPY.explain.welcomeBackDone : COPY.explain.doneLine
      return COPY.explain.question(QUESTION_ORDER[state.question])
  }
}

/** The go the lens shows: the last one on this visit, else the last one saved. */
export function lensTurns(state: WindupState): Turns | null {
  return state.lastRun ?? state.tried[state.tried.length - 1] ?? null
}

export function allWindupLines(): string[] {
  return [
    ...new Set<string>([
      COPY.wind.intro,
      COPY.wind.letGoNow,
      COPY.wind.welcomeBack,
      COPY.wind.predict,
      ...Object.values(FIRST),
      ...Object.values(RESULT),
      COPY.wind.full,
      COPY.wind.allTried,
      COPY.lens.noGo,
      ...Object.values(LENS),
      ...Object.values(QUESTION),
      ...Object.values(RIGHT),
      ...Object.values(HINT_MORE),
      ...(Object.values(STORE_HINT) as string[]),
      ...(Object.values(SOURCE_HINT) as string[]),
      ...Object.values(MISSING),
      COPY.explain.noLight,
      COPY.explain.pickFirst,
      COPY.explain.nearly,
      COPY.explain.doneLine,
      COPY.explain.welcomeBackDone,
    ]),
  ]
}
