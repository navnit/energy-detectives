import type { AfterAnswer, FoodId, Moment, SpaceId, TileId } from './model'
import type { FuelState, Step } from './state'

/**
 * Every piece of text in Fuel for the Detective. Every snack is treated the same: nothing here
 * says one food is better than another, and no amounts are given.
 */

export const STEP_LABEL: Record<Step, string> = { fuel: '1 Fuel up', lens: '2 Look closer', explain: '3 Explain' }
export const FOOD_LABEL: Record<FoodId, string> = { banana: 'Banana', sandwich: 'Sandwich', apple: 'Apple' }
export const MOMENT_LABEL: Record<Moment, string> = { food: 'In the snack', running: 'Running', tree: 'At the tree' }
export const SPACE_LABEL: Record<SpaceId, string> = { food: 'In the snack', running: 'While running' }

const ATE: Record<FoodId, string> = {
  banana: 'The detective eats the banana. Now tap Run.',
  sandwich: 'The detective eats the sandwich. Now tap Run.',
  apple: 'The detective eats the apple. Now tap Run.',
}
const RAN: Record<FoodId, string> = {
  banana: 'The detective ran to the tree and got warm. The energy came from the banana.',
  sandwich: 'The detective ran to the tree and got warm. The energy came from the sandwich.',
  apple: 'The detective ran to the tree and got warm. The energy came from the apple.',
}

const LENS: Record<Moment, string> = {
  food: 'In the snack, energy is stored, waiting. Count the blocks.',
  running: 'Running, the same blocks are moving the detective, and one is warming the body.',
  tree: 'At the tree, the same blocks are warming the body and the air, with a little sound of puffing.',
}

const CHAIN_HINT: Record<SpaceId, Partial<Record<TileId, string>> & { other: string }> = {
  food: {
    electrical: 'A snack is not electrical. What kind of energy does food store?',
    other: 'Look again. Which energy is stored in food?',
  },
  running: {
    light: 'The detective does not light up. What did the body do?',
    chemical: 'While running, the stored energy turned into something else. What did the body do?',
    other: 'Look again. What did the detective do while running?',
  },
}
const MISSING: Record<'kinetic' | 'thermal', string> = {
  kinetic: 'Right so far, but the detective was moving. Which energy is that?',
  thermal: 'Right so far, but something else happened too: the detective got warm.',
}

export const AFTER_LABEL: Record<AfterAnswer, string> = {
  became: 'It became movement, then warming of the body and the air',
  usedUp: 'It was used up',
  inside: 'It is still in the snack',
}
const AFTER_HINT: Record<Exclude<AfterAnswer, 'became'>, string> = {
  usedUp: 'Energy is never used up. Where did the lens show it at the tree?',
  inside: 'The snack was eaten, and the detective ran. Where did the lens show its energy at the tree?',
}

