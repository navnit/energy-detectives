import { KIND_ORDER, OBJECT_ORDER, nextToSpot } from './model'
import type { Kind, ObjectId, SpotId } from './model'
import type { EvidenceState, SayId, Step } from './state'

/** Every piece of text in Evidence Hunt. No scientific names: only what energy can be seen to do. */

export const STEP_LABEL: Record<Step, string> = { try: '1 Try it', find: '2 Find it', say: '3 Say it' }

export const OBJECT_LABEL: Record<ObjectId, string> = {
  football: 'Football',
  swing: 'Swing',
  torch: 'Torch',
  bell: 'Bell',
  hands: 'Hands',
  band: 'Rubber band',
}

export const SPOT_LABEL: Record<SpotId, string> = {
  roundabout: 'Roundabout',
  lamp: 'Lamp',
  radio: 'Radio',
  mug: 'Hot drink',
  trampoline: 'Trampoline',
  bicycle: 'Bicycle',
  ball: 'Ball',
  kite: 'Kite',
}

/** The five evidence cards: what the child saw happen. */
export const KIND_CARD: Record<Kind, string> = {
  movement: 'It moved',
  light: 'It lit up',
  sound: 'It made a sound',
  warming: 'It got warmer',
  shape: 'It changed shape',
}

/** The same five, as names for the notebook. */
export const KIND_NAME: Record<Kind, string> = {
  movement: 'Movement',
  light: 'Light',
  sound: 'Sound',
  warming: 'Warming',
  shape: 'Change of shape',
}

const RIGHT: Record<ObjectId, string> = {
  football: 'Yes. The football moved. Moving is evidence of energy.',
  swing: 'Yes. The swing moved to and fro. Moving is evidence of energy.',
  torch: 'Yes. The torch lit up. Light is evidence of energy.',
  bell: 'Yes. The bell made a sound. Sound is evidence of energy.',
  hands: 'Yes. Your hands got warmer. Warming is evidence of energy.',
  band: 'Yes. The rubber band changed shape. A change of shape is evidence of energy.',
}

const FIND: Record<Kind, string> = {
  movement: 'Find something that is moving.',
  light: 'Find something that is giving out light.',
  sound: 'Find something that is making a sound.',
  warming: 'Find something that is giving out warmth.',
  shape: 'Find something that is changing shape.',
}

/** The same asks, short, for the reminder that stays on screen while the child looks. */
const LOOKING: Record<Kind, string> = {
  movement: 'something moving',
  light: 'something giving out light',
  sound: 'something making a sound',
  warming: 'something giving out warmth',
  shape: 'something changing shape',
}

export const SAY_LABEL: Record<SayId, string> = {
  does: 'By what it does: things move, light up, make sound, warm up or change shape.',
  moving: 'Only by movement. If nothing moves, there is no energy.',
  size: 'By how big the thing is.',
}
export const SAY_ORDER: SayId[] = ['moving', 'does', 'size']

export const EV = {
  title: 'Evidence Hunt',
  try: {
    intro: 'Tap something in the playground and see what happens.',
    ask: 'What changed? Pick a card.',
    right: (object: ObjectId) => RIGHT[object],
    lookAgain: 'Look again. Tap it once more and watch what it does.',
    lookAgainMore: 'Not that one either. Does it move, light up, make a sound, get warmer or change shape?',
    already: 'You found this one already. Watch it again, or try another.',
    allDone: 'You tried them all and found five kinds of evidence. Tap Next to hunt for more.',
    welcomeBack: 'Welcome back, detective. Carry on hunting for evidence.',
    cardsLabel: 'What changed?',
    thingsLabel: 'Things to try',
    notThis: 'Not this one',
    found: (n: number) => `Evidence found: ${n} of 5 kinds`,
    next: 'Next',
  },
  find: {
    ask: (kind: Kind) => FIND[kind],
    wellSpotted: (next: Kind) => `Well spotted. ${FIND[next]}`,
    allFound: 'Well spotted. You found all five kinds. Tap Next.',
    other: 'Something is happening there, but it is not what we are looking for. Look again.',
    resting: 'Nothing is happening there right now. That does not mean it has no energy.',
    thingsLabel: 'Things in the playground',
    lookingFor: (kind: Kind) => `Looking for: ${LOOKING[kind]}`,
    found: (n: number) => `Found: ${n} of 5 kinds`,
    next: 'Next',
  },
  say: {
    question: 'How can you tell that energy is there?',
    answersLabel: 'Choose an answer',
    wrongMoving: 'Movement is one clue. The torch and the bell stayed where they were. What else did you see?',
    wrongSize: 'The small bell and the big swing both showed energy. Size does not tell you. What did they do?',
    wrongAgain: 'Think of all five cards you collected. What do they have in common?',
    clue: 'Think about the torch and the bell. They did not move away.',
    right: 'Yes. Energy makes things move, work or change. You spot it by what it does.',
    rightAfterMistake: 'Now you have it. Energy makes things move, work or change. You spot it by what it does.',
    notThis: 'Not this one',
    doneTitle: 'Case closed',
    doneFound: 'You found out: energy makes things move, work or change.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    evidence: 'Evidence found',
    notYet: 'not found yet',
    finding: 'Energy makes things move, work or change. We spot it by what it does.',
  },
  scene: {
    tryIt: 'A playground with six things to try: a swing, a football, a bell on a post, a torch on a bench, a rubber band on two pegs, and a pair of hands.',
    findIt:
      'A second playground. A roundabout is turning, a lamp is lit, a radio is playing, a hot drink is steaming and a ball is squashing a trampoline. A bicycle, a ball and a kite are at rest.',
  },
} as const

/**
 * What the guide says now. Feedback on a card, a find or an answer arrives as
 * `state.message` and comes first. Every line is one of a fixed, recorded set.
 */
export function evidenceLine(state: EvidenceState): string {
  if (state.message) return state.message
  switch (state.step) {
    case 'try':
      if (state.memory.returning && state.tried.length > 0 && state.tried.length < OBJECT_ORDER.length) {
        return EV.try.welcomeBack
      }
      if (state.active !== null && !state.tried.includes(state.active)) return EV.try.ask
      return state.tried.length === OBJECT_ORDER.length ? EV.try.allDone : EV.try.intro
    case 'find': {
      const next = nextToSpot(state.spotted)
      return next ? EV.find.ask(next) : EV.find.allFound
    }
    case 'say':
      return EV.say.question
  }
}

/** Every line the guide can say in this activity, for the voice recordings. */
export function allEvidenceLines(): string[] {
  return [
    EV.try.intro,
    EV.try.ask,
    ...OBJECT_ORDER.map(EV.try.right),
    EV.try.lookAgain,
    EV.try.lookAgainMore,
    EV.try.already,
    EV.try.allDone,
    EV.try.welcomeBack,
    ...KIND_ORDER.map(EV.find.ask),
    ...KIND_ORDER.slice(1).map(EV.find.wellSpotted),
    EV.find.allFound,
    EV.find.other,
    EV.find.resting,
    EV.say.question,
    EV.say.wrongMoving,
    EV.say.wrongSize,
    EV.say.wrongAgain,
    EV.say.clue,
    EV.say.right,
    EV.say.rightAfterMistake,
  ]
}
