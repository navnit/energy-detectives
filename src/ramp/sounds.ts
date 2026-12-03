import type { Cue } from '../ui/useSoundCues'
import { simulateRun } from './model'
import type { RampAction, RampState } from './state'

/** The ball rumbles down the ramp and along the rough track, for as long as it rolls. */
export function rampCues(before: RampState, after: RampState, _action: RampAction): Cue[] {
  if (!before.running && after.running && after.lastRun) return [{ sound: 'roll', seconds: simulateRun(after.lastRun).duration }]
  return []
}