export const COPY = {
  title: 'Fuel for the Detective',
  fuel: {
    intro: 'The detective wants to run to the tree. Choose a snack for the detective to eat first.',
    welcomeBack: 'Welcome back, detective. Choose a snack, then run to the tree.',
    ate: (food: FoodId) => ATE[food],
    ran: (food: FoodId) => RAN[food],
    allTried: 'Every snack you tried did the same: food stores energy. Look closer to see where it went.',
    snacksLabel: 'Snacks',
    run: 'Run',
    lookCloser: 'Look closer',
    tree: 'Tree',
    sceneLabel: (eaten: FoodId | null, atTree: boolean) =>
      `A park with a picnic blanket and three snacks, the detective ${atTree ? 'beside the tree' : 'by the blanket'}${eaten ? `, having eaten the ${FOOD_LABEL[eaten].toLowerCase()}` : ''}, and a tree`,
    running: 'The detective is running to the tree',
  },
  lens: {
    line: (moment: Moment) => LENS[moment],
    notRun: 'Eat a snack and run first. Then look closer.',
    stopsLabel: 'Moments',
    stored: 'Stored energy, waiting',
    moving: 'Moving',
    warming: 'Warming',
    puffing: 'and a little sound',
    sceneLabel: (moment: Moment) => `Seen through the lens: ${MOMENT_LABEL[moment].toLowerCase()}, with 3 blocks of energy`,
    explain: 'Explain',
    goFuel: 'Fuel up',
  },
  explain: {
    nearly: 'Nearly there. Eat a snack and run in step 1 to close the case.',
    goTry: 'Fuel up',
    chainAsk: 'Where was the energy, and what did it become? Fill both spaces, then check.',
    fillBoth: 'Fill both spaces first.',
    hint: (space: SpaceId, tile: TileId) => CHAIN_HINT[space][tile] ?? CHAIN_HINT[space].other,
    missing: (tile: 'kinetic' | 'thermal') => MISSING[tile],
    chainRight: 'Yes. The body used some of the chemical energy stored in the food. It became kinetic energy and thermal energy as the detective ran.',
    afterAsk: 'After the run, where is the energy the body used?',
    afterRight: 'Yes. Energy is never used up. It changes into other forms and spreads out.',
    afterHint: (a: Exclude<AfterAnswer, 'became'>) => AFTER_HINT[a],
    afterHintMore: 'Not that one either. Look closer again, and tap At the tree.',
    doneLine: 'Case closed. Food stores chemical energy. Your body uses some of it to move and keep warm.',
    welcomeBackDone: 'Welcome back, detective. You closed this case before.',
    tilesLabel: 'Energy tiles',
    answersLabel: 'Answers',
    emptyFood: 'Tap a tile to put it here',
    emptyRunning: 'More than one tile fits here',
    addAnother: 'Another tile can go here',
    full: 'Full. Tap a tile to take it out.',
    takeOutTile: 'tap to take it out',
    tryAnother: 'Try another tile',
    notThis: 'Not this one',
    somethingMissing: 'Something is missing',
    next: 'Next',
    doneTitle: 'Case closed',
    doneFound: 'Food stores chemical energy. Your body turns it into movement and warmth.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    tries: 'Snacks eaten before a run',
    notYet: 'not tried yet',
    ran: 'ran to the tree',
    finding: 'Food stores chemical energy. Running, the body turns it into kinetic energy and thermal energy. The energy is never used up: it spreads out as warmth.',
  },
} as const

export function fuelLine(state: FuelState): string {
  if (state.message !== null) return state.message
  switch (state.step) {
    case 'fuel':
      if (state.memory.returning && state.memory.closedBefore) return COPY.explain.welcomeBackDone
      if (state.eaten !== null && !state.atTree) return COPY.fuel.ate(state.eaten)
      if (state.tried.length === 3) return COPY.fuel.allTried
      return state.memory.returning ? COPY.fuel.welcomeBack : COPY.fuel.intro
    case 'lens':
      return state.tried.length > 0 ? COPY.lens.line(state.moment) : COPY.lens.notRun
    case 'explain':
      if (state.chainRight && state.afterRight && !state.completed) return COPY.explain.nearly
      if (state.chainRight && state.afterRight) return state.memory.returning ? COPY.explain.welcomeBackDone : COPY.explain.doneLine
      return state.part === 'chain' ? COPY.explain.chainAsk : COPY.explain.afterAsk
  }
}

export function allFuelLines(): string[] {
  return [
    ...new Set<string>([
      COPY.fuel.intro,
      COPY.fuel.welcomeBack,
      ...Object.values(ATE),
      ...Object.values(RAN),
      COPY.fuel.allTried,
      ...Object.values(LENS),
      COPY.lens.notRun,
      COPY.explain.chainAsk,
      COPY.explain.fillBoth,
      ...(['food', 'running'] as const).flatMap((s) => Object.values(CHAIN_HINT[s]) as string[]),
      ...Object.values(MISSING),
      COPY.explain.chainRight,
      COPY.explain.afterAsk,
      COPY.explain.afterRight,
      ...Object.values(AFTER_HINT),
      COPY.explain.afterHintMore,
      COPY.explain.nearly,
      COPY.explain.doneLine,
      COPY.explain.welcomeBackDone,
    ]),
  ]
}
