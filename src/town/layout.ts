import type { JobId } from './model'

/** Where each place sits on the town map: four across the top, three below. */
export const MAP_AT: Record<JobId, { x: number; y: number }> = {
  sign: { x: 22, y: 14 },
  torch: { x: 274, y: 14 },
  bell: { x: 526, y: 14 },
  pump: { x: 778, y: 14 },
  cart: { x: 148, y: 262 },
  cool: { x: 400, y: 262 },
  village: { x: 652, y: 262 },
}
