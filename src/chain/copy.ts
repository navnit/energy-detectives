import { ROUND_ORDER, STEP_ORDER } from './model'
import type { PictureId, RoundId, Step } from './model'
import type { ChainState } from './state'

/** Every piece of text in Chain Builder. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { build: '1 Build', gap: '2 Missing link', fix: '3 Fix it', branch: '4 Branch' }

export const PICTURE_LABEL: Record<PictureId, string> = {
  lamp: 'A lamp plugged in and switched on',
  fall: 'A ball falling from a shelf',
  torch: 'A torch with a battery inside, shining',
  drum: 'A child beating a drum',
  solarFan: 'A solar panel in the sunshine, with a wire to a fan that is spinning',
  windLamp: 'A wind turbine turning, with a wire to a lamp that is lit',
  mixer: 'A food mixer plugged in and mixing',
}

const ASK: Record<RoundId, string> = {
  lamp: 'Build the chain for the light we want from the lamp. Put the tiles in order, then check.',
  fall: 'Build the chain for the falling ball. Put the tiles in order, then check.',
  torch: 'Now three tiles. Build the chain for the torch, then check.',
  drum: 'Build the chain for the drum, then check. Where does the drummer get the energy?',
  torchGap: 'One link is missing. Which energy goes in the gap?',
  drumGap: 'One link is missing. Which energy goes in the gap?',
  solarGap: 'One link is missing. Which energy goes in the gap?',
  torchFix: 'This chain is in the wrong order. Tap two tiles to swap them, then check.',
  windFix: 'This chain is in the wrong order too. Tap two tiles to swap them, then check.',
  mixer: 'The mixer gives out three things at once. Fill all three branches, then check.',
}

const RIGHT: Record<RoundId, string> = {
  lamp: 'Yes. Electrical energy along the wire, light from the lamp, and a little warming too.',
  fall: 'Yes. Gravitational potential energy up high, kinetic energy as it falls.',
  torch: 'Yes. Chemical energy in the battery, electrical energy along the wire, light from the bulb.',
  drum: 'Yes. Chemical energy from food, kinetic energy in the moving arms, sound from the drum.',
  torchGap: 'Yes. Electrical energy carries it from the battery to the bulb.',
  drumGap: "Yes. The chain starts with chemical energy from the drummer's food.",
  solarGap: 'Yes. The fan spins: kinetic energy at the end.',
  torchFix: 'Yes, fixed. Chemical, then electrical, then light.',
  windFix: 'Yes, fixed. The wind turns the blades, the turbine makes electricity, the lamp gives light.',
  mixer: 'Yes. One input, three outputs at once: kinetic, sound and thermal. That is a branching chain.',
}

/** Hints by where the first wrong space is in a line of tiles. */
const HINT = {
  start: 'Look again at the start. Where does the energy come from, or where is it stored?',
  middle: 'Look again at the middle. What carries the energy from the start to the end?',
  end: 'Look again at the end. What does the energy do: what do you see, hear or feel?',
  fillAll: 'Fill every space first.',
  gap: 'Not that one. Read the chain either side of the gap.',
  branch: 'Look again. Does the mixer do that? It spins, it whirrs, and it gets warm.',
}

export const COPY = {
  title: 'Chain Builder',
  ask: (r: RoundId) => ASK[r],
  right: (r: RoundId) => RIGHT[r],
  hint: HINT,
  welcomeBack: 'Welcome back, detective. Carry on building chains.',
  doneLine: 'Case closed. Energy can go through several steps in a chain, and one input can branch into several outputs.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  tilesLabel: 'Energy tiles',
  chainLabel: 'The chain',
  space: (n: number) => `Space ${n}`,
  empty: 'Tap a tile',
  gapLabel: 'Missing link',
  goesIn: 'Goes in',
  comesOut: 'Comes out',
  picked: 'picked to swap',
  tryAnother: 'Try another tile',
  check: 'Check',
  next: 'Next',
  count: (n: number, of: number) => `${n} of ${of}`,
  doneTitle: 'Case closed',
  doneFound: 'Energy can go through several steps in a chain, and one input can branch into several outputs.',
  backToLibrary: 'Back to the library',
  notebook: {
    chains: 'Chains built',
    finding: 'An energy chain shows where energy starts, what carries it, and what it does in the end. One input can branch into several outputs at once.',
  },
} as const

export function chainLine(state: ChainState): string {
  if (state.message !== null) return state.message
  if (state.done.length === ROUND_ORDER.length && state.step === STEP_ORDER[STEP_ORDER.length - 1]) return state.memory.returning ? COPY.welcomeBackDone : COPY.doneLine
  if (state.memory.returning) return COPY.welcomeBack
  return ASK[state.round]
}

export function allChainLines(): string[] {
  return [...new Set<string>([...ROUND_ORDER.flatMap((r) => [ASK[r], RIGHT[r]]), ...Object.values(HINT), COPY.welcomeBack, COPY.doneLine, COPY.welcomeBackDone])]
}

