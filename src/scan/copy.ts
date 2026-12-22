import { APPLIANCE, APPLIANCE_ORDER, FORM_ORDER, formsMet, ROUND_ORDER, THING_ORDER } from './model'
import type { ApplianceId, Form, RoundId, ThingId } from './model'
import { caseClosed } from './state'
import type { ScanState, Step } from './state'

/** Every piece of text in Scan the Town. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { scan: '1 Scan it', name: '2 Name it', all: '3 Find them all' }

/** Each form's name as it is said in a sentence. */
export const FORM_SAID: Record<Form, string> = {
  kinetic: 'kinetic',
  light: 'light',
  sound: 'sound',
  thermal: 'thermal',
  electrical: 'electrical',
  chemical: 'chemical',
}

export const THING_LABEL: Record<ThingId, string> = {
  lamp: 'Lamp',
  car: 'Toy car',
  speaker: 'Speaker',
  water: 'Warm water',
  charger: 'Charger',
  apple: 'Apple',
  battery: 'Battery',
}

/** What the guide says when a thing is scanned. Each links what the child saw in Level 1 to a name. */
export const THING_LINE: Record<ThingId, string> = {
  lamp: 'The lamp lights up the room. That is light energy.',
  car: 'The toy car is moving. Moving things have kinetic energy.',
  speaker: 'The speaker is playing music. What you hear is sound energy.',
  water: 'The water is warm. Look closer: its tiny particles are jiggling. That is thermal energy.',
  charger: 'Energy is carried along the charger wire by electricity. That is electrical energy.',
  apple: 'Nothing is happening to the apple right now, but it stores chemical energy. Food does.',
  battery:
    'A battery is not electrical energy. It stores chemical energy. In a working circuit, that energy is carried away by electricity.',
}

/** The short note on the scan card, under the tile. */
export const THING_NOTE: Record<ThingId, string> = {
  lamp: 'It lights up.',
  car: 'It is moving.',
  speaker: 'It makes a sound.',
  water: 'It is warm. Its particles jiggle.',
  charger: 'Energy goes along the wire.',
  apple: 'Stored in food.',
  battery: 'Stored, not electrical.',
}

export const ROUND_LABEL: Record<RoundId, string> = {
  football: 'A football rolling across the grass',
  torch: 'A torch that is switched on',
  bell: 'A bell that is ringing',
  soup: 'A bowl of warm soup',
  circuit: 'A battery joined by wires to a bulb that is lit',
  sandwich: 'A sandwich on a plate',
}

/** Each picture's question asks about one thing, so it has one answer. */
const QUESTION: Record<RoundId, string> = {
  football: 'The football is rolling. Which energy does it have because it is moving?',
  torch: 'The torch is switched on. Which energy comes out of the front?',
  bell: 'The bell is ringing. Which energy do your ears pick up?',
  soup: 'The soup is warm. Which energy makes it warm?',
  circuit: 'The bulb is lit. Which energy is carried along the wires to the bulb?',
  sandwich: 'Nothing is happening to the sandwich right now. Which energy does it store?',
}

const ROUND_RIGHT: Record<RoundId, string> = {
  football: 'Yes. The football has kinetic energy because it is moving.',
  torch: 'Yes. The torch gives out light energy.',
  bell: 'Yes. The bell gives out sound energy.',
  soup: 'Yes. Warm soup has thermal energy.',
  circuit: 'Yes. Electrical energy is carried along the wires.',
  sandwich: 'Yes. Food stores chemical energy.',
}

const ROUND_HINT: Record<RoundId, string> = {
  football: 'Look again. What is the football doing?',
  torch: 'Look again. What can you see coming from the torch?',
  bell: 'Look again. What would you hear?',
  soup: 'Look again. How would the bowl feel in your hands?',
  circuit: 'Look again at the wires. The battery stores energy, but what travels along the wires?',
  sandwich: 'Look again. A sandwich is food. Which energy is stored in food?',
}

