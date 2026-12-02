import { COPY, THING_LINE } from './copy'
import { APPLIANCE, APPLIANCE_ORDER, FORM_ORDER, OUT_MAX, ROUND_FORM, ROUND_ORDER } from './model'
import type { ApplianceId, Form, RoundId, ThingId } from './model'

export type Step = 'scan' | 'name' | 'all'
/** The two spaces in step 3. */
export type Slot = 'in' | 'out'
export type Checked = 'none' | 'wrong' | 'right'

export interface ScanState {
  step: Step
  /** Step 1: the thing last scanned, and every thing scanned so far. */
  active: ThingId | null
  scanned: ThingId[]
  /** Step 2: the picture on screen, by its place in ROUND_ORDER, and the pictures named so far. */
  round: number
  named: RoundId[]
  /** The tile just picked wrongly for the picture on screen, so it can be marked. */
  wrongPick: Form | null
  /** Step 3: the thing on screen, the things solved, and the tiles in its two spaces. */
  appliance: ApplianceId
  solved: ApplianceId[]
  placed: { in: Form | null; out: Form[] }
  /** The space the child tapped, so the next tile goes there. */
  armed: Slot | null
  checked: Checked
  /** After a wrong Check: the space to change, and the tile in it that is wrong (null when one is missing). */
  marked: { slot: Slot; form: Form | null } | null
  /** Feedback for the guide to say. Null means the step's usual line. */
  message: string | null
  usedClue: boolean
  wrongChecks: number
  completed: boolean
  memory: {
    /** Opened with progress from an earlier visit, and nothing done yet on this one. */
    returning: boolean
    wrongOnRound: number
  }
}

export type ScanAction =
  | { type: 'goStep'; step: Step }
  | { type: 'scan'; thing: ThingId }
  | { type: 'pick'; form: Form }
  | { type: 'nextRound' }
  | { type: 'arm'; slot: Slot }
  | { type: 'place'; form: Form }
  | { type: 'takeOut'; slot: Slot; form: Form }
  | { type: 'check' }
  | { type: 'nextThing' }
  | { type: 'clue' }
  | { type: 'reset' }

export interface ScanSaved {
  scanned?: ThingId[]
  named?: RoundId[]
  solved?: ApplianceId[]
}

const EMPTY = { in: null, out: [] }

/** A solved thing keeps its answer in its spaces, so a returning child sees what was right. */
const answer = (appliance: ApplianceId) => ({ in: APPLIANCE[appliance].in, out: [...APPLIANCE[appliance].out] })

/**
 * The case is closed when every picture is named and both working things are solved: every
 * form from several examples, and several forms in two familiar things.
 */
export function caseClosed(named: readonly RoundId[], solved: readonly ApplianceId[]): boolean {
  return named.length === ROUND_ORDER.length && solved.length === APPLIANCE_ORDER.length
}

export function initialScanState(saved: ScanSaved = {}): ScanState {
  const scanned = [...(saved.scanned ?? [])]
  const named = [...(saved.named ?? [])]
  const solved = [...(saved.solved ?? [])]
  const firstUnnamed = ROUND_ORDER.findIndex((r) => !named.includes(r))
  const appliance = APPLIANCE_ORDER.find((a) => !solved.includes(a)) ?? APPLIANCE_ORDER[APPLIANCE_ORDER.length - 1]
  const solvedHere = solved.includes(appliance)
  return {
    step: 'scan',
    active: null,
    scanned,
    round: firstUnnamed === -1 ? ROUND_ORDER.length - 1 : firstUnnamed,
    named,
    wrongPick: null,
    appliance,
    solved,
    placed: solvedHere ? answer(appliance) : EMPTY,
    armed: null,
    checked: solvedHere ? 'right' : 'none',
    marked: null,
    message: null,
    usedClue: false,
    wrongChecks: 0,
    completed: false,
    memory: { returning: scanned.length + named.length + solved.length > 0, wrongOnRound: 0 },
  }
}

export interface Feedback {
  right: boolean
  text: string
  /** The space to change, and the wrong tile in it if there is one. */
  slot: Slot | null
  form: Form | null
}

/** Checks the two spaces for one working thing. The first problem found is the one reported. */
export function applianceFeedback(appliance: ApplianceId, inForm: Form | null, out: readonly Form[]): Feedback {
  const want = APPLIANCE[appliance]
  if (inForm === null || out.length === 0) return { right: false, text: COPY.all.fillBoth, slot: null, form: null }
  if (inForm !== want.in) {
    return { right: false, text: inForm === 'chemical' ? COPY.all.inChemical : COPY.all.inWrong, slot: 'in', form: inForm }
  }
  const wrong = out.find((f) => !want.out.includes(f))
  if (wrong) return { right: false, text: COPY.all.outWrong(appliance, wrong), slot: 'out', form: wrong }
  const missing = FORM_ORDER.find((f) => want.out.includes(f) && !out.includes(f))
  if (missing) return { right: false, text: COPY.all.missing(missing), slot: 'out', form: null }
  return { right: true, text: COPY.all.right(appliance), slot: null, form: null }
}

