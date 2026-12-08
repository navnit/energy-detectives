import { ROUNDS } from './model'
import type { JobId, Kind, MachineId, SceneId, Step, UseId } from './model'
import type { EnergyForm } from '../ui/shared-copy'
import type { ShiftState } from './state'

/** Every piece of text in Shapeshifter Workshop. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { machine: '1 Machines', main: '2 What we want', which: '3 Which kind?' }
export const MACHINE_LABEL: Record<MachineId, string> = { lamp: 'Lamp', heater: 'Heater', fan: 'Fan', speaker: 'Speaker', solar: 'Solar panel' }
export const KIND_LABEL: Record<Kind, string> = {
  transfer: 'Transfer: it moves to another thing',
  change: 'Change: it becomes another form',
  both: 'Both',
}
export const SCENE_LABEL: Record<SceneId, string> = {
  spoon: 'Warm water warming a spoon',
  fall: 'A ball falling and speeding up',
  kick: 'A foot kicking a ball',
  torch: 'A torch lighting up a wall',
}

const JOB_ASK: Record<JobId, string> = {
  light: 'You have electricity. Make light. Which machine will do it?',
  move: 'You have electricity. Make something move. Which machine will do it?',
  sound: 'You have electricity. Make a sound. Which machine will do it?',
  warm: 'You have electricity. Make some warmth. Which machine will do it?',
  charge: 'You have light from the sun. Make electricity. Which machine will do it?',
}
const JOB_RIGHT: Record<JobId, string> = {
  light: 'Yes. A lamp changes electrical energy into light, and a little warming.',
  move: 'Yes. A fan changes electrical energy into movement, with a little sound and warming.',
  sound: 'Yes. A speaker changes electrical energy into sound.',
  warm: 'Yes. A heater changes electrical energy into warming.',
  charge: 'Yes. A solar panel changes light into electrical energy.',
}
/** A wrong machine still runs, and says what it really makes. */
const MACHINE_DOES: Record<MachineId, string> = {
  lamp: 'A lamp changes electrical energy into light, and only a little warming. Try another machine.',
  heater: 'A heater changes electrical energy into warming. Try another machine.',
  fan: 'A fan changes electrical energy into movement. Try another machine.',
  speaker: 'A speaker changes electrical energy into sound. Try another machine.',
  solar: 'A solar panel needs light going in, not electricity. Try another machine.',
}
const LAMP_BACKWARDS = 'A lamp does the opposite: it changes electrical energy into light. Try another machine.'
const FAN_NEEDS_ELECTRICITY = 'A fan needs electricity going in, not light. Try another machine.'

const USE_ASK: Record<UseId, string> = {
  fan: 'It is a hot day and the fan is on. Which energy do you want from it?',
  lamp: 'It is dark and you want to read. The lamp is on. Which energy do you want from it?',
  speaker: 'You want to listen to music. The speaker is on. Which energy do you want from it?',
}
const USE_RIGHT: Record<UseId, string> = {
  fan: 'Yes. Moving air cools you. The fan also hums and warms a little: those happen too, they are just not what you want.',
  lamp: 'Yes. Light to read by. The lamp also warms a little: that happens too, it is just not what you want.',
  speaker: 'Yes. Sound to listen to. The speaker also warms a little: that happens too, it is just not what you want.',
}
/** Picking a real but unwanted output: it is acknowledged, not called wrong. */
const USE_NOT_WANTED: Partial<Record<EnergyForm, string>> = {
  sound: 'That happens too, but is it what you want here? Think about the job.',
  thermal: 'That happens too, a little, but is it what you want here? Think about the job.',
  kinetic: 'Think about the job. What do you want this machine to give you?',
  light: 'Think about the job. What do you want this machine to give you?',
}
/** Unwanted outputs each machine really produces, so we never tell a child a lamp makes sound. */
const ACTUALLY_HAPPENS: Record<UseId, EnergyForm[]> = {
  fan: ['sound', 'thermal'],
  lamp: ['thermal'],
  speaker: ['thermal'],
}

