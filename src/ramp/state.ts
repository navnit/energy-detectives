import { COPY, alreadyTried } from './copy'
import { clueFor, clueTopic, storyFeedback, whyFeedback } from './explain'
import { START_ORDER } from './model'
import type { StartId } from './model'

export type Step = 'predict' | 'test' | 'lens' | 'explain'
export type Moment = 'top' | 'down' | 'track' | 'particles' | 'stopped'
/** The stops of the lens, in the order the roll happens. The particles get a stop of their own. */
export const MOMENT_ORDER: Moment[] = ['top', 'down', 'track', 'particles', 'stopped']
export type TileId = 'gravitational' | 'chemical' | 'elastic' | 'thermal' | 'sound' | 'light'
export type WhyId = 'more-stored' | 'heavier' | 'smoother'
export type Checked = 'none' | 'wrong' | 'right'
export type Slot = 'top' | 'end'

/** The last space holds this many tiles at most, so it never pushes the pictures off the screen. */
export const END_MAX = 3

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
  /** `end` can hold more than one tile: the ball's energy went into warming and into sound. */
  story: { top: TileId | null; end: TileId[]; checked: Checked }
  why: { answer: WhyId | null; checked: Checked }
  /** Feedback or a clue for the guide to say. Null means the step's usual line. */
  message: string | null
  usedClue: boolean
  wrongChecks: number
  completed: boolean
  /** Teacher hold: the ball cannot be let go. */
  hold: boolean
  /** What the guide remembers, so that what it says fits what the child has already done. */
  memory: Memory
}

export interface Memory {
  /** Opened with tries saved from an earlier visit, and no roll made yet on this one. */
  returning: boolean
  /** The roll in progress, or just finished, is of a start that had been tried before. */
  repeat: boolean
  /** The roll in progress, or just finished, is a replay ("Watch again"), not a new roll. */
  rewatch: boolean
  /** The step the child was on before this one. */
  cameFrom: Step | null
  /** Wrong Checks so far, counted where they happened. */
  wrong: { top: number; end: number; why: number }
  /** Clues asked for so far, counted by what they were about. */
  clues: { top: number; end: number; why: number }
}

function freshMemory(returning: boolean): Memory {
  return {
    returning,
    repeat: false,
    rewatch: false,
    cameFrom: null,
    wrong: { top: 0, end: 0, why: 0 },
    clues: { top: 0, end: 0, why: 0 },
  }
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
  | { type: 'takeOut'; tile: TileId }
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
    story: { top: null, end: [], checked: 'none' },
    why: { answer: null, checked: 'none' },
    message: null,
    usedClue: false,
    wrongChecks: 0,
    completed: false,
    hold: opts.hold ?? false,
    memory: freshMemory(tested.length > 0),
  }
}

