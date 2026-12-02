/**
 * Level 1, "Find the Evidence": what is in the two playground pictures, and which kind
 * of evidence each thing shows. No scientific names yet: a child meets energy here only
 * through what it does.
 */

/** The five kinds of evidence that energy is there, in the order they are asked for. */
export type Kind = 'movement' | 'light' | 'sound' | 'warming' | 'shape'
export const KIND_ORDER: Kind[] = ['movement', 'light', 'sound', 'warming', 'shape']

/** The things the child can try in the first picture. Tapping one makes something happen. */
export type ObjectId = 'football' | 'swing' | 'torch' | 'bell' | 'hands' | 'band'
export const OBJECT_ORDER: ObjectId[] = ['football', 'swing', 'torch', 'bell', 'hands', 'band']
export const OBJECT_KIND: Record<ObjectId, Kind> = {
  football: 'movement',
  swing: 'movement',
  torch: 'light',
  bell: 'sound',
  hands: 'warming',
  band: 'shape',
}

/**
 * The things in the second picture. Five are doing something; three are at rest.
 * A thing at rest has no kind: nothing is happening there right now, which is
 * not the same as having no energy.
 */
export type SpotId = 'roundabout' | 'lamp' | 'radio' | 'mug' | 'trampoline' | 'bicycle' | 'ball' | 'kite'
export const SPOT_ORDER: SpotId[] = ['roundabout', 'lamp', 'radio', 'mug', 'trampoline', 'bicycle', 'ball', 'kite']
export const SPOT_KIND: Record<SpotId, Kind | null> = {
  roundabout: 'movement',
  lamp: 'light',
  radio: 'sound',
  mug: 'warming',
  trampoline: 'shape',
  bicycle: null,
  ball: null,
  kite: null,
}

/** The kinds of evidence a list of tried objects has shown, in the usual order. */
export function kindsFound(tried: ObjectId[]): Kind[] {
  return KIND_ORDER.filter((kind) => tried.some((object) => OBJECT_KIND[object] === kind))
}

/** The kind the child is asked to find next in the second picture, or null when all are found. */
export function nextToSpot(spotted: Kind[]): Kind | null {
  return KIND_ORDER.find((kind) => !spotted.includes(kind)) ?? null
}
