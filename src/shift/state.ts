import { COPY } from './copy'
import { ALL_ROUNDS, JOB, ROUNDS, SCENE_KIND, STEP_ORDER, USE } from './model'
import type { JobId, Kind, MachineId, RoundKey, SceneId, Step, UseId } from './model'
import type { EnergyForm } from '../ui/shared-copy'

export interface ShiftState {
  step: Step
  /** The round on screen within the step. */
  index: number
  /** Rounds answered right, as `step:round`. */
  done: RoundKey[]
  /** The last thing picked in this round, so it can be shown running or marked. */
  picked: string | null
  /** Things picked wrongly in this round, each marked. */
  wrong: string[]
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean }
}

export type ShiftAction = { type: 'goStep'; step: Step } | { type: 'pick'; value: string } | { type: 'next' } | { type: 'reset' }

export const roundKey = (s: Pick<ShiftState, 'step' | 'index'>): RoundKey => `${s.step}:${ROUNDS[s.step][s.index]}` as RoundKey

function firstOpen(step: Step, done: readonly RoundKey[]): number {
  return Math.max(ROUNDS[step].findIndex((r) => !done.includes(`${step}:${r}` as RoundKey)), 0)
}

export function initialShiftState(saved: { done?: string[]; completed?: boolean } = {}): ShiftState {
  const done = ALL_ROUNDS.filter((r) => saved.done?.includes(r))
  const completed = saved.completed === true || done.length === ALL_ROUNDS.length
  const step = STEP_ORDER.find((s) => ROUNDS[s].some((r) => !done.includes(`${s}:${r}` as RoundKey))) ?? 'which'
  return {
    step,
    index: firstOpen(step, done),
    done,
    picked: null,
    wrong: [],
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: done.length > 0 || completed },
  }
}

/** Whether a pick is right for the round on screen, and what the guide says. */
function judge(state: ShiftState, value: string): { right: boolean; text: string } {
  const round = ROUNDS[state.step][state.index]
  if (state.step === 'machine') {
    const job = round as JobId
    return value === JOB[job].answer ? { right: true, text: COPY.jobRight(job) } : { right: false, text: COPY.machineDoes(value as MachineId, job) }
  }
  if (state.step === 'main') {
    const use = round as UseId
    return value === USE[use].answer ? { right: true, text: COPY.wantRight(use) } : { right: false, text: COPY.wantNot(value as EnergyForm, use) }
  }
  const scene = round as SceneId
  return value === SCENE_KIND[scene] ? { right: true, text: COPY.sceneRight(scene) } : { right: false, text: COPY.sceneHint(scene) }
}

export function shiftReducer(state: ShiftState, action: ShiftAction): ShiftState {
  switch (action.type) {
    case 'goStep':
      return { ...state, step: action.step, index: firstOpen(action.step, state.done), picked: null, wrong: [], message: null, memory: { returning: false } }

    case 'pick': {
      const key = roundKey(state)
      if (state.done.includes(key)) return state
      const { right, text } = judge(state, action.value)
      const memory = { returning: false }
      if (right) {
        const done = [...state.done, key]
        return { ...state, done, picked: action.value, message: text, completed: state.completed || done.length === ALL_ROUNDS.length, memory }
      }
      return {
        ...state,
        picked: action.value,
        wrong: state.wrong.includes(action.value) ? state.wrong : [...state.wrong, action.value],
        wrongChecks: state.wrongChecks + 1,
        message: text,
        memory,
      }
    }

    case 'next': {
      if (!state.done.includes(roundKey(state))) return state
      if (state.index < ROUNDS[state.step].length - 1) return { ...state, index: state.index + 1, picked: null, wrong: [], message: null }
      const nextStep =
        STEP_ORDER[STEP_ORDER.indexOf(state.step) + 1] ??
        STEP_ORDER.find((s) => ROUNDS[s].some((r) => !state.done.includes(`${s}:${r}` as RoundKey)))
      if (!nextStep) return state
      return { ...state, step: nextStep, index: firstOpen(nextStep, state.done), picked: null, wrong: [], message: null }
    }

    case 'reset':
      return initialShiftState()
  }
}

export type { Kind }
