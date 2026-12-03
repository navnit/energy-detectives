/**
 * Level 5, Shapeshifter Workshop. Machines change energy from one form into another.
 */
import type { EnergyForm } from '../ui/shared-copy'

export type Step = 'machine' | 'main' | 'which'
export const STEP_ORDER: Step[] = ['machine', 'main', 'which']

export type MachineId = 'lamp' | 'heater' | 'fan' | 'speaker' | 'solar'
export const MACHINE_IN: Record<MachineId, EnergyForm> = { lamp: 'electrical', heater: 'electrical', fan: 'electrical', speaker: 'electrical', solar: 'light' }
/** Everything each machine gives out, the form it is made for first. */
export const MACHINE_OUT: Record<MachineId, EnergyForm[]> = {
  lamp: ['light', 'thermal'],
  heater: ['thermal'],
  fan: ['kinetic', 'sound', 'thermal'],
  speaker: ['sound'],
  solar: ['electrical'],
}

/** Step 1: a job, with what goes in, what is wanted, and three machines to choose from. */
export type JobId = 'light' | 'move' | 'sound' | 'warm' | 'charge'
export const JOB_ORDER: JobId[] = ['light', 'move', 'sound', 'warm', 'charge']
export const JOB: Record<JobId, { input: EnergyForm; goal: EnergyForm; choices: MachineId[]; answer: MachineId }> = {
  light: { input: 'electrical', goal: 'light', choices: ['heater', 'lamp', 'fan'], answer: 'lamp' },
  move: { input: 'electrical', goal: 'kinetic', choices: ['speaker', 'lamp', 'fan'], answer: 'fan' },
  sound: { input: 'electrical', goal: 'sound', choices: ['speaker', 'heater', 'fan'], answer: 'speaker' },
  warm: { input: 'electrical', goal: 'thermal', choices: ['lamp', 'speaker', 'heater'], answer: 'heater' },
  charge: { input: 'light', goal: 'electrical', choices: ['lamp', 'solar', 'fan'], answer: 'solar' },
}

/** Step 2: a running machine and a task; which output is the one wanted. */
export type UseId = 'fan' | 'lamp' | 'speaker'
export const USE_ORDER: UseId[] = ['fan', 'lamp', 'speaker']
export const USE: Record<UseId, { choices: EnergyForm[]; answer: EnergyForm }> = {
  fan: { choices: ['sound', 'kinetic', 'thermal'], answer: 'kinetic' },
  lamp: { choices: ['thermal', 'light', 'sound'], answer: 'light' },
  speaker: { choices: ['light', 'thermal', 'sound'], answer: 'sound' },
}

/** Step 3: transfer, change of form, or both. */
export type SceneId = 'spoon' | 'fall' | 'kick' | 'torch'
export const SCENE_ORDER: SceneId[] = ['spoon', 'fall', 'kick', 'torch']
export type Kind = 'transfer' | 'change' | 'both'
export const KIND_ORDER: Kind[] = ['transfer', 'change', 'both']
export const SCENE_KIND: Record<SceneId, Kind> = { spoon: 'transfer', fall: 'change', kick: 'both', torch: 'both' }

/** Every round, in order, by the step it belongs to. */
export const ROUNDS: Record<Step, readonly string[]> = { machine: JOB_ORDER, main: USE_ORDER, which: SCENE_ORDER }
export type RoundKey = `${Step}:${string}`
export const ALL_ROUNDS: RoundKey[] = STEP_ORDER.flatMap((s) => ROUNDS[s].map((r) => `${s}:${r}` as RoundKey))
