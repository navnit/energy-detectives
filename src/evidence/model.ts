/**
 * Level 1, "Find the Evidence". A child meets energy only through what it does: no
 * scientific names yet. The level has two hunts with the same rules and different
 * settings, a playground and a kitchen. Each setting is described here as data.
 */

/** The five kinds of evidence that energy is there, in the order they are asked for. */
export type Kind = 'movement' | 'light' | 'sound' | 'warming' | 'shape'
export const KIND_ORDER: Kind[] = ['movement', 'light', 'sound', 'warming', 'shape']

export type SettingKey = 'evidence' | 'kitchen'

export interface Setting {
  /** The things the child can try in the first picture. Tapping one makes something happen. */
  objectOrder: readonly string[]
  objectKind: Record<string, Kind>
  /**
   * The things in the second picture. Five are doing something; three are at rest.
   * A thing at rest has no kind: nothing is happening there right now, which is
   * not the same as having no energy.
   */
  spotOrder: readonly string[]
  spotKind: Record<string, Kind | null>
}

export type ObjectId = 'football' | 'swing' | 'torch' | 'bell' | 'hands' | 'band'
export type SpotId = 'roundabout' | 'lamp' | 'radio' | 'mug' | 'trampoline' | 'bicycle' | 'ball' | 'kite'

export const PLAYGROUND: Setting = {
  objectOrder: ['football', 'swing', 'torch', 'bell', 'hands', 'band'],
  objectKind: { football: 'movement', swing: 'movement', torch: 'light', bell: 'sound', hands: 'warming', band: 'shape' },
  spotOrder: ['roundabout', 'lamp', 'radio', 'mug', 'trampoline', 'bicycle', 'ball', 'kite'],
  spotKind: { roundabout: 'movement', lamp: 'light', radio: 'sound', mug: 'warming', trampoline: 'shape', bicycle: null, ball: null, kite: null },
}

export const KITCHEN: Setting = {
  objectOrder: ['whisk', 'tap', 'fridge', 'timer', 'pan', 'sponge'],
  objectKind: { whisk: 'movement', tap: 'movement', fridge: 'light', timer: 'sound', pan: 'warming', sponge: 'shape' },
  spotOrder: ['fan', 'lights', 'clock', 'toaster', 'dough', 'chair', 'fruit', 'broom'],
  spotKind: { fan: 'movement', lights: 'light', clock: 'sound', toaster: 'warming', dough: 'shape', chair: null, fruit: null, broom: null },
}

export const SETTINGS: Record<SettingKey, Setting> = { evidence: PLAYGROUND, kitchen: KITCHEN }

/** The playground's lists, by their old names. */
export const OBJECT_ORDER = PLAYGROUND.objectOrder as ObjectId[]
export const OBJECT_KIND = PLAYGROUND.objectKind as Record<ObjectId, Kind>
export const SPOT_ORDER = PLAYGROUND.spotOrder as SpotId[]
export const SPOT_KIND = PLAYGROUND.spotKind as Record<SpotId, Kind | null>

/** The kinds of evidence a list of tried things has shown, in the usual order. */
export function kindsFound(tried: readonly string[], setting: Setting = PLAYGROUND): Kind[] {
  return KIND_ORDER.filter((kind) => tried.some((object) => setting.objectKind[object] === kind))
}

/** The kind the child is asked to find next in the second picture, or null when all are found. */
export function nextToSpot(spotted: Kind[]): Kind | null {
  return KIND_ORDER.find((kind) => !spotted.includes(kind)) ?? null
}