/** A second wrong tile on the same picture names the tile's short explanation. */
const ROUND_HINT_MORE: Record<RoundId, string> = {
  football: 'Not that one either. Find the tile for movement energy.',
  torch: 'Not that one either. Find the tile for what you see.',
  bell: 'Not that one either. Find the tile for what you hear.',
  soup: 'Not that one either. Hot soup has fast jiggling particles. Find the tile for them.',
  circuit: 'Not that one either. Find the tile for energy carried by electricity.',
  sandwich: 'Not that one either. Find the tile for energy stored in food and fuel.',
}

export const APPLIANCE_LABEL: Record<ApplianceId, string> = { fan: 'Fan', tv: 'TV' }

const ASK: Record<ApplianceId, string> = {
  fan: 'The fan is on. Which energy goes in? Which energies come out? Fill both spaces, then check.',
  tv: 'The TV is on. Which energy goes in? Which energies come out? Fill both spaces, then check.',
}

const APPLIANCE_RIGHT: Record<ApplianceId, string> = {
  fan: 'Yes. Electrical energy goes in. Kinetic, sound and thermal energy come out.',
  tv: 'Yes. Electrical energy goes in. Light, sound and thermal energy come out.',
}

const CLUE: Record<ApplianceId, string> = {
  fan: 'Energy comes in along the wire. Then watch the blades, listen, and feel the motor after a while.',
  tv: 'Energy comes in along the wire. Then look at the screen, listen, and feel the back after a while.',
}

/** What to look, listen or feel for when a form that comes out is still missing. */
const MISSING: Record<Form, string> = {
  kinetic: 'Right so far, but something else comes out too. Watch the blades.',
  light: 'Right so far, but something else comes out too. Look at the screen.',
  sound: 'Right so far, but something else comes out too. Listen to it.',
  thermal: 'Right so far, but something else comes out too. Feel it after it has been on a while.',
  // Never missing from "Comes out", but every form has a line.
  electrical: 'Right so far, but something else comes out too. Look, listen and feel.',
  chemical: 'Right so far, but something else comes out too. Look, listen and feel.',
}

/** A tile in "Comes out" that does not belong there, for each thing. */
const OUT_WRONG: Record<ApplianceId, Partial<Record<Form, string>>> = {
  fan: {
    light: 'The fan does not light up. Look at what it does.',
    electrical: 'Electrical energy goes in along the wire. What comes out?',
    chemical: 'There is no food or fuel in a fan. What does it do when it is on?',
  },
  tv: {
    kinetic: 'The TV does not move. What does it do when it is on?',
    electrical: 'Electrical energy goes in along the wire. What comes out?',
    chemical: 'There is no food or fuel in a TV. What does it do when it is on?',
  },
}

