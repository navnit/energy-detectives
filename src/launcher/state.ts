import { COPY } from './copy'
import { QUESTION_ORDER, RIGHT_ANSWER, SQUASH_ORDER, resultOf } from './model'
import type { AnswerId, QuestionId, Squash } from './model'

export type { AnswerId, QuestionId } from './model'
export { QUESTION_ORDER } from './model'

export type Step = 'launch' | 'lens' | 'explain'
export type Moment = 'squashed' | 'moving' | 'stopped'
export const MOMENT_ORDER: Moment[] = ['squashed', 'moving', 'stopped']

export interface LauncherState {
  step: Step
  /** The squash picked: the child's prediction of which lands the car in the box. */
  chosen: Squash | null
  /** True while the car is rolling. */
  running: boolean
  /** The squash of the launch in progress, or of the last one. */
  lastRun: Squash | null
  /** Squashes launched so far, in the order first tried. */
  tried: Squash[]
  moment: Moment
  /** Explain: the question on screen, the questions answered right, and the wrong answer just picked. */
  question: number
  answered: QuestionId[]
  wrong: AnswerId | null
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnQuestion: number }
}

export type LauncherAction =
  | { type: 'goStep'; step: Step }
  | { type: 'choose'; squash: Squash }
  | { type: 'launch' }
  | { type: 'launchEnded' }
  | { type: 'goMoment'; moment: Moment }
  | { type: 'answer'; answer: AnswerId }
  | { type: 'nextQuestion' }
  | { type: 'reset' }

/** The experiment itself: every squash launched. Answering Explain alone does not close the case. */
export const experimentDone = (state: { tried: readonly Squash[] }) => SQUASH_ORDER.every((s) => state.tried.includes(s))

/** The launch the lens shows: the last one on this visit, else the last one saved. */
export function lensSquash(state: LauncherState): Squash | null {
  return state.lastRun ?? state.tried[state.tried.length - 1] ?? null
}

export function initialLauncherState(saved: { tried?: Squash[]; completed?: boolean } = {}): LauncherState {
  // Keep the chronological order in which squashes were first tried, so Look closer opens on the last one.
  const tried = (saved.tried ?? []).filter((s, i, all) => SQUASH_ORDER.includes(s) && all.indexOf(s) === i)
  const completed = saved.completed === true
  return {
    step: 'launch',
    chosen: null,
    running: false,
    lastRun: null,
    tried,
    moment: 'squashed',
    question: completed ? QUESTION_ORDER.length - 1 : 0,
    answered: completed ? [...QUESTION_ORDER] : [],
    wrong: null,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: tried.length > 0 || completed, wrongOnQuestion: 0 },
  }
}

export function launcherReducer(state: LauncherState, action: LauncherAction): LauncherState {
  switch (action.type) {
    case 'goStep':
      if (state.running) return state
      return { ...state, step: action.step, wrong: null, message: null }

    case 'choose':
      if (state.running) return state
      return { ...state, chosen: action.squash, message: null }

    case 'launch':
      if (state.running || state.chosen === null) return state
      return { ...state, running: true, lastRun: state.chosen, moment: 'squashed', message: null, memory: { ...state.memory, returning: false } }

    case 'launchEnded': {
      if (!state.running || state.lastRun === null) return state
      const fresh = !state.tried.includes(state.lastRun)
      const tried = fresh ? [...state.tried, state.lastRun] : state.tried
      const allNow = fresh && tried.length === SQUASH_ORDER.length
      const completed = state.completed || (state.answered.length === QUESTION_ORDER.length && experimentDone({ tried }))
      return { ...state, running: false, tried, completed, message: allNow ? COPY.launch.allTried : COPY.launch.result(resultOf(state.lastRun)) }
    }

    case 'goMoment':
      return { ...state, moment: action.moment, message: null }

    case 'answer': {
      const q = QUESTION_ORDER[state.question]
      if (state.answered.includes(q)) return state
      const memory = { ...state.memory, returning: false }
      if (action.answer === RIGHT_ANSWER[q]) {
        const answered = [...state.answered, q]
        const all = answered.length === QUESTION_ORDER.length
        return { ...state, answered, wrong: null, completed: state.completed || (all && experimentDone(state)), message: COPY.explain.right(q), memory }
      }
      const times = state.memory.wrongOnQuestion + 1
      return {
        ...state,
        wrong: action.answer,
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.explain.hintMore(q) : COPY.explain.hint(action.answer),
        memory: { ...memory, wrongOnQuestion: times },
      }
    }

    case 'nextQuestion': {
      const q = QUESTION_ORDER[state.question]
      if (!state.answered.includes(q) || state.question >= QUESTION_ORDER.length - 1) return state
      return { ...state, question: state.question + 1, wrong: null, message: null, memory: { ...state.memory, wrongOnQuestion: 0 } }
    }

    case 'reset':
      return initialLauncherState()
  }
}
