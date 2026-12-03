import type { Cue } from '../ui/useSoundCues'
import type { ScanAction, ScanState } from './state'

/** Scanning a thing that makes sound or moves lets it be heard. */
const THING: Partial<Record<string, Cue>> = {
  speaker: { sound: 'music' },
  car: { sound: 'roll', seconds: 1.6 },
  lamp: { sound: 'click' },
}

export function scanCues(_before: ScanState, _after: ScanState, action: ScanAction): Cue[] {
  if (action.type === 'scan') return THING[action.thing] ? [THING[action.thing]!] : []
  return []
}
