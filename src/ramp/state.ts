import { clueFor, storyFeedback, whyFeedback } from './explain'
import type { StartId } from './model'

export type Step = 'predict' | 'test' | 'lens' | 'explain'
export type Moment = 'top' | 'down' | 'track' | 'particles' | 'stopped'
/** The stops of the lens, in the order the roll happens. The particles get a stop of their own. */
export const MOMENT_ORDER: Moment[] = ['top', 'down', 'track', 'particles', 'stopped']
export type TileId = 'gravitational' | 'chemical' | 'elastic' | 'thermal' | 'sound' | 'light'
export type WhyId = 'more-stored' | 'heavier' | 'smoother'
export type Checked = 'none' | 'wrong' | 'right'
export type Slot = 'top' | 'end'

export interface RampState {
  step: Step
  /** The start picked on Predict. */
  chosen: StartId | null
  /** True while the ball is rolling. */
  running: boolean
  /** The start of the roll in progress, or of the last finished roll. */
  lastRun: StartId | null
  /** Starts whose roll has finished, in the order they were first tried. */
  tested: StartId[]
  moment: Moment
  explainPart: 'story' | 'why'
  story: { top: TileId | null; end: TileId | null; checked: Checked }
  why: { answer: WhyId | null; checked: Checked }
  /** Feedback or a clue for the guide to say. Null means the step's usual line. */
  message: string | null
  usedClue: boolean
  wrongChecks: number
  completed: boolean
  /** Teacher hold: the ball cannot be let go. */
  hold: boolean
}

export type RampAction =
  | { type: 'goStep'; step: Step }
  | { type: 'choose'; start: StartId }
  | { type: 'release' }
  | { type: 'runEnded' }
  | { type: 'watchAgain' }
  | { type: 'tryAnother' }
  | { type: 'setMoment'; moment: Moment }
  | { type: 'placeTile'; slot: Slot; tile: TileId }
  | { type: 'clearSlot'; slot: Slot }
  | { type: 'checkStory' }
  | { type: 'nextPart' }
  | { type: 'chooseWhy'; answer: WhyId }
  | { type: 'checkWhy' }
  | { type: 'clue' }
  | { type: 'setHold'; hold: boolean }
  | { type: 'reset' }

/** The run to fall back on when a roll is cancelled: the most recently tried start. */
function lastFinished(state: RampState): StartId | null {
  return state.running ? (state.tested.at(-1) ?? null) : state.lastRun
}

export function initialRampState(opts: { tested?: StartId[]; hold?: boolean } = {}): RampState {
  const tested = opts.tested ? [...opts.tested] : []
  return {
    step: 'predict',
    chosen: null,
    running: false,
    lastRun: tested.at(-1) ?? null,
    tested,
    moment: 'top',
    explainPart: 'story',
    story: { top: null, end: null, checked: 'none' },
    why: { answer: null, checked: 'none' },
    message: null,
    usedClue: false,
    wrongChecks: 0,
    completed: false,
    hold: opts.hold ?? false,
  }
}

export function rampReducer(state: RampState, action: RampAction): RampState {
  switch (action.type) {
    case 'goStep':
      // Leaving mid-roll cancels the roll: `running` goes false, so a late runEnded records nothing.
      return {
        ...state,
        step: action.step,
        running: false,
        lastRun: lastFinished(state),
        message: null,
        moment: action.step === 'lens' ? 'top' : state.moment,
      }

    case 'choose':
      return { ...state, chosen: action.start }

    case 'release':
      if (state.chosen === null || state.running || state.hold) return state
      return { ...state, step: 'test', running: true, lastRun: state.chosen, message: null }

    case 'runEnded': {
      if (!state.running || state.lastRun === null) return state
      const tested = state.tested.includes(state.lastRun) ? state.tested : [...state.tested, state.lastRun]
      return { ...state, running: false, tested }
    }

    case 'watchAgain':
      if (state.running || state.lastRun === null) return state
      return { ...state, step: 'test', running: true }

    case 'tryAnother':
      return { ...state, step: 'predict', chosen: null, running: false, lastRun: lastFinished(state), message: null }

    case 'setMoment':
      if (state.tested.length === 0 && action.moment !== 'top') return state
      return { ...state, moment: action.moment }

    case 'placeTile': {
      const other: Slot = action.slot === 'top' ? 'end' : 'top'
      const story = { ...state.story, [action.slot]: action.tile, checked: 'none' as Checked }
      if (story[other] === action.tile) story[other] = null
      return { ...state, story, message: null }
    }

    case 'clearSlot':
      return { ...state, story: { ...state.story, [action.slot]: null, checked: 'none' }, message: null }

    case 'checkStory': {
      const { top, end } = state.story
      const feedback = storyFeedback(top, end)
      if (top === null || end === null) return { ...state, message: feedback.text }
      if (feedback.right) return { ...state, story: { ...state.story, checked: 'right' }, message: feedback.text }
      return {
        ...state,
        story: { ...state.story, checked: 'wrong' },
        wrongChecks: state.wrongChecks + 1,
        message: feedback.text,
      }
    }

    case 'nextPart':
      if (state.story.checked !== 'right') return state
      return { ...state, explainPart: 'why', message: null }

    case 'chooseWhy':
      return { ...state, why: { answer: action.answer, checked: 'none' }, message: null }

    case 'checkWhy': {
      if (state.why.answer === null) return state
      const feedback = whyFeedback(state.why.answer)
      if (feedback.right) {
        return { ...state, why: { ...state.why, checked: 'right' }, completed: true, message: feedback.text }
      }
      return {
        ...state,
        why: { ...state.why, checked: 'wrong' },
        wrongChecks: state.wrongChecks + 1,
        message: feedback.text,
      }
    }

    case 'clue':
      return { ...state, usedClue: true, message: clueFor(state) }

    case 'setHold':
      return { ...state, hold: action.hold }

    case 'reset':
      return initialRampState({ hold: state.hold })
  }
}
