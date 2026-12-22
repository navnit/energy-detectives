import { CARD_ORDER, STORED_ORDER } from './model'
import type { CardId, Pile, Prediction, StoredId } from './model'
import { caseClosed } from './state'
import type { SortState, Step } from './state'

/** Every piece of text in Waiting or Happening?. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { release: '1 Still things', sort: '2 Sort them' }

export const STORED_LABEL: Record<StoredId, string> = {
  ball: 'Ball up high',
  band: 'Stretched band',
  battery: 'Battery',
  banana: 'Banana',
}

/** The question asked about each still thing. */
const GO: Record<StoredId, string> = { ball: 'Let it roll', band: 'Let the band go', battery: 'Put it in the torch', banana: 'Eat the banana' }

const ASK: Record<StoredId, string> = {
  ball: 'The ball is still, up high. What could it do if you let it go?',
  band: 'The band is stretched and still. What could it do if you let it go?',
  battery: 'The battery is still. What could it do if you put it in the torch?',
  banana: 'The banana is still. What could it do if the detective eats it?',
}

/** The two predictions for each thing, in the order they are shown. */
export const PREDICTION: Record<StoredId, Record<Prediction, string>> = {
  ball: { could: 'Roll down the slope', stays: 'Stay still for ever' },
  band: { could: 'Fling the ball forward', stays: 'Nothing at all' },
  battery: { could: 'Light up the torch', stays: 'Nothing, it is not moving' },
  banana: { could: 'Help the detective run', stays: 'Nothing, it is just food' },
}
export const PREDICTION_ORDER: Record<StoredId, Prediction[]> = {
  ball: ['could', 'stays'],
  band: ['stays', 'could'],
  battery: ['could', 'stays'],
  banana: ['stays', 'could'],
}

/** What the guide says once a thing is let go: one line if the guess was that it could do something, one if not. */
const RELEASED: Record<StoredId, Record<Prediction, string>> = {
  ball: {
    could: 'Yes. Up high, the ball was storing energy. Let go, it rolled down.',
    stays: 'It did not stay still. Up high, the ball was storing energy. Let go, it rolled down.',
  },
  band: {
    could: 'Yes. The stretched band was storing energy. Let go, it flung the ball.',
    stays: 'Something did happen. The stretched band was storing energy. Let go, it flung the ball.',
  },
  battery: {
    could: 'Yes. The battery was storing energy. In the torch, it made the bulb light up.',
    stays: 'Something did happen. The battery was storing energy. In the torch, it made the bulb light up.',
  },
  banana: {
    could: 'Yes. Food stores energy. The banana helped the detective run.',
    stays: 'Something did happen. Food stores energy. The banana helped the detective run.',
  },
}

export const CARD_LABEL: Record<CardId, string> = {
  'raised-ball': 'A ball resting on top of a tall cupboard',
  'rolling-ball': 'A ball rolling along the floor',
  battery: 'A new battery, not in anything',
  lamp: 'A lamp that is switched on',
  banana: 'A banana',
  'warm-cup': 'A cup of warm water, with its particles shown jiggling fast',
  band: 'A catapult with its rubber band pulled back',
  bell: 'A bell that is ringing',
  fan: 'A fan that is spinning',
  'cold-drink': 'A cold drink, with its particles shown jiggling slowly',
  hands: 'Two hands rubbing together',
}

/** Short names, for the piles. */
export const CARD_SHORT: Record<CardId, string> = {
  'raised-ball': 'Ball up high',
  'rolling-ball': 'Rolling ball',
  battery: 'Battery',
  lamp: 'Lamp, on',
  banana: 'Banana',
  'warm-cup': 'Warm water',
  band: 'Pulled-back band',
  bell: 'Ringing bell',
  fan: 'Spinning fan',
  'cold-drink': 'Cold drink',
  hands: 'Rubbing hands',
}

/**
 * Which energy each card asks about. Everything has jiggling particles, so without this a child
 * reasoning about the banana's particles, as the cold drink teaches, would be marked wrong.
 */
const CARD_FOCUS: Record<CardId, string> = {
  'raised-ball': 'The energy from being up high',
  'rolling-ball': 'The energy of its rolling',
  battery: 'The energy inside, ready for a circuit',
  lamp: 'The energy of its light',
  banana: 'The food energy for your body',
  'warm-cup': 'The jiggling of its particles',
  band: 'The energy of its stretch',
  bell: 'The energy of its ringing',
  fan: 'The energy of its spinning',
  'cold-drink': 'The jiggling of its particles',
  hands: 'The energy of the rubbing',
}

export const PILE_LABEL: Record<Pile, string> = { waiting: 'Waiting', happening: 'Happening now' }

/** Lines for a wrong pile. The two particle cards get their own, because they are the ones that trick. */
const WRONG: Record<CardId, string> = {
  'raised-ball': 'Look again. Is anything moving or happening yet?',
  'rolling-ball': 'Look again. Something is happening right now. What is it doing?',
  battery: 'Not yet. The battery keeps its energy until a circuit uses it. Is that happening yet?',
  lamp: 'Look again. Something is happening right now. What is it doing?',
  banana: 'Not yet. Its food energy waits until a body uses it. Is a body using it yet?',
  'warm-cup': 'The cup is holding its warmth, but look closer: its particles are jiggling right now. This is already happening.',
  band: 'Look again. Is anything moving or happening yet?',
  bell: 'Look again. Something is happening right now. What is it doing?',
  fan: 'Look again. Something is happening right now. What is it doing?',
  'cold-drink': 'Cold things have thermal energy too. Their particles jiggle more slowly, but they never stop. This is happening now.',
  hands: 'Look again. Something is happening right now. What is it doing?',
}

