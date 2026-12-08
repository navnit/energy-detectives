import { KIND_ORDER, PLAYGROUND, kindsFound, nextToSpot } from './model'
import type { Kind, Setting } from './model'
import type { EvidenceState, SayId, Step } from './state'

/**
 * Every piece of text in the Level 1 hunts. No scientific names: only what energy can
 * be seen to do. `HUNT` is the wording both hunts share; each setting adds its own.
 */

export const STEP_LABEL: Record<Step, string> = { try: '1 Try it', find: '2 Find it', say: '3 Say it' }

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

export const HUNT = {
  try: {
    ask: 'What changed? Pick a card.',
    lookAgain: 'Look again. Tap it once more and watch what it does.',
    lookAgainMore: 'Not that one either. Does it move, light up, make a sound, get warmer or change shape?',
    already: 'You found this one already. Watch it again, or try another.',
    allDone: 'You found all five kinds of evidence. Tap Next to hunt for more.',
    welcomeBack: 'Welcome back, detective. Carry on hunting for evidence.',
    cardsLabel: 'What changed?',
    thingsLabel: 'Things to try',
    notThis: 'Not this one',
    found: (n: number) => `Evidence found: ${n} of 5 kinds`,
    next: 'Next',
  },
  find: {
    /** Read after a thing's name by a screen reader once it has been tried or found. */
    foundMark: ', found',
    ask: (kind: Kind) => FIND[kind],
    wellSpotted: (next: Kind) => `Well spotted. ${FIND[next]}`,
    allFound: 'Well spotted. You found all five kinds. Tap Next.',
    other: 'Something is happening there, but it is not what we are looking for. Look again.',
    resting: 'Nothing is happening there right now. That does not mean it has no energy.',
    lookingFor: (kind: Kind) => `Looking for: ${LOOKING[kind]}`,
    found: (n: number) => `Found: ${n} of 5 kinds`,
    next: 'Next',
  },
  say: {
    recapTitle: 'The clues you found',
    nearly: 'Nearly there. Find all five kinds of clue in step 2 to close the case.',
    goTry: 'Find it',
    answersLabel: 'Choose an answer',
    notThis: 'Not this one',
    doneTitle: 'Case closed',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    evidence: 'Evidence found',
    notYet: 'not found yet',
  },
} as const

/** The wording one setting adds: its things, what each did, and its closing question. */
export interface SettingCopy {
  title: string
  intro: string
  objectLabel: Record<string, string>
  spotLabel: Record<string, string>
  /** What the guide says when the right card is picked for each thing. */
  right: Record<string, string>
  findThingsLabel: string
  scene: { tryIt: string; findIt: string }
  say: {
    question: string
    /** `does` is the right answer. `moving` and `size` are the two wrong ones. */
    answers: Record<SayId, string>
    order: SayId[]
    wrongMoving: string
    wrongSize: string
    wrongAgain: string
    clue: string
    right: string
    rightAfterMistake: string
    doneFound: string
  }
  /** Written in the notebook once the hunt is completed. */
  finding: string
}

export const PLAYGROUND_COPY: SettingCopy = {
  title: 'Evidence Hunt',
  intro: 'Tap something in the playground and see what happens.',
  objectLabel: { football: 'Football', swing: 'Swing', torch: 'Torch', bell: 'Bell', hands: 'Hands', band: 'Rubber band' },
  spotLabel: {
    roundabout: 'Roundabout',
    lamp: 'Lamp',
    radio: 'Radio',
    mug: 'Hot drink',
    trampoline: 'Trampoline',
    bicycle: 'Bicycle',
    ball: 'Ball',
    kite: 'Kite',
  },
  right: {
    football: 'Yes. The football moved. Moving is evidence of energy.',
    swing: 'Yes. The swing moved to and fro. Moving is evidence of energy.',
    torch: 'Yes. The torch lit up. Light is evidence of energy.',
    bell: 'Yes. The bell made a sound. Sound is evidence of energy.',
    hands: 'Yes. Your hands got warmer. Warming is evidence of energy.',
    band: 'Yes. The rubber band changed shape. A change of shape is evidence of energy.',
  },
  findThingsLabel: 'Things in the playground',
  scene: {
    tryIt: 'A playground with six things to try: a swing, a football, a bell on a post, a torch on a bench, a rubber band on two pegs, and a pair of hands.',
    findIt:
      'A second playground. A roundabout is turning, a lamp is lit, a radio is playing, a hot drink is steaming and a ball is squashing a trampoline. A bicycle, a ball and a kite are at rest.',
  },
  say: {
    question: 'How can you tell that energy is there?',
    answers: {
      does: 'By what it does: things move, light up, make sound, warm up or change shape.',
      moving: 'Only by movement. If nothing moves, there is no energy.',
      size: 'By how big the thing is.',
    },
    order: ['moving', 'does', 'size'],
    wrongMoving: 'Movement is one clue. The torch and the bell stayed where they were. What else did you see?',
    wrongSize: 'The small bell and the big swing both showed energy. Size does not tell you. What did they do?',
    wrongAgain: 'Think of all five cards you collected. What do they have in common?',
    clue: 'Think about the torch and the bell. They did not move away.',
    right: 'Yes. Energy makes things move, work or change. You spot it by what it does.',
    rightAfterMistake: 'Now you have it. Energy makes things move, work or change. You spot it by what it does.',
    doneFound: 'You found out: energy makes things move, work or change.',
  },
  finding: 'Energy makes things move, work or change. We spot it by what it does.',
}

