import type { Cue } from '../ui/useSoundCues'
import type { CaseId } from './model'
import { caseOf } from './state'
import type { FollowAction, FollowState } from './state'

/** Go plays each case: marbles clack when they meet, a ball is kicked, a bell rings, a torch clicks on. */
const CASE: Partial<Record<CaseId, Cue>> = {
  marbles: { sound: 'clack', delay: 0.8 },
  kick: { sound: 'kick', delay: 0.27 },
  bell: { sound: 'bell' },
  torch: { sound: 'click' },
}

export function followCues(before: FollowState, _after: FollowState, action: FollowAction): Cue[] {
  if (action.type !== 'play') return []
  const cue = CASE[caseOf(before)]
  return cue ? [cue] : []
}