/** The experiment itself: all three starts tested. Answering Explain alone does not close the case. */
export const experimentDone = (state: { tested: readonly StartId[] }) => START_ORDER.every((s) => state.tested.includes(s))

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
        memory: { ...state.memory, cameFrom: action.step === state.step ? state.memory.cameFrom : state.step },
      }

    case 'choose':
      // Notice when the child picks a start they have already tried.
      return {
        ...state,
        chosen: action.start,
        message: state.step === 'predict' && state.tested.includes(action.start) ? alreadyTried(action.start) : null,
      }

    case 'release':
      if (state.chosen === null || state.running || state.hold) return state
      return {
        ...state,
        step: 'test',
        running: true,
        lastRun: state.chosen,
        message: null,
        memory: {
          ...state.memory,
          returning: false,
          rewatch: false,
          repeat: state.tested.includes(state.chosen),
          cameFrom: state.step,
        },
      }

    case 'runEnded': {
      if (!state.running || state.lastRun === null) return state
      const tested = state.tested.includes(state.lastRun) ? state.tested : [...state.tested, state.lastRun]
      const completed = state.completed || (state.why.checked === 'right' && experimentDone({ tested }))
      return { ...state, running: false, tested, completed }
    }

    case 'watchAgain':
      if (state.running || state.lastRun === null) return state
      return { ...state, step: 'test', running: true, memory: { ...state.memory, rewatch: true, repeat: false } }

    case 'tryAnother':
      return {
        ...state,
        step: 'predict',
        chosen: null,
        running: false,
        lastRun: lastFinished(state),
        message: null,
        memory: { ...state.memory, returning: false, cameFrom: 'test' },
      }

    case 'setMoment':
      if (state.tested.length === 0 && action.moment !== 'top') return state
      return { ...state, moment: action.moment }

    case 'placeTile': {
      const { tile } = action
      const { top, end, checked } = state.story
      if (action.slot === 'top') {
        // A tile moves: it leaves the last space if it was there.
        const story = {
          top: tile,
          end: end.filter((t) => t !== tile),
          checked: 'none' as Checked,
        }
        return { ...state, story, message: null }
      }
      if (end.includes(tile)) return state
      // After a wrong Check, the new tile takes the place of the one marked wrong.
      const marked = checked === 'wrong' ? storyFeedback(top, end) : null
      const swap = marked?.slot === 'end' ? marked.tile : null
      if (swap === null && end.length >= END_MAX) return state
      const next = swap === null ? [...end, tile] : end.map((t) => (t === swap ? tile : t))
      const story = {
        top: top === tile ? null : top,
        end: next,
        checked: 'none' as Checked,
      }
      return { ...state, story, message: null }
    }

    case 'clearSlot': {
      const story = { ...state.story, checked: 'none' as Checked }
      if (action.slot === 'top') story.top = null
      else story.end = []
      return { ...state, story, message: null }
    }

    case 'takeOut': {
      const { top, end } = state.story
      const story = {
        top: top === action.tile ? null : top,
        end: end.filter((t) => t !== action.tile),
        checked: 'none' as Checked,
      }
      return { ...state, story, message: null }
    }

    case 'checkStory': {
      const { top, end } = state.story
      const feedback = storyFeedback(top, end)
      if (top === null || end.length === 0) return { ...state, message: feedback.text }
      const { wrong } = state.memory
      if (feedback.right) {
        // Right first time and worked out after a mistake are praised differently.
        const worked = wrong.top + wrong.end > 0
        return {
          ...state,
          story: { ...state.story, checked: 'right' },
          message: worked ? COPY.story.rightAfterMistake : feedback.text,
        }
      }
      // A second wrong tile in the same space gets a stronger hint than the first.
      const slot = feedback.slot ?? 'top'
      const times = wrong[slot] + 1
      const again = slot === 'top' ? COPY.story.topAgain : COPY.story.endAgain
      return {
        ...state,
        story: { ...state.story, checked: 'wrong' },
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? again : feedback.text,
        memory: { ...state.memory, wrong: { ...wrong, [slot]: times } },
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
      const wrongWhy = state.memory.wrong.why
      if (feedback.right) {
        return {
          ...state,
          why: { ...state.why, checked: 'right' },
          // Answering is not enough: the case closes once all three starts have been tested too.
          completed: state.completed || experimentDone(state),
          message: wrongWhy > 0 ? COPY.why.rightAfterMistake : feedback.text,
        }
      }
      return {
        ...state,
        why: { ...state.why, checked: 'wrong' },
        wrongChecks: state.wrongChecks + 1,
        // The second wrong answer has ruled out both the ball and the track.
        message: wrongWhy >= 1 ? COPY.why.wrongAgain : feedback.text,
        memory: { ...state.memory, wrong: { ...state.memory.wrong, why: wrongWhy + 1 } },
      }
    }

    case 'clue': {
      // A second clue about the same thing says more than the first.
      const topic = clueTopic(state)
      const asked = state.memory.clues[topic] + 1
      return {
        ...state,
        usedClue: true,
        message: clueFor(state, asked),
        memory: { ...state.memory, clues: { ...state.memory.clues, [topic]: asked } },
      }
    }

    case 'setHold':
      return { ...state, hold: action.hold }

    case 'reset':
      return initialRampState({ hold: state.hold })
  }
}
