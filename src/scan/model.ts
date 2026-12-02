/**
 * Level 2, "Scan the Town". The child meets the names of six forms of energy, uses
 * them on new pictures, then finds several forms in one working thing.
 */

/** The six forms this level introduces, in the order their tiles are shown. */
export type Form = 'kinetic' | 'light' | 'sound' | 'thermal' | 'electrical' | 'chemical'
export const FORM_ORDER: Form[] = ['kinetic', 'light', 'sound', 'thermal', 'electrical', 'chemical']

/** Step 1: the things in the living room, each showing one form. */
export type ThingId = 'lamp' | 'car' | 'speaker' | 'water' | 'charger' | 'apple' | 'battery'
export const THING_ORDER: ThingId[] = ['lamp', 'car', 'speaker', 'water', 'charger', 'apple', 'battery']
export const THING_FORM: Record<ThingId, Form> = {
  lamp: 'light',
  car: 'kinetic',
  speaker: 'sound',
  water: 'thermal',
  charger: 'electrical',
  apple: 'chemical',
  // The catch: a battery stores chemical energy. It is not electrical energy itself.
  battery: 'chemical',
}

/** Step 2: new pictures, one form each. */
export type RoundId = 'football' | 'torch' | 'bell' | 'soup' | 'circuit' | 'sandwich'
export const ROUND_ORDER: RoundId[] = ['football', 'torch', 'bell', 'soup', 'circuit', 'sandwich']
export const ROUND_FORM: Record<RoundId, Form> = {
  football: 'kinetic',
  torch: 'light',
  bell: 'sound',
  soup: 'thermal',
  circuit: 'electrical',
  sandwich: 'chemical',
}

/** Step 3: working things with energy going in and several forms coming out. */
export type ApplianceId = 'fan' | 'tv'
export const APPLIANCE_ORDER: ApplianceId[] = ['fan', 'tv']
export const APPLIANCE: Record<ApplianceId, { in: Form; out: Form[] }> = {
  fan: { in: 'electrical', out: ['kinetic', 'sound', 'thermal'] },
  tv: { in: 'electrical', out: ['light', 'sound', 'thermal'] },
}
/** How many tiles the "Comes out" space holds. */
export const OUT_MAX = 3

/** The forms met so far in step 1, in tile order. */
export function formsMet(scanned: readonly ThingId[]): Form[] {
  return FORM_ORDER.filter((form) => scanned.some((thing) => THING_FORM[thing] === form))
}
