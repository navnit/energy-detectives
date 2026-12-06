import { COPY } from './copy'
import { CLUE_ORDER, QUESTIONS, RIGHT, STEP_ORDER } from './model'
import type { AnswerId, Clue, Guess, QuestionId, Step } from './model'

export type { Step } from './model'

export interface CarSaved {
  found?: Clue[]
  rolled?: boolean
  /** Step 2's two questions answered. */
  counted?: boolean
  /** Step 3's question answered. */
  floors?: boolean
  completed?: boolean
}

export interface CarState {
  step: Step
  /** True while a car is rolling. */
  running: boolean
  /** Step 1: the car has been pushed and has stopped, and the clues found since. */
  rolled: boolean
  found: Clue[]
  /** Step 2: the car has been pushed with the tokens showing. */
  tokenRolled: boolean
  /** Step 3: the guess, and whether both cars have been pushed. */
  guess: Guess | null
  compared: boolean
  answered: QuestionId[]
  /** Step 4: which of its questions is on screen. */
  explainAt: number
  wrong: { question: QuestionId; answer: AnswerId } | null
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnQuestion: number }
}

export type CarAction =
  | { type: 'goStep'; step: Step }
  | { type: 'push' }
  | { type: 'rollEnded' }
  | { type: 'check'; clue: Clue }
  | { type: 'guess'; guess: Guess }
  | { type: 'answer'; question: QuestionId; answer: AnswerId }
  | { type: 'nextQuestion' }
  | { type: 'reset' }

export function initialCarState(saved: CarSaved = {}): CarState {
  const found = CLUE_ORDER.filter((c) => saved.found?.includes(c))
  const completed = saved.completed === true
  const answered: QuestionId[] = [...(saved.counted ? QUESTIONS.tokens : []), ...(saved.floors ? QUESTIONS.floors : []), ...(completed ? QUESTIONS.explain : [])]
  const done: Record<Step, boolean> = { roll: found.length === CLUE_ORDER.length, tokens: saved.counted === true, floors: saved.floors === true, explain: completed }
  return {
    step: STEP_ORDER.find((s) => !done[s]) ?? 'explain',
    running: false,
    rolled: saved.rolled === true,
    found,
    tokenRolled: saved.counted === true,
    guess: null,
    compared: saved.floors === true,
    answered,
    explainAt: completed ? QUESTIONS.explain.length - 1 : 0,
    wrong: null,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: found.length > 0 || saved.rolled === true || answered.length > 0 || completed, wrongOnQuestion: 0 },
  }
}

/** A question can be answered once what it asks about has been seen, and in order within its step. */
function canAnswer(state: CarState, q: QuestionId): boolean {
  if (state.answered.includes(q)) return false
  if (q === 'moving') return state.tokenRolled
  if (q === 'total') return state.tokenRolled && state.answered.includes('moving')
  if (q === 'stopped') return state.compared
  if (q === 'why') return state.compared && state.answered.includes('stopped')
  return state.step === 'explain' && QUESTIONS.explain[state.explainAt] === q
}

const isClosed = (answered: readonly QuestionId[]) => answered.includes('total') && QUESTIONS.explain.every((q) => answered.includes(q))

export function carReducer(state: CarState, action: CarAction): CarState {
  switch (action.type) {
    case 'goStep':
      if (state.running) return state
      return { ...state, step: action.step, wrong: null, message: null, memory: { ...state.memory, returning: false } }

    case 'push':
      if (state.running || state.step === 'explain' || (state.step === 'floors' && state.guess === null && !state.compared)) return state
      return { ...state, running: true, wrong: null, message: null, memory: { ...state.memory, returning: false } }

    case 'rollEnded':
      if (!state.running) return state
      if (state.step === 'roll') return { ...state, running: false, rolled: true }
      if (state.step === 'tokens') return { ...state, running: false, tokenRolled: true }
      return { ...state, running: false, compared: true }

    case 'check':
      if (state.running || !state.rolled) return state
      return {
        ...state,
        found: state.found.includes(action.clue) ? state.found : CLUE_ORDER.filter((c) => c === action.clue || state.found.includes(c)),
        message: COPY.roll.clue(action.clue),
        memory: { ...state.memory, returning: false },
      }

    case 'guess':
      if (state.running || state.compared) return state
      return { ...state, guess: action.guess, message: null, memory: { ...state.memory, returning: false } }

    case 'answer': {
      const q = action.question
      if (state.running || !canAnswer(state, q)) return state
      const memory = { ...state.memory, returning: false }
      if (action.answer === RIGHT[q]) {
        const answered = [...state.answered, q]
        return { ...state, answered, wrong: null, completed: state.completed || isClosed(answered), message: COPY.explain.right(q), memory: { ...memory, wrongOnQuestion: 0 } }
      }
      const times = state.wrong?.question === q ? state.memory.wrongOnQuestion + 1 : 1
      return {
        ...state,
        wrong: { question: q, answer: action.answer },
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.explain.hintMore(q) : COPY.explain.hint(q, action.answer),
        memory: { ...memory, wrongOnQuestion: times },
      }
    }

    case 'nextQuestion': {
      const q = QUESTIONS.explain[state.explainAt]
      if (state.step !== 'explain' || !state.answered.includes(q) || state.explainAt >= QUESTIONS.explain.length - 1) return state
      return { ...state, explainAt: state.explainAt + 1, wrong: null, message: null, memory: { ...state.memory, wrongOnQuestion: 0 } }
    }

    case 'reset':
      return initialCarState()
  }
}
