/**
 * Level 3, Fuel for the Detective. A park with a picnic blanket, three snacks, the detective
 * and a tree. Positions are in the scene's units (viewBox 0 0 1024 508). The grass is at y = 400.
 */

export type FoodId = 'banana' | 'sandwich' | 'apple'
export const FOOD_ORDER: FoodId[] = ['banana', 'sandwich', 'apple']

export const GROUND_Y = 400
/** Where the detective stands (left edge) before and after the run, and how wide it is drawn. */
export const START_X = 40
export const TREE_X = 900
export const DETECTIVE_W = 96
export const END_X = TREE_X - 40 - DETECTIVE_W
export const RUN_TIME = 2.2
export const detectiveAt = (t: number) => START_X + (END_X - START_X) * Math.min(Math.max(t / RUN_TIME, 0), 1)

export type Moment = 'food' | 'running' | 'tree'
export const MOMENT_ORDER: Moment[] = ['food', 'running', 'tree']

/** Explain, part 1: two spaces. While running takes up to three tiles. */
export type SpaceId = 'food' | 'running'
export const SPACE_ORDER: SpaceId[] = ['food', 'running']
export type TileId = 'kinetic' | 'light' | 'sound' | 'thermal' | 'electrical' | 'chemical'
export const TILE_ORDER: TileId[] = ['kinetic', 'light', 'sound', 'thermal', 'electrical', 'chemical']
export const RUNNING_MAX = 3

/** Explain, part 2: after the run, where is the energy the body used? */
export type AfterAnswer = 'became' | 'usedUp' | 'inside'
export const AFTER_ORDER: AfterAnswer[] = ['usedUp', 'became', 'inside']
