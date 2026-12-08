import type { BatteryId, Guess, Moment, OffAnswer, SpaceId, TileId } from './model'
import type { Step, TorchState } from './state'

/** Every piece of text in Battery and Torch. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { shine: '1 Make it shine', lens: '2 Look closer', explain: '3 Explain' }
export const BATTERY_LABEL: Record<BatteryId, string> = { big: 'Big', medium: 'Medium', tiny: 'Tiny' }
export const MOMENT_LABEL: Record<Moment, string> = { off: 'Switched off', wire: 'Along the wire', bulb: 'At the bulb' }
export const GUESS_LABEL: Record<Guess, string> = { yes: 'Yes, it will light', no: 'No, it will not' }
export const SPACE_LABEL: Record<SpaceId, string> = { battery: 'In the battery', wire: 'Along the wire', bulb: 'Out of the bulb' }

const WORKS: Record<Guess, string> = {
  yes: 'Yes, it lights up. The battery fits and touches both ends, so energy can flow to the bulb.',
  no: 'It does light up. The battery fits and touches both ends, so energy can flow to the bulb.',
}
const TOO_SHORT: Record<Guess, string> = {
  yes: 'It does not light. The tiny battery is too short to touch both ends, so nothing can flow.',
  no: 'You were right: it does not light. The tiny battery is too short to touch both ends, so nothing can flow.',
}

const LENS: Record<Moment, string> = {
  off: 'Switched off, the battery is storing energy. Count the blocks.',
  wire: 'Switched on, the same blocks are carried along the wire to the bulb.',
  bulb: 'At the bulb, the same blocks shine out, with a little warming.',
}

const CHAIN_HINT: Record<SpaceId, Partial<Record<TileId, string>> & { other: string }> = {
  battery: {
    electrical: 'A battery is not electrical energy. What does it store?',
    other: 'Look again. Which energy is stored in a battery?',
  },
  wire: {
    chemical: 'The stored energy stays in the battery until it flows. What is carried along the wire?',
    other: 'Look again. Which energy is carried along a wire by electricity?',
  },
  bulb: {
    other: 'Look again. What comes out of a lit bulb?',
  },
}

const OFF_LABEL: Record<OffAnswer, string> = {
  storing: 'Storing chemical energy, waiting',
  sending: 'Sending electrical energy to the bulb',
  nothing: 'Nothing: it has no energy',
}
const OFF_HINT: Record<Exclude<OffAnswer, 'storing'>, string> = {
  sending: 'Switched off, nothing flows along the wire. Where is the energy?',
  nothing: 'It is not empty. Nothing is happening right now, but its energy is waiting.',
}

export { OFF_LABEL }

export const COPY = {
  title: 'Battery and Torch',
  shine: {
    intro: 'Make the torch shine. Tap a battery to put it in, then switch on.',
    welcomeBack: 'Welcome back, detective. Put a battery in and switch on.',
    tooBig: 'That battery is too big. It will not go in.',
    predict: 'It is in. Will the torch light up when you switch it on?',
    works: (guess: Guess) => WORKS[guess],
    tooShort: (guess: Guess) => TOO_SHORT[guess],
    noBattery: 'Nothing happens. There is no battery in the torch.',
    off: 'Switched off. The battery is still storing energy, waiting.',
    allTried: 'You tried all three batteries. Look closer to see where the energy goes.',
    batteriesLabel: 'Batteries',
    guessLabel: 'Will it light up?',
    switchOn: 'Switch on',
    switchOff: 'Switch off',
    takeOut: 'Take the battery out',
    lookCloser: 'Look closer',
    sceneLabel: (inTorch: BatteryId | null, on: boolean, lit: boolean) =>
      `A torch cut open on a table, ${inTorch ? `with the ${BATTERY_LABEL[inTorch].toLowerCase()} battery in it` : 'with no battery in it'}, ${on ? 'switched on' : 'switched off'}${lit ? ', shining' : ''}. Three batteries beside it: big, medium and tiny.`,
    parts: { wire: 'Wire', bulb: 'Bulb' },
  },
  lens: {
    line: (moment: Moment) => LENS[moment],
    notLit: 'Make the torch shine first. Then look closer.',
    stopsLabel: 'Moments',
    stored: 'Stored energy, waiting',
    carried: 'Carried along the wire',
    shining: 'Shining',
    warming: 'and a little warming',
    sceneLabel: (moment: Moment) => `Seen through the lens: ${MOMENT_LABEL[moment].toLowerCase()}, with 3 blocks of energy`,
    explain: 'Explain',
    goShine: 'Make it shine',
  },
  explain: {
    nearly: 'Nearly there. Try all three batteries in step 1 to close the case.',
    goTry: 'Make it shine',
    chainAsk: 'Put the energy in order: in the battery, along the wire, out of the bulb. Then check.',
    fillAll: 'Fill all three spaces first.',
    hint: (space: SpaceId, tile: TileId) => CHAIN_HINT[space][tile] ?? CHAIN_HINT[space].other,
    missingLight: 'Right so far, but what does a lit bulb give out that you can see?',
    chainRight: 'Yes. Chemical energy stored in the battery, carried along the wire as electrical energy, out of the bulb as light, and a little thermal.',
    offAsk: 'The torch is switched off, with the battery still in it. What is the battery doing?',
    offRight: 'Yes. A battery stores chemical energy. Only when the torch is on does energy flow along the wire.',
    offHint: (a: Exclude<OffAnswer, 'storing'>) => OFF_HINT[a],
    offHintMore: 'Not that one either. Look closer again at Switched off.',
    doneLine: 'Case closed. A battery stores chemical energy. Switched on, energy is carried along the wire and the bulb shines.',
    welcomeBackDone: 'Welcome back, detective. You closed this case before.',
    tilesLabel: 'Energy tiles',
    answersLabel: 'Answers',
    emptySpace: 'Tap a tile to put it here',
    emptyBulb: 'One or two tiles fit here',
    addAnother: 'Another tile can go here',
    full: 'Full. Tap a tile to take it out.',
    takeOutTile: 'tap to take it out',
    tryAnother: 'Try another tile',
    notThis: 'Not this one',
    somethingMissing: 'Something is missing',
    next: 'Next',
    doneTitle: 'Case closed',
    doneFound: 'A battery stores chemical energy. Switched on, energy is carried along the wire and the bulb shines.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    tries: 'Batteries tried',
    notYet: 'not tried yet',
    result: { tooBig: 'too big to go in', works: 'the torch shone', tooShort: 'too short: no light' },
    finding: 'A battery stores chemical energy. Switched on, energy is carried along the wire as electrical energy, and the bulb gives out light and a little warming.',
  },
} as const

export function torchLine(state: TorchState): string {
  if (state.message !== null) return state.message
  switch (state.step) {
    case 'shine':
      if (state.memory.returning && state.memory.closedBefore) return COPY.explain.welcomeBackDone
      if (state.inTorch !== null && state.inTorch !== 'big' && state.guess === null && !state.on) return COPY.shine.predict
      if (state.tried.length === 3) return COPY.shine.allTried
      return state.memory.returning ? COPY.shine.welcomeBack : COPY.shine.intro
    case 'lens':
      return state.lit ? COPY.lens.line(state.moment) : COPY.lens.notLit
    case 'explain':
      if (state.chainRight && state.offRight && !state.completed) return COPY.explain.nearly
      if (state.chainRight && state.offRight) return state.memory.returning ? COPY.explain.welcomeBackDone : COPY.explain.doneLine
      return state.part === 'chain' ? COPY.explain.chainAsk : COPY.explain.offAsk
  }
}

export function allTorchLines(): string[] {
  const spaces: SpaceId[] = ['battery', 'wire', 'bulb']
  return [
    ...new Set<string>([
      COPY.shine.intro,
      COPY.shine.welcomeBack,
      COPY.shine.tooBig,
      COPY.shine.predict,
      ...Object.values(WORKS),
      ...Object.values(TOO_SHORT),
      COPY.shine.noBattery,
      COPY.shine.off,
      COPY.shine.allTried,
      ...Object.values(LENS),
      COPY.lens.notLit,
      COPY.explain.chainAsk,
      COPY.explain.fillAll,
      ...spaces.flatMap((s) => Object.values(CHAIN_HINT[s]) as string[]),
      COPY.explain.missingLight,
      COPY.explain.chainRight,
      COPY.explain.offAsk,
      COPY.explain.offRight,
      ...Object.values(OFF_HINT),
      COPY.explain.offHintMore,
      COPY.explain.nearly,
      COPY.explain.doneLine,
      COPY.explain.welcomeBackDone,
    ]),
  ]
}
