import type { Cue } from '../ui/useSoundCues'
import { RUN_TIME } from './model'
import type { FuelAction, FuelState } from './state'

/** A snack is eaten with a munch; the run is quick soft steps. */
export function fuelCues(before: FuelState, after: FuelState, action: FuelAction): Cue[] {
  if (action.type === 'eat') return [{ sound: 'munch' }]
  if (!before.running && after.running) return [{ sound: 'steps', seconds: RUN_TIME }]
  return []
}
