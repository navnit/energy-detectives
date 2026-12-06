import { HUNT, PLAYGROUND_COPY } from './copy'
import type { SettingCopy } from './copy'
import { PLAYGROUND, nextToSpot, KIND_ORDER } from './model'
import type { Kind, Setting } from './model'

export type Step = 'try' | 'find' | 'say'
/** The three answers to a hunt's closing question: `does` is right, the other two are wrong. */
export type SayId = 'does' | 'moving' | 'size'
export type Checked = 'none' | 'wrong' | 'right'

export interface EvidenceState {
  step: Step
  /** The thing the child last tapped in the first picture. It is showing what it does. */
  active: string | null
  /** Things whose evidence card has been picked correctly, in the order they were done. */
  tried: string[]
  /** The card just picked wrongly for the active thing, so it can be marked. */
  wrongCard: Kind | null
  /** Kinds of evidence found in the second picture. */
  spotted: Kind[]
  /** The thing last tapped in the second picture, and how that went. */
  lastSpot: string | null
  spotResult: 'right' | 'other' | 'resting' | null
  say: { answer: SayId | null; checked: Checked }
  /** Feedback for the guide to say. Null means the step's usual line. */
  message: string | null
  usedClue: boolean
  wrongChecks: number
  completed: boolean
  /** What the guide remembers, so that what it says fits what the child has already done. */
  memory: {
    /** Opened with progress saved from an earlier visit, and nothing done yet on this one. */
    returning: boolean
    /** Wrong cards picked for the thing that is active now. */
    wrongOnActive: number
    wrongSay: number
  }
}

export type EvidenceAction =
  | { type: 'goStep'; step: Step }
  | { type: 'act'; object: string }
  | { type: 'pickCard'; kind: Kind }
  | { type: 'tapSpot'; spot: string }
  | { type: 'chooseSay'; answer: SayId }
  | { type: 'checkSay' }
  | { type: 'clue' }
  | { type: 'reset' }

export function initialEvidenceState(saved: { tried?: string[]; spotted?: Kind[] } = {}): EvidenceState {
  const tried = saved.tried ? [...saved.tried] : []
  const spotted = saved.spotted ? [...saved.spotted] : []
  return {
    step: 'try',
    active: null,
    tried,
    wrongCard: null,
    spotted,
    lastSpot: null,
    spotResult: null,
    say: { answer: null, checked: 'none' },
    message: null,
    usedClue: false,
    wrongChecks: 0,
    completed: false,
    memory: { returning: tried.length + spotted.length > 0, wrongOnActive: 0, wrongSay: 0 },
  }
}

/** The rules of a hunt, for one setting: its things and its wording. */
export function makeEvidenceReducer(setting: Setting, copy: SettingCopy) {
  return function reducer(state: EvidenceState, action: EvidenceAction): EvidenceState {
    switch (action.type) {
      case 'goStep':
        return { ...state, step: action.step, active: null, wrongCard: null, lastSpot: null, spotResult: null, message: null }

      case 'act':
        // Tapping a thing makes it show what it does. One already found says so.
        return {
          ...state,
          active: action.object,
          wrongCard: null,
          message: state.tried.includes(action.object) ? HUNT.try.already : null,
          memory: { ...state.memory, returning: false, wrongOnActive: 0 },
        }

      case 'pickCard': {
        const { active } = state
        if (active === null) return state
        if (state.tried.includes(active)) return state
        if (action.kind === setting.objectKind[active]) {
          const tried = [...state.tried, active]
          const done = tried.length === setting.objectOrder.length
          return { ...state, tried, wrongCard: null, message: done ? HUNT.try.allDone : copy.right[active] }
        }
        // A second wrong card for the same thing gets a fuller hint than the first.
        const times = state.memory.wrongOnActive + 1
        return {
          ...state,
          wrongCard: action.kind,
          wrongChecks: state.wrongChecks + 1,
          message: times >= 2 ? HUNT.try.lookAgainMore : HUNT.try.lookAgain,
          memory: { ...state.memory, wrongOnActive: times },
        }
      }

      case 'tapSpot': {
        const target = nextToSpot(state.spotted)
        if (target === null) return state
        const kind = setting.spotKind[action.spot]
        const tapped = { lastSpot: action.spot, memory: { ...state.memory, returning: false } }
        if (kind === target) {
          const spotted = [...state.spotted, target]
          const next = nextToSpot(spotted)
          const completed = state.completed || (state.say.checked === 'right' && KIND_ORDER.every((k) => spotted.includes(k)))
          return { ...state, ...tapped, spotted, completed, spotResult: 'right', message: next ? HUNT.find.wellSpotted(next) : HUNT.find.allFound }
        }
        // A thing at rest is never said to have no energy: only that nothing is happening there now.
        return {
          ...state,
          ...tapped,
          spotResult: kind === null ? 'resting' : 'other',
          wrongChecks: state.wrongChecks + 1,
          message: kind === null ? HUNT.find.resting : HUNT.find.other,
        }
      }

      case 'chooseSay':
        return { ...state, say: { answer: action.answer, checked: 'none' }, message: null }

      case 'checkSay': {
        const { answer } = state.say
        if (answer === null) return state
        const mistakes = state.memory.wrongSay
        if (answer === 'does') {
          return {
            ...state,
            say: { answer, checked: 'right' },
            // Answering is not enough: the case closes once every kind of clue has been found too.
            completed: state.completed || KIND_ORDER.every((k) => state.spotted.includes(k)),
            message: mistakes > 0 ? copy.say.rightAfterMistake : copy.say.right,
          }
        }
        const first = answer === 'moving' ? copy.say.wrongMoving : copy.say.wrongSize
        return {
          ...state,
          say: { answer, checked: 'wrong' },
          wrongChecks: state.wrongChecks + 1,
          message: mistakes >= 1 ? copy.say.wrongAgain : first,
          memory: { ...state.memory, wrongSay: mistakes + 1 },
        }
      }

      case 'clue':
        return { ...state, usedClue: true, message: copy.say.clue }

      case 'reset':
        return initialEvidenceState()
    }
  }
}

/** The playground hunt's rules. */
export const evidenceReducer = makeEvidenceReducer(PLAYGROUND, PLAYGROUND_COPY)
