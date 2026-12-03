import type { Cue } from '../ui/useSoundCues'
import { CASE_ORDER, SECONDS } from './model'
import type { CaseId } from './model'
import type { TokensAction, TokensState } from './state'

/** Watch plays each case's sound as it slows: the swing creaks, the bell rings, the ball bounces lower. */
const CASE: Record<CaseId, Cue> = {
  swing: { sound: 'creak' },
  bell: { sound: 'bell' },
  ball: { sound: 'bounces', seconds: SECONDS * 0.8 },
}

export function tokensCues(before: TokensState, after: TokensState, _action: TokensAction): Cue[] {
  if (before.running || !after.running) return []
  if (before.step === 'slow') return [CASE[CASE_ORDER[before.caseAt]]]
  return [{ sound: 'hum', seconds: SECONDS - 0.4 }]
}
