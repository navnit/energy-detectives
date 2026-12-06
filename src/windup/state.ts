import { COPY } from './copy'
import { QUESTION_ORDER, STORE_TILES, TURN_OPTIONS, WALKING_ALLOWED, WALKING_RIGHT } from './model'
import type { Guess, QuestionId, SourceAnswer, TileAnswer, Turns } from './model'

export type Step = 'wind' | 'lens' | 'explain'
export type Moment = 'wound' | 'walking' | 'stopped'
export const MOMENT_ORDER: Moment[] = ['wound', 'walking', 'stopped']

export interface WindupState {
  step: Step
  /** Turns of the key so far, 0 to 3. Letting go unwinds it. */
  turns: number
  /** The child's guess, asked once before the first go. */
  guess: Guess | null
  running: boolean
  lastRun: Turns | null
  /** Numbers of turns tried, in the order first tried. */
  tried: Turns[]
  moment: Moment
  question: number
  answered: QuestionId[]
  /** Tiles picked for the walking question, which takes more than one. */
  picked: TileAnswer[]
  /** The wrong answer just given, so it can be marked; `missing` when a needed tile was left out. */
  wrong: TileAnswer | SourceAnswer | 'missing' | null
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnQuestion: number }
}

export type WindupAction =
  | { type: 'goStep'; step: Step }
  | { type: 'turnKey' }
  | { type: 'predict'; guess: Guess }
  | { type: 'letGo' }
  | { type: 'walkEnded' }
  | { type: 'goMoment'; moment: Moment }
  | { type: 'answer'; answer: TileAnswer | SourceAnswer }
  | { type: 'toggle'; tile: TileAnswer }
  | { type: 'check' }
  | { type: 'nextQuestion' }
  | { type: 'reset' }

export function initialWindupState(saved: { tried?: Turns[]; completed?: boolean } = {}): WindupState {
  // Keep the chronological order in which turn counts were first tried, so Look closer opens on the last one.
  const tried = (saved.tried ?? []).filter((n, i, all) => TURN_OPTIONS.includes(n) && all.indexOf(n) === i)
  const completed = saved.completed === true
  return {
    step: 'wind',
    turns: 0,
    guess: null,
    running: false,
    lastRun: null,
    tried,
    moment: 'wound',
    question: completed ? QUESTION_ORDER.length - 1 : 0,
    answered: completed ? [...QUESTION_ORDER] : [],
    picked: [],
    wrong: null,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: tried.length > 0 || completed, wrongOnQuestion: 0 },
  }
}

/** The experiment itself: one, two and three turns all tried. Answering Explain alone does not close the case. */
export const experimentDone = (state: { tried: readonly number[] }) => TURN_OPTIONS.every((n) => state.tried.includes(n))

/** A right answer: kept, and the case closes once all three are in and the experiment is done. */
function right(state: WindupState, q: QuestionId): WindupState {
  const answered = [...state.answered, q]
  return {
    ...state,
    answered,
    wrong: null,
    completed: state.completed || (answered.length === QUESTION_ORDER.length && experimentDone(state)),
    message: COPY.explain.right(q),
    memory: { returning: false, wrongOnQuestion: 0 },
  }
}

/** A wrong answer: marked, counted, and hinted; a second wrong answer gets a fuller hint. */
function wrong(state: WindupState, q: QuestionId, mark: WindupState['wrong'], hint: string): WindupState {
  const times = state.memory.wrongOnQuestion + 1
  return {
    ...state,
    wrong: mark,
    wrongChecks: state.wrongChecks + 1,
    message: times >= 2 ? COPY.explain.hintMore(q) : hint,
    memory: { returning: false, wrongOnQuestion: times },
  }
}

export function windupReducer(state: WindupState, action: WindupAction): WindupState {
  switch (action.type) {
    case 'goStep':
      if (state.running) return state
      return { ...state, step: action.step, wrong: null, message: null }

    case 'turnKey':
      if (state.running) return state
      if (state.turns >= 3) return { ...state, message: COPY.wind.full }
      return { ...state, turns: state.turns + 1, message: null, memory: { ...state.memory, returning: false } }

    case 'predict':
      return { ...state, guess: action.guess, message: null }

    case 'letGo': {
      if (state.running || state.turns === 0) return state
      // The guess is asked before the first go only.
      if (state.tried.length === 0 && state.guess === null) return state
      return { ...state, running: true, lastRun: state.turns as Turns, moment: 'wound', message: null }
    }

    case 'walkEnded': {
      if (!state.running || state.lastRun === null) return state
      const first = state.tried.length === 0
      const fresh = !state.tried.includes(state.lastRun)
      const tried = fresh ? [...state.tried, state.lastRun] : state.tried
      const message =
        first && state.guess !== null
          ? COPY.wind.first(state.guess)
          : fresh && tried.length === TURN_OPTIONS.length
            ? COPY.wind.allTried
            : COPY.wind.result(state.lastRun)
      const completed = state.completed || (state.answered.length === QUESTION_ORDER.length && experimentDone({ tried }))
      return { ...state, running: false, turns: 0, tried, completed, message }
    }

    case 'goMoment':
      return { ...state, moment: action.moment, message: null }

    case 'answer': {
      const q = QUESTION_ORDER[state.question]
      if (state.answered.includes(q) || q === 'walking') return state
      if (q === 'store') {
        if (!STORE_TILES.includes(action.answer as TileAnswer)) return state
        if (action.answer === 'elastic') return right(state, q)
        return wrong(state, q, action.answer, COPY.explain.storeHint(action.answer as TileAnswer))
      }
      if (action.answer === 'you') return right(state, q)
      return wrong(state, q, action.answer, COPY.explain.sourceHint(action.answer as SourceAnswer))
    }

    case 'toggle': {
      if (state.answered.includes('walking')) return state
      const picked = state.picked.includes(action.tile) ? state.picked.filter((t) => t !== action.tile) : [...state.picked, action.tile]
      return { ...state, picked, wrong: null, message: null }
    }

    case 'check': {
      const q = QUESTION_ORDER[state.question]
      if (q !== 'walking' || state.answered.includes(q)) return state
      if (state.picked.length === 0) return { ...state, message: COPY.explain.pickFirst }
      const bad = state.picked.find((t) => !WALKING_ALLOWED.includes(t))
      if (bad) return wrong(state, q, bad, bad === 'light' ? COPY.explain.noLight : COPY.explain.hintMore(q))
      const missing = WALKING_RIGHT.find((t) => !state.picked.includes(t)) as 'kinetic' | 'sound' | undefined
      if (missing) return wrong(state, q, 'missing', COPY.explain.missing(missing))
      return right(state, q)
    }

    case 'nextQuestion': {
      const q = QUESTION_ORDER[state.question]
      if (!state.answered.includes(q) || state.question >= QUESTION_ORDER.length - 1) return state
      return { ...state, question: state.question + 1, wrong: null, message: null, memory: { ...state.memory, wrongOnQuestion: 0 } }
    }

    case 'reset':
      return initialWindupState()
  }
}
