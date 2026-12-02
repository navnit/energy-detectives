/**
 * Level 3, Elastic Launcher: squash a spring, let it go, and see how far the car rolls.
 * Positions are in the scene's units (viewBox 0 0 1024 508). The floor is at y = 400.
 */

export type Squash = 'little' | 'more' | 'lot'
export const SQUASH_ORDER: Squash[] = ['little', 'more', 'lot']

/** Blocks of stored energy for each squash: 1, 2 and 3, as for the Ramp's starts. */
export const BLOCKS: Record<Squash, number> = { little: 1, more: 2, lot: 3 }

export const FLOOR_Y = 400
/** The wall the spring is fixed to, and the spring's length at rest and squashed. */
export const WALL_X = 70
export const SPRING_REST = 120
export const SPRING_LENGTH: Record<Squash, number> = { little: 96, more: 72, lot: 48 }
/** The car is 84 wide; its back rests against the spring's free end. */
export const CAR_W = 84
/** Where the car's back starts once the spring has pushed it off: the spring's rest length. */
export const LAUNCH_X = WALL_X + SPRING_REST
/** How far the car rolls on the rough floor for each block of stored energy. */
export const PER_BLOCK = 180
/** The mat on the floor: the car is on it when it is wholly between the mat's ends. */
export const BOX = { from: 530, to: 660 }

export type Result = 'short' | 'in' | 'far'

/** Where the car's back is when it stops. */
export const stopX = (squash: Squash) => LAUNCH_X + PER_BLOCK * BLOCKS[squash]

export function resultOf(squash: Squash): Result {
  const back = stopX(squash)
  if (back < BOX.from) return 'short'
  if (back + CAR_W > BOX.to) return 'far'
  return 'in'
}

/** The car slows at a steady rate on the rough floor, so it takes longer to stop from further. */
const SLOWING = 280
export function launchDuration(squash: Squash): number {
  const d = stopX(squash) - LAUNCH_X
  return Math.sqrt((2 * d) / SLOWING)
}

/** Where the car's back is `t` seconds after it leaves the spring. */
export function carAt(squash: Squash, t: number): number {
  const d = stopX(squash) - LAUNCH_X
  const T = launchDuration(squash)
  const s = Math.min(Math.max(t / T, 0), 1)
  // Steady slowing: distance grows as 1 - (1 - s)^2.
  return LAUNCH_X + d * (1 - (1 - s) * (1 - s))
}

/** Explain: three questions, one at a time, each with one right answer. */
export type QuestionId = 'store' | 'stopped' | 'why'
export const QUESTION_ORDER: QuestionId[] = ['store', 'stopped', 'why']
export type AnswerId =
  | 'gravitational'
  | 'elastic'
  | 'chemical'
  | 'warming'
  | 'usedUp'
  | 'backIn'
  | 'more'
  | 'lighter'
  | 'smoother'
export const RIGHT_ANSWER: Record<QuestionId, AnswerId> = { store: 'elastic', stopped: 'warming', why: 'more' }