/** The second hunt: the same five kinds of evidence at home, and a question about a new case. */
export const KITCHEN_COPY: SettingCopy = {
  title: 'Kitchen Clues',
  intro: 'Tap something in the kitchen and see what happens.',
  objectLabel: { whisk: 'Whisk', tap: 'Tap', fridge: 'Fridge', timer: 'Timer', pan: 'Pan', sponge: 'Sponge' },
  spotLabel: {
    fan: 'Fan',
    lights: 'Fairy lights',
    clock: 'Alarm clock',
    toaster: 'Toaster',
    dough: 'Dough',
    chair: 'Chair',
    fruit: 'Fruit bowl',
    broom: 'Broom',
  },
  right: {
    whisk: 'Yes. The whisk moved round and round. Moving is evidence of energy.',
    tap: 'Yes. The water moved. Moving is evidence of energy.',
    fridge: 'Yes. The fridge lit up inside. Light is evidence of energy.',
    timer: 'Yes. The timer made a sound. Sound is evidence of energy.',
    pan: 'Yes. The pan got warmer. Warming is evidence of energy.',
    sponge: 'Yes. The sponge changed shape. A change of shape is evidence of energy.',
  },
  findThingsLabel: 'Things in the room',
  scene: {
    tryIt: 'A kitchen with six things to try: a whisk in a bowl, a tap, a fridge, a timer, a pan on the hob and a sponge.',
    findIt:
      'A room at home. A fan is turning, fairy lights are lit, an alarm clock is ringing, a toaster is hot and dough is being pressed flat. A chair, a fruit bowl and a broom are at rest.',
  },
  say: {
    question: 'The fridge light is on, but nothing in the fridge is moving. Is that evidence of energy?',
    answers: {
      does: 'Yes. Light is evidence of energy.',
      moving: 'No. Nothing is moving, so there is no energy.',
      size: 'No. The light is too small to count.',
    },
    order: ['moving', 'size', 'does'],
    wrongMoving: 'Movement is only one kind of evidence. What is the fridge doing?',
    wrongSize: 'Small things show energy too. What is the fridge doing?',
    wrongAgain: 'Look at your five cards. Is one of them about light?',
    clue: 'One of your five cards says: it lit up.',
    right: 'Yes. Light is evidence of energy, even when nothing moves.',
    rightAfterMistake: 'Now you have it. Light is evidence of energy, even when nothing moves.',
    doneFound: 'You found out: energy shows itself in many ways, not only by movement.',
  },
  finding: 'Energy shows itself in many ways, not only by movement.',
}

/**
 * What the guide says now. Feedback on a card, a find or an answer arrives as
 * `state.message` and comes first. Every line is one of a fixed, recorded set.
 */
export function evidenceLine(state: EvidenceState, copy: SettingCopy = PLAYGROUND_COPY, setting: Setting = PLAYGROUND): string {
  if (state.message) return state.message
  switch (state.step) {
    case 'try': {
      // Two things can show the same clue, so the step is done once every kind is found.
      const allFound = kindsFound(state.tried, setting).length === KIND_ORDER.length
      if (state.memory.returning && state.tried.length > 0 && !allFound) return HUNT.try.welcomeBack
      if (state.active !== null && !state.tried.includes(state.active)) return HUNT.try.ask
      return allFound ? HUNT.try.allDone : copy.intro
    }
    case 'find': {
      const next = nextToSpot(state.spotted)
      return next ? HUNT.find.ask(next) : HUNT.find.allFound
    }
    case 'say':
      if (state.say.checked === 'right' && !state.completed) return HUNT.say.nearly
      return copy.say.question
  }
}

/** Every line the guide can say in one setting's hunt. */
export function settingLines(copy: SettingCopy): string[] {
  return [
    HUNT.say.nearly,
    copy.intro,
    HUNT.try.ask,
    ...Object.values(copy.right),
    HUNT.try.lookAgain,
    HUNT.try.lookAgainMore,
    HUNT.try.already,
    HUNT.try.allDone,
    HUNT.try.welcomeBack,
    ...KIND_ORDER.map(HUNT.find.ask),
    ...KIND_ORDER.slice(1).map(HUNT.find.wellSpotted),
    HUNT.find.allFound,
    HUNT.find.other,
    HUNT.find.resting,
    copy.say.question,
    copy.say.wrongMoving,
    copy.say.wrongSize,
    copy.say.wrongAgain,
    copy.say.clue,
    copy.say.right,
    copy.say.rightAfterMistake,
  ]
}

/** Every line the guide can say in Level 1, for the voice recordings. */
export function allEvidenceLines(): string[] {
  return [...new Set([...settingLines(PLAYGROUND_COPY), ...settingLines(KITCHEN_COPY)])]
}
