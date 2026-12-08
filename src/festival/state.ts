import type { EnergyForm } from '../ui/shared-copy'
import { COPY } from './copy'
import { STATION, STATION_ORDER, STEP_ORDER, outputsProblem } from './model'
import type { SourceId, Station, Step } from './model'

export type { Step } from './model'

export interface FestivalState {
  step: Step
  /** The source chosen for the station on screen, and what has been picked as coming out of it. */
  source: SourceId | null
  picked: EnergyForm[]
  /** True while a station runs after Try it, and while the whole festival plays. */
  running: boolean
  playing: boolean
  /** The last wrong choices, marked where they are. */
  wrongSource: SourceId | null
  wrongTile: EnergyForm | null
  wrongChain: number | null
  /** Stations that have run, whose outputs were found, and that are ready (their chain is right). */
  ran: Station[]
  outputsRight: Station[]
  ready: Station[]
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnOutputs: number; wrongOnChain: number }
}

export type FestivalAction =
  | { type: 'goStep'; step: Step }
  | { type: 'pickSource'; source: SourceId }
  | { type: 'tryIt' }
  | { type: 'tryEnded' }
  | { type: 'toggleTile'; form: EnergyForm }
  | { type: 'checkOutputs' }
  | { type: 'pickChain'; index: number }
  | { type: 'next' }
  | { type: 'start' }
  | { type: 'startEnded' }
  | { type: 'reset' }

export function initialFestivalState(saved: { ready?: Station[]; completed?: boolean } = {}): FestivalState {
  const ready = STATION_ORDER.filter((s) => saved.ready?.includes(s))
  const completed = saved.completed === true
  const first = STATION_ORDER.find((s) => !ready.includes(s))
  const state: FestivalState = {
    step: first ?? 'festival',
    source: null,
    picked: [],
    running: false,
    playing: false,
    wrongSource: null,
    wrongTile: null,
    wrongChain: null,
    ran: ready,
    outputsRight: ready,
    ready,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: ready.length > 0 || completed, wrongOnOutputs: 0, wrongOnChain: 0 },
  }
  return open(state, state.step, state.memory.returning)
}

/** Opens a step. A station already run shows its source; one whose outputs were found shows them. */
function open(state: FestivalState, step: Step, returning = false): FestivalState {
  const station = step === 'festival' ? null : step
  return {
    ...state,
    step,
    source: station && state.ran.includes(station) ? STATION[station].source : null,
    picked: station && state.outputsRight.includes(station) ? [...STATION[station].out] : [],
    wrongSource: null,
    wrongTile: null,
    wrongChain: null,
    message: null,
    memory: { returning, wrongOnOutputs: 0, wrongOnChain: 0 },
  }
}

export function festivalReducer(state: FestivalState, action: FestivalAction): FestivalState {
  const busy = state.running || state.playing
  if (busy && action.type !== 'tryEnded' && action.type !== 'startEnded' && action.type !== 'reset') return state
  const station = state.step === 'festival' ? null : state.step
  const acted = { ...state.memory, returning: false }
  switch (action.type) {
    case 'goStep':
      return open(state, action.step)

    case 'next':
      return open(state, STEP_ORDER[Math.min(STEP_ORDER.indexOf(state.step) + 1, STEP_ORDER.length - 1)])

    case 'pickSource':
      if (!station || state.ran.includes(station)) return state
      return { ...state, source: action.source, wrongSource: null, message: null, memory: acted }

    case 'tryIt': {
      if (!station || state.ran.includes(station) || state.source === null) return state
      // A source that is not there tonight does not run: say why at once, instead of a silent wait.
      if (state.source !== STATION[station].source) {
        return { ...state, wrongSource: state.source, message: COPY.station.wrongSource(station, state.source), memory: acted }
      }
      return { ...state, running: true, wrongSource: null, message: null, memory: acted }
    }

    case 'tryEnded':
      if (!state.running || !station) return state
      return { ...state, running: false, ran: [...state.ran, station], message: COPY.station.runs(station) }

    case 'toggleTile': {
      if (!station || !state.ran.includes(station) || state.outputsRight.includes(station)) return state
      const picked = state.picked.includes(action.form) ? state.picked.filter((f) => f !== action.form) : [...state.picked, action.form]
      return { ...state, picked, wrongTile: null, message: null, memory: acted }
    }

    case 'checkOutputs': {
      if (!station || !state.ran.includes(station) || state.outputsRight.includes(station) || state.picked.length === 0) return state
      const problem = outputsProblem(station, state.picked)
      if (problem === null) {
        return { ...state, outputsRight: [...state.outputsRight, station], picked: [...STATION[station].out], wrongTile: null, message: COPY.station.outRight(station), memory: { ...acted, wrongOnOutputs: 0 } }
      }
      const times = state.memory.wrongOnOutputs + 1
      const message = times >= 2 ? COPY.station.outputsMore(station) : 'wrong' in problem ? COPY.station.notOut(station, problem.wrong) : COPY.station.missing(station, problem.missing)
      return {
        ...state,
        wrongTile: 'wrong' in problem ? problem.wrong : null,
        wrongChecks: state.wrongChecks + 1,
        message,
        memory: { ...acted, wrongOnOutputs: times },
      }
    }

    case 'pickChain': {
      if (!station || !state.outputsRight.includes(station) || state.ready.includes(station)) return state
      const option = STATION[station].chains[action.index]
      if (!option) return state
      if (option.kind === 'right') {
        return { ...state, ready: [...state.ready, station], wrongChain: null, message: COPY.station.chainRight(station), memory: { ...acted, wrongOnChain: 0 } }
      }
      const times = state.memory.wrongOnChain + 1
      return {
        ...state,
        wrongChain: action.index,
        wrongChecks: state.wrongChecks + 1,
        message: COPY.station.chainHint(station, times >= 2 ? 'more' : option.kind),
        memory: { ...acted, wrongOnChain: times },
      }
    }

    case 'start':
      if (state.step !== 'festival' || state.ready.length < STATION_ORDER.length) return { ...state, memory: acted }
      return { ...state, playing: true, message: COPY.festival.playing, memory: acted }

    case 'startEnded':
      if (!state.playing) return state
      // The case closes when every station is ready and the festival has run.
      return { ...state, playing: false, completed: true, message: COPY.doneLine }

    case 'reset':
      return initialFestivalState()
  }
}
