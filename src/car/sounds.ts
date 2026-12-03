import type { Cue } from '../ui/useSoundCues'
import { rollTime, totalTime } from './model'
import type { CarAction, CarState } from './state'

/** The car rumbles as it rolls; Listen plays the quiet rumble again. */
export function carCues(before: CarState, after: CarState, action: CarAction): Cue[] {
  if (!before.running && after.running) return [{ sound: 'roll', seconds: before.step === 'roll' ? rollTime('smooth') : totalTime('smooth') }]
  if (action.type === 'check' && action.clue === 'sound') return [{ sound: 'roll', seconds: 1.4 }]
  return []
}