/** Where a tapped tile goes: the space aimed at, else the space marked wrong, else the first empty one. */
function targetSlot(state: ScanState): Slot {
  return state.armed ?? state.marked?.slot ?? (state.placed.in === null ? 'in' : 'out')
}

function place(state: ScanState, form: Form): ScanState['placed'] {
  const { placed, marked } = state
  const slot = targetSlot(state)
  if (slot === 'in') return { in: form, out: placed.out.filter((f) => f !== form) }
  const fromIn = placed.in === form ? null : placed.in
  if (placed.out.includes(form)) return { in: fromIn, out: placed.out }
  // After a wrong Check, a new tile takes the place of the one marked wrong.
  if (marked?.slot === 'out' && marked.form !== null && placed.out.includes(marked.form)) {
    return { in: fromIn, out: placed.out.map((f) => (f === marked.form ? form : f)) }
  }
  if (placed.out.length >= OUT_MAX) return placed
  return { in: fromIn, out: [...placed.out, form] }
}

export function scanReducer(state: ScanState, action: ScanAction): ScanState {
  const acted = { ...state.memory, returning: false }
  switch (action.type) {
    case 'goStep':
      return { ...state, step: action.step, active: null, wrongPick: null, armed: null, message: null }

    case 'scan':
      return {
        ...state,
        active: action.thing,
        scanned: state.scanned.includes(action.thing) ? state.scanned : [...state.scanned, action.thing],
        message: THING_LINE[action.thing],
        memory: acted,
      }

    case 'pick': {
      const round = ROUND_ORDER[state.round]
      if (state.named.includes(round)) return state
      if (action.form === ROUND_FORM[round]) {
        const named = [...state.named, round]
        return {
          ...state,
          named,
          wrongPick: null,
          completed: state.completed || caseClosed(named, state.solved),
          message: COPY.name.right(round),
          memory: acted,
        }
      }
      // A second wrong tile on the same picture gets a fuller hint.
      const times = state.memory.wrongOnRound + 1
      return {
        ...state,
        wrongPick: action.form,
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.name.hintMore(round) : COPY.name.hint(round),
        memory: { ...acted, wrongOnRound: times },
      }
    }

    case 'nextRound': {
      const named = state.named.includes(ROUND_ORDER[state.round])
      if (!named || state.round >= ROUND_ORDER.length - 1) return state
      return { ...state, round: state.round + 1, wrongPick: null, message: null, memory: { ...acted, wrongOnRound: 0 } }
    }

    case 'arm':
      return { ...state, armed: state.armed === action.slot ? null : action.slot }

    case 'place':
      if (state.solved.includes(state.appliance)) return state
      return { ...state, placed: place(state, action.form), armed: null, checked: 'none', marked: null, message: null, memory: acted }

    case 'takeOut': {
      if (state.solved.includes(state.appliance)) return state
      const { placed } = state
      const next = action.slot === 'in' ? { ...placed, in: null } : { ...placed, out: placed.out.filter((f) => f !== action.form) }
      return { ...state, placed: next, checked: 'none', marked: null, message: null }
    }

    case 'check': {
      if (state.solved.includes(state.appliance)) return state
      const result = applianceFeedback(state.appliance, state.placed.in, state.placed.out)
      if (result.right) {
        const solved = [...state.solved, state.appliance]
        return {
          ...state,
          solved,
          checked: 'right',
          marked: null,
          completed: state.completed || caseClosed(state.named, solved),
          message: result.text,
          memory: acted,
        }
      }
      return {
        ...state,
        checked: 'wrong',
        marked: result.slot === null ? null : { slot: result.slot, form: result.form },
        wrongChecks: state.wrongChecks + 1,
        message: result.text,
        memory: acted,
      }
    }

    case 'nextThing': {
      const next = APPLIANCE_ORDER.find((a) => !state.solved.includes(a))
      if (!state.solved.includes(state.appliance) || next === undefined) return state
      return { ...state, appliance: next, placed: EMPTY, armed: null, checked: 'none', marked: null, message: null }
    }

    case 'clue':
      return { ...state, usedClue: true, message: COPY.all.clue(state.appliance) }

    case 'reset':
      return initialScanState()
  }
}
