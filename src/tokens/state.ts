import { COPY } from './copy'
import { CASE_ORDER, GUESS_ORDER, QUESTIONS, RIGHT, STEP_ORDER } from './model'
import type { AnswerId, CaseId, Guess, QuestionId, Step } from './model'

export type { Step } from './model'

export interface TokensSaved {
  watched?: CaseId[]
  /** Step 2's questions answered. */
  fan?: boolean
  /** Step 3's questions answered. */
  fans?: boolean
  completed?: boolean
}

export interface TokensState {
  step: Step
  /** True while a case or a fan is playing. */
  running: boolean
  /** Step 1: the case on screen, the guess for each case, and the cases watched. */
  caseAt: number
  guesses: Partial<Record<CaseId, Guess[]>>
  watched: CaseId[]
  /** Steps 2 and 3: the fan, and the two fans, have been switched on and have stopped. */
  fanRan: boolean
  fansRan: boolean
  answered: QuestionId[]
  explainAt: number
  wrong: { question: QuestionId; answer: AnswerId } | null
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnQuestion: number }
}

export type TokensAction =
  | { type: 'goStep'; step: Step }
  | { type: 'guess'; out: Guess }
  | { type: 'play' }
  | { type: 'playEnded' }
  | { type: 'next' }
  | { type: 'answer'; question: QuestionId; answer: AnswerId }
  | { type: 'nextQuestion' }
  | { type: 'reset' }

export function initialTokensState(saved: TokensSaved = {}): TokensState {
  const watched = CASE_ORDER.filter((c) => saved.watched?.includes(c))
  const completed = saved.completed === true
  const answered: QuestionId[] = [...(saved.fan ? QUESTIONS.fan : []), ...(saved.fans ? QUESTIONS.fans : []), ...(completed ? QUESTIONS.explain : [])]
  const done: Record<Step, boolean> = { slow: watched.length === CASE_ORDER.length, fan: saved.fan === true, fans: saved.fans === true, explain: completed }
  const firstUnwatched = CASE_ORDER.findIndex((c) => !watched.includes(c))
  return {
    step: STEP_ORDER.find((s) => !done[s]) ?? 'explain',
    running: false,
    caseAt: firstUnwatched === -1 ? 0 : firstUnwatched,
    guesses: {},
    watched,
    fanRan: saved.fan === true,
    fansRan: saved.fans === true,
    answered,
    explainAt: completed ? QUESTIONS.explain.length - 1 : 0,
    wrong: null,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: watched.length > 0 || answered.length > 0 || completed, wrongOnQuestion: 0 },
  }
}

/** A question can be answered once what it asks about has been seen, and in order within its step. */
function canAnswer(state: TokensState, q: QuestionId): boolean {
  if (state.answered.includes(q)) return false
  for (const step of ['fan', 'fans', 'explain'] as const) {
    const list: readonly QuestionId[] = QUESTIONS[step]
    const i = list.indexOf(q)
    if (i === -1) continue
    if (step === 'fan' && !state.fanRan) return false
    if (step === 'fans' && !state.fansRan) return false
    if (step === 'explain') return state.step === 'explain' && state.explainAt === i
    return list.slice(0, i).every((p) => state.answered.includes(p))
  }
  return false
}

const isClosed = (watched: readonly CaseId[], answered: readonly QuestionId[]) =>
  CASE_ORDER.every((c) => watched.includes(c)) && [...QUESTIONS.fan, ...QUESTIONS.fans, ...QUESTIONS.explain].every((q) => answered.includes(q))

export function tokensReducer(state: TokensState, action: TokensAction): TokensState {
  if (state.running && action.type !== 'playEnded' && action.type !== 'reset') return state
  const caseId = CASE_ORDER[state.caseAt]
  switch (action.type) {
    case 'goStep':
      return { ...state, step: action.step, wrong: null, message: null, memory: { ...state.memory, returning: false } }

    case 'guess':
      if (state.step !== 'slow' || state.watched.includes(caseId)) return state
    {
      // Pick every box you think; tapping one again takes it back out.
      const was = state.guesses[caseId] ?? []
      const now = was.includes(action.out) ? was.filter((g) => g !== action.out) : GUESS_ORDER.filter((g) => g === action.out || was.includes(g))
      return { ...state, guesses: { ...state.guesses, [caseId]: now }, message: null, memory: { ...state.memory, returning: false } }
    }

    case 'play':
      if (state.step === 'explain' || (state.step === 'slow' && !state.guesses[caseId]?.length && !state.watched.includes(caseId))) return state
      return { ...state, running: true, wrong: null, message: null, memory: { ...state.memory, returning: false } }

    case 'playEnded': {
      if (!state.running) return state
      if (state.step === 'fan') return { ...state, running: false, fanRan: true }
      if (state.step === 'fans') return { ...state, running: false, fansRan: true }
      const watched = state.watched.includes(caseId) ? state.watched : CASE_ORDER.filter((c) => c === caseId || state.watched.includes(c))
      const completed = state.completed || isClosed(watched, state.answered)
      return { ...state, running: false, watched, completed, message: COPY.slow.result(caseId) }
    }

    case 'next':
      if (state.step !== 'slow' || !state.watched.includes(caseId)) return state
      if (state.caseAt === CASE_ORDER.length - 1) return { ...state, step: 'fan', message: null, wrong: null }
      return { ...state, caseAt: state.caseAt + 1, message: null }

    case 'answer': {
      const q = action.question
      if (!canAnswer(state, q)) return state
      const memory = { ...state.memory, returning: false }
      if (action.answer === RIGHT[q]) {
        const answered = [...state.answered, q]
        const completed = state.completed || isClosed(state.watched, answered)
        return { ...state, answered, wrong: null, completed, message: COPY.explain.right(q), memory: { ...memory, wrongOnQuestion: 0 } }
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
      return initialTokensState()
  }
}
