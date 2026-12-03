/**
 * Level 4, Where Did It Go?: seven short cases. In each, the child watches something happen,
 * then draws an arrow from where the energy came from to where it went.
 */
import type { EnergyForm } from '../ui/shared-copy'

export type Step = 'moving' | 'heating' | 'carried' | 'new'
export const STEP_ORDER: Step[] = ['moving', 'heating', 'carried', 'new']

export type CaseId = 'marbles' | 'kick' | 'spoon' | 'spoonBack' | 'torch' | 'bell' | 'sun'
export const CASES: Record<Step, CaseId[]> = {
  moving: ['marbles', 'kick'],
  heating: ['spoon', 'spoonBack'],
  carried: ['torch', 'bell'],
  new: ['sun'],
}
export const CASE_ORDER: CaseId[] = STEP_ORDER.flatMap((s) => CASES[s])

/** The two things in each case: `a` on the left, `b` on the right. */
export type Side = 'a' | 'b'
/** Where the energy came from in each case. */
export const SOURCE: Record<CaseId, Side> = { marbles: 'a', kick: 'a', spoon: 'a', spoonBack: 'b', torch: 'a', bell: 'a', sun: 'a' }
/** The energy carried, for the arrow's colour once it is right. */
export const CARRIED: Record<CaseId, EnergyForm> = {
  marbles: 'kinetic',
  kick: 'kinetic',
  spoon: 'thermal',
  spoonBack: 'thermal',
  torch: 'light',
  bell: 'sound',
  sun: 'light',
}
/** Where each thing stands in the picture (centre), in scene units; tappable areas are drawn round them. */
export const SPOT: Record<CaseId, Record<Side, { x: number; y: number; w: number; h: number }>> = {
  marbles: { a: { x: 150, y: 330, w: 140, h: 80 }, b: { x: 480, y: 330, w: 140, h: 80 } },
  kick: { a: { x: 120, y: 210, w: 180, h: 200 }, b: { x: 420, y: 330, w: 140, h: 80 } },
  spoon: { a: { x: 200, y: 200, w: 260, h: 210 }, b: { x: 560, y: 150, w: 180, h: 260 } },
  spoonBack: { a: { x: 200, y: 200, w: 260, h: 210 }, b: { x: 560, y: 150, w: 180, h: 260 } },
  torch: { a: { x: 90, y: 300, w: 200, h: 110 }, b: { x: 760, y: 90, w: 180, h: 320 } },
  bell: { a: { x: 110, y: 160, w: 180, h: 250 }, b: { x: 730, y: 250, w: 160, h: 160 } },
  sun: { a: { x: 110, y: 40, w: 200, h: 200 }, b: { x: 520, y: 340, w: 300, h: 70 } },
}
