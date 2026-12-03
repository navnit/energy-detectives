import type { Cue } from '../ui/useSoundCues'
import type { MachineId } from './model'
import type { ShiftAction, ShiftState } from './state'

/** A machine picked runs: the speaker plays, the fan hums, the lamp and heater click on. */
const MACHINE: Partial<Record<MachineId, Cue>> = {
  speaker: { sound: 'music' },
  fan: { sound: 'hum', seconds: 1.6 },
  lamp: { sound: 'click' },
  heater: { sound: 'click' },
}

export function shiftCues(before: ShiftState, _after: ShiftState, action: ShiftAction): Cue[] {
  if (action.type !== 'pick' || before.step !== 'machine') return []
  const cue = MACHINE[action.value as MachineId]
  return cue ? [cue] : []
}
