/**
 * Level 3, Wind-up Toy: wind a robot's key one, two or three turns and let it go. It walks,
 * whirring, and stops. Positions are in the scene's units (viewBox 0 0 1024 508). The table top is at y = 400.
 */

export type Turns = 1 | 2 | 3
export const TURN_OPTIONS: Turns[] = [1, 2, 3]

export const FLOOR_Y = 400
/** Where the robot starts (its left edge), its width, and how far it walks for each turn. */
export const START_X = 90
export const ROBOT_W = 86
export const PER_TURN = 230
/** Marks on the table: where the robot's front stops after one, two or three turns. */
export const markX = (turns: Turns) => START_X + ROBOT_W + PER_TURN * turns

/** A wound robot walks at a steady pace until its spring has unwound, then stops. */
export const PACE = 190
export const walkDuration = (turns: Turns) => (PER_TURN * turns) / PACE
export function robotAt(turns: Turns, t: number): number {
  return START_X + Math.min(Math.max(t, 0) * PACE, PER_TURN * turns)
}

export type Guess = 'walk' | 'still'

/** Explain: three questions, one at a time. */
export type QuestionId = 'store' | 'walking' | 'source'
export const QUESTION_ORDER: QuestionId[] = ['store', 'walking', 'source']
export type TileAnswer = 'gravitational' | 'elastic' | 'chemical' | 'kinetic' | 'sound' | 'light' | 'thermal'
export type SourceAnswer = 'you' | 'key' | 'nowhere'

export const STORE_TILES: TileAnswer[] = ['gravitational', 'elastic', 'chemical']
export const WALKING_TILES: TileAnswer[] = ['kinetic', 'sound', 'light', 'thermal']
/** While it walks it moves and whirrs. A little warming happens too, so thermal is not wrong; it is not needed. */
export const WALKING_RIGHT: TileAnswer[] = ['kinetic', 'sound']
export const WALKING_ALLOWED: TileAnswer[] = ['kinetic', 'sound', 'thermal']
export const SOURCE_ORDER: SourceAnswer[] = ['key', 'you', 'nowhere']