export const COPY = {
  title: 'Scan the Town',
  scan: {
    /** Read after a thing's name by a screen reader once it has been scanned. */
    scannedMark: ', scanned',
    intro: 'Tap a thing to scan it with the lens. The lens names an energy you can find there.',
    welcomeBack: 'Welcome back, detective. Carry on scanning.',
    allScanned: 'You met all six forms of energy. Tap Next to use their names.',
    thingsLabel: 'Things to scan',
    sceneLabel: 'A living room with a lamp, a toy car, a speaker, a cup of warm water, a charger, an apple and a battery',
    met: (n: number) => `Forms met: ${n} of 6`,
    zoomLabel: 'Zoomed in: the tiny particles of the warm water, jiggling',
    jiggleAgain: 'Jiggle again',
    next: 'Next',
  },
  name: {
    question: (round: RoundId) => QUESTION[round],
    right: (round: RoundId) => ROUND_RIGHT[round],
    hint: (round: RoundId) => ROUND_HINT[round],
    hintMore: (round: RoundId) => ROUND_HINT_MORE[round],
    allNamed: 'You named all six. Tap Next to find several in one thing.',
    picture: (n: number) => `Picture ${n} of 6`,
    tilesLabel: 'Energy tiles',
    notThis: 'Not this one',
    nextPicture: 'Next picture',
    next: 'Next',
  },
  all: {
    ask: (appliance: ApplianceId) => ASK[appliance],
    /** Beside the picture, so it is still there when the guide's line changes to a hint. */
    question: 'Which energy goes in? Which energies come out?',
    right: (appliance: ApplianceId) => APPLIANCE_RIGHT[appliance],
    clue: (appliance: ApplianceId) => CLUE[appliance],
    missing: (form: Form) => MISSING[form],
    outWrong: (appliance: ApplianceId, form: Form) =>
      OUT_WRONG[appliance][form] ?? 'That one does not come out of it. Look, listen and feel again.',
    fillBoth: 'Fill both spaces first.',
    inChemical: 'Nothing inside it stores energy like food or a battery. Follow the wire to the plug. What comes in along it?',
    inWrong: 'That is not what comes in. Follow the wire to the plug. What comes in along it?',
    nextThing: 'Tap Next to look at the TV.',
    welcomeBackDone: 'Welcome back, detective. You closed this case before. Here is the TV again.',
    // Both things are right, but some pictures in Name it are still to do.
    nameFirst: 'Both are right. Now name the six pictures to close the case.',
    goName: 'Name it',
    goesIn: 'Goes in',
    plug: 'Plug',
    wire: 'Wire',
    comesOut: 'Comes out',
    emptyIn: 'Tap a tile to put it here',
    emptyOut: 'More than one tile fits here',
    addAnother: 'Another tile can go here',
    outFull: 'Full. Tap a tile to take it out.',
    takeOut: 'tap to take it out',
    tilesLabel: 'Energy tiles',
    notThis: 'Not this one',
    tryAnother: 'Try another tile',
    somethingMissing: 'Something is missing',
    next: 'Next',
    doneTitle: 'Case closed',
    doneFound: 'Energy has different forms, and one thing can involve several.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    forms: 'Forms of energy met',
    notYet: 'not met yet',
    finding: 'Energy has different forms, and one thing can involve several.',
  },
} as const

/** What the guide says now: feedback if there is some, otherwise the step's usual line. */
export function scanLine(state: ScanState): string {
  if (state.message !== null) return state.message
  switch (state.step) {
    case 'scan':
      // Two things store chemical energy, so the step is done once every form is met.
      if (formsMet(state.scanned).length === FORM_ORDER.length) return COPY.scan.allScanned
      return state.memory.returning ? COPY.scan.welcomeBack : COPY.scan.intro
    case 'name': {
      if (state.named.length === ROUND_ORDER.length) return COPY.name.allNamed
      return COPY.name.question(ROUND_ORDER[state.round])
    }
    case 'all':
      if (state.solved.length === APPLIANCE_ORDER.length) {
        if (!caseClosed(state.named, state.solved)) return COPY.all.nameFirst
        return state.memory.returning ? COPY.all.welcomeBackDone : COPY.all.doneFound
      }
      if (state.solved.includes(state.appliance)) return COPY.all.nextThing
      return COPY.all.ask(state.appliance)
  }
}

/** Every line the guide can say in this activity. Each one has a recorded clip per voice. */
export function allScanLines(): string[] {
  const lines = new Set<string>([
    COPY.scan.intro,
    COPY.scan.welcomeBack,
    COPY.scan.allScanned,
    ...THING_ORDER.map((t) => THING_LINE[t]),
    COPY.name.allNamed,
    ...ROUND_ORDER.flatMap((r) => [QUESTION[r], ROUND_RIGHT[r], ROUND_HINT[r], ROUND_HINT_MORE[r]]),
    ...APPLIANCE_ORDER.flatMap((a) => [ASK[a], APPLIANCE_RIGHT[a], CLUE[a]]),
    // Only an output a thing really gives out can be missing; only one it does not give out can be wrong.
    ...APPLIANCE_ORDER.flatMap((a) => APPLIANCE[a].out.map((f) => MISSING[f])),
    ...APPLIANCE_ORDER.flatMap((a) => FORM_ORDER.filter((f) => !APPLIANCE[a].out.includes(f)).map((f) => COPY.all.outWrong(a, f))),
    COPY.all.fillBoth,
    COPY.all.inChemical,
    COPY.all.inWrong,
    COPY.all.nextThing,
    COPY.all.welcomeBackDone,
    COPY.all.nameFirst,
    COPY.all.doneFound,
  ])
  return [...lines]
}