const SCENE_ASK = 'Is this a transfer, a change of form, or both?'
const SCENE_RIGHT: Record<SceneId, string> = {
  spoon: 'Yes, a transfer. The warming moves from the water to the spoon, and stays as thermal energy.',
  fall: 'Yes, a change of form. Stored energy from the height becomes movement, in the same ball.',
  kick: 'Yes, both. Energy changes form in the body to move the leg, then moves from the foot to the ball.',
  torch: 'Yes, both. In the torch, electrical energy changes into light. Then the light carries energy to the wall.',
}
const SCENE_HINT: Record<SceneId, string> = {
  spoon: 'Look again. Does the energy change form, or does warming just move from one thing to another?',
  fall: 'Look again. Is energy moving to another thing, or changing form in the same ball?',
  kick: 'Look again. Something changes form inside the body, and something moves from the foot to the ball.',
  torch: 'Look again. What happens inside the torch, and what happens between the torch and the wall?',
}

export const COPY = {
  title: 'Shapeshifter Workshop',
  jobAsk: (job: JobId) => JOB_ASK[job],
  jobRight: (job: JobId) => JOB_RIGHT[job],
  machineDoes: (machine: MachineId, job: JobId) =>
    job === 'charge' && machine === 'lamp' ? LAMP_BACKWARDS : job === 'charge' && machine === 'fan' ? FAN_NEEDS_ELECTRICITY : MACHINE_DOES[machine],
  wantAsk: (use: UseId) => USE_ASK[use],
  wantRight: (use: UseId) => USE_RIGHT[use],
  wantNot: (form: EnergyForm, use?: UseId) =>
    use !== undefined && !ACTUALLY_HAPPENS[use].includes(form)
      ? USE_NOT_WANTED.kinetic!
      : (USE_NOT_WANTED[form] ?? USE_NOT_WANTED.kinetic!),
  sceneAsk: SCENE_ASK,
  sceneRight: (scene: SceneId) => SCENE_RIGHT[scene],
  sceneHint: (scene: SceneId) => SCENE_HINT[scene],
  welcomeBack: 'Welcome back, detective. Carry on in the workshop.',
  doneLine: 'Case closed. Transformation is energy changing form. Transfer is energy moving to another thing. Both can happen at once.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  machinesLabel: 'Machines',
  answersLabel: 'Answers',
  goesIn: 'Goes in',
  wanted: 'What we want',
  notThis: 'Not this one',
  next: 'Next',
  count: (n: number, of: number) => `${n} of ${of}`,
  doneTitle: 'Case closed',
  doneFound: 'Transformation is energy changing form. Transfer is energy moving to another thing. Both can happen at once.',
  backToLibrary: 'Back to the library',
  machineLabel: (m: MachineId, running: boolean) => `${MACHINE_LABEL[m]}${running ? ', switched on' : ''}`,
  notebook: {
    rounds: 'Done in the workshop',
    finding: 'Machines change energy from one form into another. Transfer moves energy to another thing; transformation changes its form. Many events do both.',
  },
} as const

export function shiftLine(state: ShiftState): string {
  if (state.message !== null) return state.message
  const round = ROUNDS[state.step][state.index]
  if (state.completed) return state.memory.returning ? COPY.welcomeBackDone : COPY.doneLine
  if (state.memory.returning) return COPY.welcomeBack
  if (state.step === 'machine') return COPY.jobAsk(round as JobId)
  if (state.step === 'main') return COPY.wantAsk(round as UseId)
  return SCENE_ASK
}

export function allShiftLines(): string[] {
  // Only machines offered as a wrong choice somewhere: the solar panel is offered only where it is right.
  const machines: MachineId[] = ['lamp', 'heater', 'fan', 'speaker']
  return [
    ...new Set<string>([
      ...Object.values(JOB_ASK),
      ...Object.values(JOB_RIGHT),
      ...machines.map((m) => MACHINE_DOES[m]),
      LAMP_BACKWARDS,
      FAN_NEEDS_ELECTRICITY,
      ...Object.values(USE_ASK),
      ...Object.values(USE_RIGHT),
      ...(Object.values(USE_NOT_WANTED) as string[]),
      SCENE_ASK,
      ...Object.values(SCENE_RIGHT),
      ...Object.values(SCENE_HINT),
      COPY.welcomeBack,
      COPY.doneLine,
      COPY.welcomeBackDone,
    ]),
  ]
}
