import type { Cue } from '../ui/useSoundCues'
import type { StoredId } from './model'
import type { SortAction, SortState } from './state'

/** Letting each still thing go: the ball rolls, the band twangs, the torch clicks on, the banana is eaten. */
const RELEASE: Record<StoredId, Cue> = {
  ball: { sound: 'roll', seconds: 2 },
  band: { sound: 'boing' },
  battery: { sound: 'click' },
  banana: { sound: 'munch' },
}

export function sortCues(before: SortState, _after: SortState, action: SortAction): Cue[] {
  if (action.type === 'letGo' && before.active) return [RELEASE[before.active]]
  return []
}