const RIGHT: Record<CardId, string> = {
  'raised-ball': 'Yes. Its energy is waiting.',
  'rolling-ball': 'Yes. That is happening now.',
  battery: 'Yes. Its energy is waiting.',
  lamp: 'Yes. That is happening now.',
  banana: 'Yes. Its energy is waiting.',
  'warm-cup': 'Yes. The cup sits still, but its particles are jiggling right now.',
  band: 'Yes. Its energy is waiting.',
  bell: 'Yes. That is happening now.',
  fan: 'Yes. That is happening now.',
  'cold-drink': 'Yes. Even cold, its particles are jiggling. Slowly, but right now.',
  hands: 'Yes. That is happening now.',
}

export const COPY = {
  title: 'Waiting or Happening?',
  release: {
    intro: 'These four are all still. Tap one. What could it do if you let it go?',
    welcomeBack: 'Welcome back, detective. Carry on letting things go.',
    ask: (thing: StoredId) => ASK[thing],
    released: (thing: StoredId, guess: Prediction) => RELEASED[thing][guess],
    allDone:
      'All four were storing energy, waiting to make something happen. The word potential means just that: it could make something happen later.',
    already: 'You let this one go already. Tap Again to watch it, or try another.',
    thingsLabel: 'Things to let go',
    predictLabel: 'What could it do?',
    sceneLabel: 'A lab bench with a ball at the top of a slope, a catapult with its band pulled back, a battery beside a torch, and a banana beside the detective',
    letItGo: 'Let it go',
    /** The action is named for each thing: you do not let a battery or a banana go. */
    go: (thing: StoredId | null) => (thing === null ? 'Let it go' : GO[thing]),
    again: 'Again',
    stored: 'Stored energy',
    next: 'Next',
  },
  sort: {
    intro: 'Each card says which energy to think about. Is it waiting, or happening now? Sort each card.',
    focus: (card: CardId) => CARD_FOCUS[card],
    question: 'Is this energy waiting, or happening now?',
    welcomeBack: 'Welcome back, detective. Carry on sorting.',
    right: (card: CardId) => RIGHT[card],
    wrong: (card: CardId) => WRONG[card],
    card: (n: number) => `Card ${n} of ${CARD_ORDER.length}`,
    answersLabel: 'Where does it go?',
    notThis: 'Not this one',
    nextCard: 'Next card',
    pileCount: (pile: Pile, n: number) => `${PILE_LABEL[pile]}: ${n}`,
    doneLine: 'Case closed. Stored energy is waiting. Energy in action is happening now.',
    welcomeBackDone: 'Welcome back, detective. You closed this case before.',
    // Every card is sorted, but the still things in the first step have not all been let go.
    letGoFirst: 'Every card is sorted. Now let the four still things go to close the case.',
    goRelease: 'Still things',
    doneTitle: 'Case closed',
    doneFound: 'Stored energy is waiting. Energy in action is happening now.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    stored: 'Stored energy, waiting',
    happening: 'Energy in action, happening now',
    notYet: 'nothing yet',
    finding: 'Stored energy is waiting. Energy in action is happening now. Potential means it could make something happen later.',
  },
} as const

/** What the guide says now: feedback if there is some, otherwise the step's usual line. */
export function sortLine(state: SortState): string {
  if (state.message !== null) return state.message
  if (state.step === 'release') {
    if (state.memory.returning && caseClosed(state.released, state.sorted)) return COPY.sort.welcomeBackDone
    if (state.released.length === STORED_ORDER.length) return COPY.release.allDone
    if (state.active !== null) return COPY.release.ask(state.active)
    return state.memory.returning ? COPY.release.welcomeBack : COPY.release.intro
  }
  if (state.sorted.length === CARD_ORDER.length) {
    if (!caseClosed(state.released, state.sorted)) return COPY.sort.letGoFirst
    return state.memory.returning ? COPY.sort.welcomeBackDone : COPY.sort.doneLine
  }
  return state.memory.returning ? COPY.sort.welcomeBack : COPY.sort.intro
}

/** Every line the guide can say in this activity. Each one has a recorded clip per voice. */
export function allSortLines(): string[] {
  return [
    ...new Set<string>([
      COPY.release.intro,
      COPY.release.welcomeBack,
      COPY.release.allDone,
      COPY.release.already,
      ...STORED_ORDER.flatMap((t) => [ASK[t], RELEASED[t].could, RELEASED[t].stays]),
      COPY.sort.intro,
      COPY.sort.welcomeBack,
      COPY.sort.doneLine,
      COPY.sort.welcomeBackDone,
      COPY.sort.letGoFirst,
      ...CARD_ORDER.flatMap((c) => [RIGHT[c], WRONG[c]]),
    ]),
  ]
}
