import type { Cue } from '../ui/useSoundCues'
import { launchDuration } from './model'
import type { LauncherAction, LauncherState } from './state'
import { PUSH } from './useLaunch'

/** The spring springs back with a boing, then the car rumbles along until it stops. */
export function launcherCues(before: LauncherState, after: LauncherState, _action: LauncherAction): Cue[] {
  if (!before.running && after.running && after.lastRun) return [{ sound: 'boing' }, { sound: 'roll', seconds: launchDuration(after.lastRun), delay: PUSH }]
  return []
}
