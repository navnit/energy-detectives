import type { Cue } from '../ui/useSoundCues'
import type { EvidenceAction, EvidenceState } from './state'

/** What each thing sounds like when it does its thing. Things that make no sound stay silent. */
const THING: Record<string, Cue> = {
  bell: { sound: 'bell' },
  football: { sound: 'kick' },
  swing: { sound: 'creak' },
  band: { sound: 'boing' },
  torch: { sound: 'click' },
  timer: { sound: 'timer' },
  whisk: { sound: 'mixer', seconds: 1.4 },
  tap: { sound: 'water', seconds: 1.4 },
  fridge: { sound: 'click' },
  radio: { sound: 'music' },
  clock: { sound: 'alarm' },
  fan: { sound: 'hum', seconds: 1.6 },
  trampoline: { sound: 'boing' },
}

export function evidenceCues(_before: EvidenceState, _after: EvidenceState, action: EvidenceAction): Cue[] {
  if (action.type === 'act') return THING[action.object] ? [THING[action.object]] : []
  if (action.type === 'tapSpot') return THING[action.spot] ? [THING[action.spot]] : []
  return []
}
