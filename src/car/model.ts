/**
 * Level 7, The Stopped Car. A pushed toy car slows and stops; ten tokens stand for its moving
 * energy and move, as it slows, into warming and sound. Positions are in the scene's units
 * (viewBox 0 0 1024 508).
 */

export type Floor = 'smooth' | 'carpet'
export const FLOOR_ORDER: Floor[] = ['smooth', 'carpet']

/** Where the car's back starts, and how far it rolls on each floor after the same push. */
export const START_X = 170
export const CAR_W = 84
export const DISTANCE: Record<Floor, number> = { smooth: 600, carpet: 220 }
/** The car's speed as the push ends, the same on both floors. */
const SPEED = 380

/** Steady slowing from the same speed: covering distance D takes 2D / speed. */
export const rollTime = (floor: Floor) => (2 * DISTANCE[floor]) / SPEED

/** How far the car has rolled `t` seconds after the push. */
export function travelled(floor: Floor, t: number): number {
  const s = Math.min(Math.max(t / rollTime(floor), 0), 1)
  return DISTANCE[floor] * (1 - (1 - s) * (1 - s))
}

/** Where the car's back is `t` seconds after the push, starting from `from`. */
export const carAt = (floor: Floor, t: number, from = START_X) => from + travelled(floor, t)

/** The car's speed now, as a share of its speed at the push. */
export const speedShare = (floor: Floor, t: number) => 1 - Math.min(Math.max(t / rollTime(floor), 0), 1)

export const TOKENS = 10
export type Destination = 'thermal' | 'sound'
/**
 * Where each token goes, in the order they leave Moving. A model, not a measurement: most goes
 * into warming, a little into sound. Eight and two.
 */
export const GOES: Destination[] = ['thermal', 'thermal', 'sound', 'thermal', 'thermal', 'thermal', 'thermal', 'sound', 'thermal', 'thermal']
/** How long a token takes to move from one box to another, in seconds. */
export const FLIGHT = 0.45

/**
 * When the k-th token leaves Moving. Moving energy goes with the speed squared, so tokens leave
 * quickly at first and the last one leaves as the car stops.
 */
export function leaveTime(floor: Floor, k: number): number {
  return rollTime(floor) * (1 - Math.sqrt((TOKENS - 1 - k) / TOKENS))
}

/** The whole roll: the car stops, then the last token lands. */
export const totalTime = (floor: Floor) => leaveTime(floor, TOKENS - 1) + FLIGHT

export interface TokensNow {
  kinetic: number
  thermal: number
  sound: number
  /** Tokens on their way: which one (0 to 9), where it is going, and how far there (0 to 1). */
  flying: { k: number; to: Destination; part: number }[]
}

export function tokensAt(floor: Floor, t: number): TokensNow {
  const now: TokensNow = { kinetic: 0, thermal: 0, sound: 0, flying: [] }
  for (let k = 0; k < TOKENS; k++) {
    const left = leaveTime(floor, k)
    if (t < left) now.kinetic++
    else if (t < left + FLIGHT) now.flying.push({ k, to: GOES[k], part: (t - left) / FLIGHT })
    else now[GOES[k]]++
  }
  return now
}

export type Step = 'roll' | 'tokens' | 'floors' | 'explain'
export const STEP_ORDER: Step[] = ['roll', 'tokens', 'floors', 'explain']

/** Step 1: three clues to find once the car has stopped. */
export type Clue = 'wheels' | 'floor' | 'sound'
export const CLUE_ORDER: Clue[] = ['wheels', 'floor', 'sound']

/** Step 3: the guess made before both cars are pushed. */
export type Guess = 'smooth' | 'carpet' | 'same'
export const GUESS_ORDER: Guess[] = ['smooth', 'carpet', 'same']

/** Questions in steps 2, 3 and 4, each with one right answer. */
export type QuestionId = 'moving' | 'total' | 'stopped' | 'why' | 'less' | 'most' | 'claim'
export type AnswerId =
  | 'n0'
  | 'n2'
  | 'n8'
  | 'n10'
  | 'onSmooth'
  | 'onCarpet'
  | 'bothSame'
  | 'rubs'
  | 'weaker'
  | 'heavier'
  | 'kinetic'
  | 'thermal'
  | 'sound'
  | 'chemical'
  | 'light'
  | 'electrical'
  | 'warmSound'
  | 'vanished'
  | 'spread'
  | 'still'

export const QUESTIONS = { tokens: ['moving', 'total'], floors: ['stopped', 'why'], explain: ['less', 'most', 'claim'] } as const satisfies Record<Exclude<Step, 'roll'>, readonly QuestionId[]>

export const ANSWERS: Record<QuestionId, AnswerId[]> = {
  moving: ['n0', 'n2', 'n10'],
  total: ['n0', 'n8', 'n10'],
  stopped: ['onSmooth', 'onCarpet', 'bothSame'],
  why: ['rubs', 'weaker', 'heavier'],
  less: ['kinetic', 'thermal', 'sound', 'chemical'],
  most: ['warmSound', 'light', 'electrical'],
  claim: ['vanished', 'spread', 'still'],
}

export const RIGHT: Record<QuestionId, AnswerId> = { moving: 'n0', total: 'n10', stopped: 'onCarpet', why: 'rubs', less: 'kinetic', most: 'warmSound', claim: 'spread' }
