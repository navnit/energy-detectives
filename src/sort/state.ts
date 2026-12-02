import { COPY } from './copy'
import { CARD_ORDER, CARD_PILE, STORED_ORDER } from './model'
import type { CardId, Pile, Prediction, StoredId } from './model'

export type Step = 'release' | 'sort'

export interface SortState {
  step: Step
  /** Step 1: the thing being looked at, the child's guess for it, and the things let go so far. */
  active: StoredId | null
  guess: Prediction | null
  released: StoredId[]
  /** How many times each thing has been let go on this visit, so only that thing plays again. */
  plays: Record<StoredId, number>
  /** Step 2: the card on screen, by its place in CARD_ORDER, and the cards sorted so far. */
  card: number
  sorted: CardId[]
  /** The pile just picked wrongly for the card on screen, so it can be marked. */
  wrongPile: Pile | null
  /** Feedback for the guide to say. Null means the step's usual line. */
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean }
}

export type SortAction =
  | { type: 'goStep'; step: Step }
  | { type: 'choose'; thing: StoredId }
  | { type: 'predict'; guess: Prediction }
  | { type: 'letGo' }
  | { type: 'place'; pile: Pile }
  | { type: 'nextCard' }
  | { type: 'reset' }

export interface SortSaved {
  released?: StoredId[]
  sorted?: CardId[]
}

/**
 * The case is closed when all four still things have been let go (where "potential" is taught)
 * and every card is sorted.
 */
export function caseClosed(released: readonly StoredId[], sorted: readonly CardId[]): boolean {
  return released.length === STORED_ORDER.length && sorted.length === CARD_ORDER.length
}

export function initialSortState(saved: SortSaved = {}): SortState {
  const released = STORED_ORDER.filter((t) => saved.released?.includes(t))
  const sorted = CARD_ORDER.filter((c) => saved.sorted?.includes(c))
  const firstUnsorted = CARD_ORDER.findIndex((c) => !sorted.includes(c))
  return {
    step: 'release',
    active: null,
    guess: null,
    released,
    plays: { ball: 0, band: 0, battery: 0, banana: 0 },
    card: firstUnsorted === -1 ? CARD_ORDER.length - 1 : firstUnsorted,
    sorted,
    wrongPile: null,
    message: null,
    wrongChecks: 0,
    completed: false,
    memory: { returning: released.length + sorted.length > 0 },
  }
}

export function sortReducer(state: SortState, action: SortAction): SortState {
  const acted = { returning: false }
  switch (action.type) {
    case 'goStep':
      return { ...state, step: action.step, active: null, guess: null, wrongPile: null, message: null }

    case 'choose': {
      const done = state.released.includes(action.thing)
      return { ...state, active: action.thing, guess: null, message: done ? COPY.release.already : null, memory: acted }
    }

    case 'predict':
      if (state.active === null || state.released.includes(state.active)) return state
      return { ...state, guess: action.guess, message: null }

    case 'letGo': {
      const { active, guess } = state
      if (active === null) return state
      // A thing already let go plays again; a new one needs a prediction first.
      const plays = { ...state.plays, [active]: state.plays[active] + 1 }
      if (state.released.includes(active)) return { ...state, plays }
      if (guess === null) return state
      const released = [...state.released, active]
      const all = released.length === STORED_ORDER.length
      return {
        ...state,
        released,
        plays,
        completed: state.completed || caseClosed(released, state.sorted),
        message: all ? COPY.release.allDone : COPY.release.released(active, guess),
      }
    }

    case 'place': {
      const card = CARD_ORDER[state.card]
      if (state.sorted.includes(card)) return state
      if (CARD_PILE[card] === action.pile) {
        const sorted = [...state.sorted, card]
        const all = sorted.length === CARD_ORDER.length
        return {
          ...state,
          sorted,
          wrongPile: null,
          completed: state.completed || caseClosed(state.released, sorted),
          message: all ? (caseClosed(state.released, sorted) ? COPY.sort.doneLine : COPY.sort.letGoFirst) : COPY.sort.right(card),
          memory: acted,
        }
      }
      return { ...state, wrongPile: action.pile, wrongChecks: state.wrongChecks + 1, message: COPY.sort.wrong(card), memory: acted }
    }

    case 'nextCard': {
      if (!state.sorted.includes(CARD_ORDER[state.card])) return state
      const next = CARD_ORDER.findIndex((c) => !state.sorted.includes(c))
      if (next === -1) return state
      return { ...state, card: next, wrongPile: null, message: null }
    }

    case 'reset':
      return initialSortState()
  }
}
