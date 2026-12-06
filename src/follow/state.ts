import { COPY } from './copy'
import { CASES, CASE_ORDER, SOURCE, STEP_ORDER } from './model'
import type { CaseId, Side, Step } from './model'

export interface FollowState {
  step: Step
  /** Which case within the step is on screen. */
  index: number
  /** Cases watched on this visit, so the arrow can be drawn; `plays` counts Go and Watch again. */
  played: CaseId[]
  plays: number
  /** The first thing tapped for the arrow, waiting for the second. */
  from: Side | null
  /** An arrow just drawn the wrong way round, so it can be shown and marked. */
  wrongArrow: { from: Side; to: Side } | null
  solved: CaseId[]
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnCase: number }
}

export type FollowAction =
  | { type: 'goStep'; step: Step }
  | { type: 'play' }
  | { type: 'tap'; side: Side }
  | { type: 'nextCase' }
  | { type: 'reset' }

export const caseOf = (state: Pick<FollowState, 'step' | 'index'>): CaseId => CASES[state.step][state.index]

export function initialFollowState(saved: { solved?: CaseId[]; completed?: boolean } = {}): FollowState {
  const solved = CASE_ORDER.filter((c) => saved.solved?.includes(c))
  const completed = saved.completed === true || solved.length === CASE_ORDER.length
  // Open where the child got to: the first step with a case still to do.
  const step = STEP_ORDER.find((s) => CASES[s].some((c) => !solved.includes(c))) ?? 'new'
  const index = Math.max(CASES[step].findIndex((c) => !solved.includes(c)), 0)
  return {
    step,
    index,
    played: [],
    plays: 0,
    from: null,
    wrongArrow: null,
    solved,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: solved.length > 0 || completed, wrongOnCase: 0 },
  }
}

function freshCase(state: FollowState): FollowState {
  return { ...state, from: null, wrongArrow: null, message: null, memory: { ...state.memory, wrongOnCase: 0 } }
}

export function followReducer(state: FollowState, action: FollowAction): FollowState {
  const acted = { ...state.memory, returning: false }
  switch (action.type) {
    case 'goStep': {
      // A step opens on its first case still to do.
      const index = Math.max(CASES[action.step].findIndex((c) => !state.solved.includes(c)), 0)
      return freshCase({ ...state, step: action.step, index, memory: acted })
    }

    case 'play': {
      const c = caseOf(state)
      const played = state.played.includes(c) ? state.played : [...state.played, c]
      return { ...state, played, plays: state.plays + 1, from: null, wrongArrow: null, message: null, memory: acted }
    }

    case 'tap': {
      const c = caseOf(state)
      if (state.solved.includes(c)) return state
      if (!state.played.includes(c)) return { ...state, message: COPY.watchFirst }
      if (state.from === null) return { ...state, from: action.side, wrongArrow: null, message: null, memory: acted }
      if (state.from === action.side) return { ...state, from: null, message: null }
      if (state.from === SOURCE[c]) {
        const solved = [...state.solved, c]
        return {
          ...state,
          solved,
          from: null,
          wrongArrow: null,
          completed: state.completed || solved.length === CASE_ORDER.length,
          message: COPY.right(c),
          memory: acted,
        }
      }
      const times = state.memory.wrongOnCase + 1
      return {
        ...state,
        from: null,
        wrongArrow: { from: state.from, to: action.side },
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.hintMore : COPY.hint(c),
        memory: { ...acted, wrongOnCase: times },
      }
    }

    case 'nextCase': {
      if (!state.solved.includes(caseOf(state))) return state
      if (state.index < CASES[state.step].length - 1) return freshCase({ ...state, index: state.index + 1 })
      const nextStep =
        STEP_ORDER[STEP_ORDER.indexOf(state.step) + 1] ??
        STEP_ORDER.find((s) => CASES[s].some((c) => !state.solved.includes(c)))
      if (!nextStep) return state
      return freshCase({ ...state, step: nextStep, index: Math.max(CASES[nextStep].findIndex((c) => !state.solved.includes(c)), 0) })
    }

    case 'reset':
      return initialFollowState()
  }
}
