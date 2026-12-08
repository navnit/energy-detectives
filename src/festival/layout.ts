import type { Station } from './model'

/** Where each station stands on the green, in the festival picture, and how large it is drawn. */
export const GREEN_AT: Record<Station, { x: number; y: number }> = {
  lights: { x: 6, y: 168 },
  music: { x: 348, y: 168 },
  ride: { x: 690, y: 168 },
}
export const GREEN_SCALE = 1.5
