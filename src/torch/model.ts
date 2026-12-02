/**
 * Level 3, Battery and Torch. A torch drawn cut open on a table, and three batteries.
 * Positions are in the scene's units (viewBox 0 0 1024 508). The table top is at y = 400.
 */

export type BatteryId = 'big' | 'medium' | 'tiny'
export const BATTERY_ORDER: BatteryId[] = ['big', 'medium', 'tiny']

/** What happens with each battery: too big to go in, fits and works, or goes in but too short. */
export type Fit = 'tooBig' | 'works' | 'tooShort'
export const BATTERY_FIT: Record<BatteryId, Fit> = { big: 'tooBig', medium: 'works', tiny: 'tooShort' }

export type Guess = 'yes' | 'no'

export const TABLE_Y = 400
/** The torch body, its battery space between two contacts, and the bulb in its head. */
export const BODY = { x: 480, y: 300, w: 380, h: 80 }
export const SPACE = { from: 500, to: 664, top: 318, bottom: 362 }
export const BULB = { x: 900, y: 340 }

/** Each battery's size: lying in the torch, `length` runs along it and `thick` across it. */
export const BATTERY_SIZE: Record<BatteryId, { length: number; thick: number }> = {
  big: { length: 176, thick: 62 },
  medium: { length: 160, thick: 40 },
  tiny: { length: 12, thick: 38 },
}

/** Where each battery waits on the table, standing on its side, left to right. */
export const BATTERY_SPOT: Record<BatteryId, number> = { big: 30, medium: 236, tiny: 418 }

export type Moment = 'off' | 'wire' | 'bulb'
export const MOMENT_ORDER: Moment[] = ['off', 'wire', 'bulb']
/** Blocks of energy in the lens: the same three at every moment. */
export const BLOCKS = 3

/** Explain, part 1: a chain of three spaces. */
export type SpaceId = 'battery' | 'wire' | 'bulb'
export const SPACE_ORDER: SpaceId[] = ['battery', 'wire', 'bulb']
export type TileId = 'kinetic' | 'light' | 'sound' | 'thermal' | 'electrical' | 'chemical'
export const TILE_ORDER: TileId[] = ['kinetic', 'light', 'sound', 'thermal', 'electrical', 'chemical']
/** The last space holds up to two tiles: light, and the little warming that comes with it. */
export const BULB_MAX = 2

/** Explain, part 2: the torch is off with the battery in. */
export type OffAnswer = 'storing' | 'sending' | 'nothing'
export const OFF_ORDER: OffAnswer[] = ['sending', 'storing', 'nothing']
