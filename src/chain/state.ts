import { COPY } from './copy'
import { ROUND, ROUNDS, ROUND_ORDER, STEP_ORDER, firstWrong, startSlots } from './model'
import type { RoundId, Step } from './model'
import type { EnergyForm } from '../ui/shared-copy'

export interface ChainState {
  step: Step
  round: RoundId
  done: RoundId[]
  /** The chain's spaces as they stand now. */
  slots: Array<EnergyForm | null>
  /** Build or branch: the space the next tile goes into. Fix: the tile picked to swap. */
  aimed: number | null
  /** After a wrong check, the space to look at. */
  wrongAt: number | null
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean }
}

export type ChainAction =
  | { type: 'goStep'; step: Step }
  | { type: 'place'; form: EnergyForm }
  | { type: 'tapSpace'; index: number }
  | { type: 'check' }
  | { type: 'next' }
  | { type: 'reset' }

function openRound(step: Step, done: readonly RoundId[]): RoundId {
  return ROUNDS[step].find((r) => !done.includes(r)) ?? ROUNDS[step][0]
}

function enter(state: ChainState, round: RoundId): ChainState {
  return {
    ...state,
    step: ROUND[round].step,
    round,
    slots: state.done.includes(round) ? [...ROUND[round].chain] : startSlots(round),
    aimed: null,
    wrongAt: null,
    message: null,
  }
}

export function initialChainState(saved: { done?: RoundId[]; completed?: boolean } = {}): ChainState {
  const done = ROUND_ORDER.filter((r) => saved.done?.includes(r))
  const completed = saved.completed === true || done.length === ROUND_ORDER.length
  const step = STEP_ORDER.find((s) => ROUNDS[s].some((r) => !done.includes(r))) ?? 'branch'
  const base: ChainState = {
    step,
    round: ROUNDS[step][0],
    done,
    slots: [],
    aimed: null,
    wrongAt: null,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: done.length > 0 || completed },
  }
  return enter(base, openRound(step, done))
}

/** The hint for a wrong space in a line of tiles. */
function hintAt(round: RoundId, i: number): string {
  const r = ROUND[round]
  if (r.step === 'branch') return COPY.hint.branch
  if (i === 0) return COPY.hint.start
  if (i === r.chain.length - 1) return COPY.hint.end
  return COPY.hint.middle
}

function judge(state: ChainState, slots: Array<EnergyForm | null>): ChainState {
  if (slots.some((f) => f === null)) return { ...state, slots, message: COPY.hint.fillAll }
  const wrong = firstWrong(state.round, slots)
  const memory = { returning: false }
  if (wrong === null) {
    const done = [...state.done, state.round]
    return { ...state, slots, done, aimed: null, wrongAt: null, message: COPY.right(state.round), completed: state.completed || done.length === ROUND_ORDER.length, memory }
  }
  const step = ROUND[state.round].step
  return { ...state, slots, aimed: null, wrongAt: wrong, wrongChecks: state.wrongChecks + 1, message: step === 'gap' ? COPY.hint.gap : hintAt(state.round, wrong), memory }
}

export function chainReducer(state: ChainState, action: ChainAction): ChainState {
  const solved = state.done.includes(state.round)
  const step = ROUND[state.round].step
  switch (action.type) {
    case 'goStep':
      return enter({ ...state, memory: { returning: false } }, openRound(action.step, state.done))

    case 'place': {
      if (solved || step === 'fix') return state
      if (step === 'gap') {
        const slots = state.slots.map((f, i) => (i === ROUND[state.round].gap ? action.form : f))
        return judge(state, slots)
      }
      // Build or branch: into the space aimed at, else the first empty one. A tile already in the chain moves.
      const fixed = step === 'branch' ? 1 : 0
      const target = state.aimed ?? state.slots.findIndex((f, i) => i >= fixed && f === null)
      if (target === -1 || target < fixed) return state
      const slots = state.slots.map((f, i) => (i === target ? action.form : f === action.form && i >= fixed ? null : f))
      return { ...state, slots, aimed: null, wrongAt: null, message: null, memory: { returning: false } }
    }

    case 'tapSpace': {
      if (solved) return state
      const i = action.index
      if (step === 'fix') {
        // Tap one tile, then another, to swap them.
        if (state.aimed === null) return { ...state, aimed: i, wrongAt: null, message: null }
        if (state.aimed === i) return { ...state, aimed: null }
        const slots = [...state.slots]
        ;[slots[i], slots[state.aimed]] = [slots[state.aimed], slots[i]]
        return { ...state, slots, aimed: null, wrongAt: null, message: null, memory: { returning: false } }
      }
      if (step === 'gap' || (step === 'branch' && i === 0)) return state
      // Build or branch: tapping a filled space takes its tile out and aims there.
      const slots = state.slots.map((f, k) => (k === i ? null : f))
      return { ...state, slots, aimed: state.aimed === i && state.slots[i] === null ? null : i, wrongAt: null, message: null }
    }

    case 'check':
      if (solved || step === 'gap') return state
      return judge(state, state.slots)

    case 'next': {
      if (!solved) return state
      const at = ROUND_ORDER.indexOf(state.round)
      const nextRound = ROUND_ORDER[at + 1] ?? ROUND_ORDER.find((r) => !state.done.includes(r))
      if (!nextRound) return state
      return enter(state, nextRound)
    }

    case 'reset':
      return initialChainState()
  }
}
