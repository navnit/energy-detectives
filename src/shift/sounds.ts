import type { Cue } from '../ui/useSoundCues'
import { JOB, MACHINE_IN, ROUNDS } from './model'
import type { JobId, MachineId } from './model'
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
  const job = ROUNDS.machine[before.index] as JobId
  const machine = action.value as MachineId
  // A machine that needs electricity does not switch on or hum when the job only has light.
  if (MACHINE_IN[machine] !== JOB[job].input) return []
  const cue = MACHINE[machine]
  return cue ? [cue] : []
}
