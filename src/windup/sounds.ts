import type { Cue } from '../ui/useSoundCues'
import { walkDuration } from './model'
import type { WindupAction, WindupState } from './state'

/** Each turn of the key clicks; let go, the robot whirrs as it walks. */
export function windupCues(before: WindupState, after: WindupState, action: WindupAction): Cue[] {
  if (action.type === 'turnKey' && after.turns > before.turns) return [{ sound: 'click' }]
  if (!before.running && after.running && after.lastRun) return [{ sound: 'whirr', seconds: walkDuration(after.lastRun) }]
  return []
}
