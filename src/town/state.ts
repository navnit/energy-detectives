import { COPY } from './copy'
import { CHAIN_KEYS, JOB, JOB_ORDER, chainOptions, jobOf, keyOf, outcome } from './model'
import type { ChainKey, DeviceId, JobId, Outcome, SourceId, Step } from './model'

export type { Step } from './model'

export interface TownState {
  step: Step
  /** The job on screen in Fix it, and the source and device chosen for it. */
  job: JobId
  source: SourceId | null
  device: DeviceId | null
  /** True while a pair is being tried. */
  running: boolean
  /** The last try at this job, so a wrong choice can be marked where it is. */
  lastTry: Outcome | null
  /** Jobs that work, with the pair that made them work. */
  working: Partial<Record<JobId, ChainKey>>
  /** Pairs whose energy chain has been chosen right: the job is done. */
  chained: ChainKey[]
  wrongChain: number | null
  message: string | null
  wrongChecks: number
  completed: boolean
  memory: { returning: boolean; wrongOnChain: number }
}

export type TownAction =
  | { type: 'goStep'; step: Step }
  | { type: 'openJob'; job: JobId }
  | { type: 'pickSource'; source: SourceId }
  | { type: 'pickDevice'; device: DeviceId }
  | { type: 'tryIt' }
  | { type: 'tryEnded' }
  | { type: 'pickChain'; index: number }
  | { type: 'nextJob' }
  | { type: 'reset' }

const firstUndone = (chained: readonly ChainKey[], after?: JobId): JobId | null => {
  const start = after ? JOB_ORDER.indexOf(after) + 1 : 0
  const order = [...JOB_ORDER.slice(start), ...JOB_ORDER.slice(0, start)]
  return order.find((j) => !chained.some((k) => jobOf(k) === j)) ?? null
}

export function initialTownState(saved: { fixed?: ChainKey[]; completed?: boolean } = {}): TownState {
  const chained = CHAIN_KEYS.filter((k) => saved.fixed?.includes(k))
  const working: Partial<Record<JobId, ChainKey>> = {}
  for (const k of chained) working[jobOf(k)] = k
  const completed = saved.completed === true || JOB_ORDER.every((j) => chained.some((k) => jobOf(k) === j))
  return {
    step: 'town',
    job: firstUndone(chained) ?? JOB_ORDER[0],
    source: null,
    device: null,
    running: false,
    lastTry: null,
    working,
    chained,
    wrongChain: null,
    message: null,
    wrongChecks: 0,
    completed,
    memory: { returning: chained.length > 0 || completed, wrongOnChain: 0 },
  }
}

/** Opens a job: one that works shows the pair that worked. */
function open(state: TownState, job: JobId): TownState {
  const key = state.working[job]
  return {
    ...state,
    step: 'fix',
    job,
    source: key ? (key.split(':')[1] as SourceId) : null,
    device: key ? JOB[job].device : null,
    lastTry: null,
    wrongChain: null,
    message: null,
    memory: { ...state.memory, returning: false, wrongOnChain: 0 },
  }
}

export function townReducer(state: TownState, action: TownAction): TownState {
  if (state.running && action.type !== 'tryEnded' && action.type !== 'reset') return state
  const working = state.working[state.job]
  switch (action.type) {
    case 'goStep':
      if (action.step === 'fix') return open(state, state.step === 'fix' ? state.job : (firstUndone(state.chained) ?? state.job))
      return { ...state, step: 'town', message: null, lastTry: null, wrongChain: null, memory: { ...state.memory, returning: false } }

    case 'openJob':
      return open(state, action.job)

    case 'pickSource':
      if (working) return state
      return { ...state, source: action.source, lastTry: null, message: null }

    case 'pickDevice':
      if (working) return state
      return { ...state, device: action.device, lastTry: null, message: null }

    case 'tryIt': {
      if (working || state.source === null || state.device === null) return state
      const result = outcome(state.job, state.source, state.device)
      const memory = { ...state.memory, returning: false }
      // A wrong pair does not run, so give feedback right away instead of stalling silently.
      if (!result.works) {
        const message = result.wrong === 'device' ? COPY.fix.wrongDevice(state.device) : COPY.fix.wrongSource(state.job, state.source)
        return { ...state, running: false, lastTry: result, message, memory }
      }
      return { ...state, running: true, message: null, memory }
    }

    case 'tryEnded': {
      if (!state.running || state.source === null || state.device === null) return state
      const result = outcome(state.job, state.source, state.device)
      if (result.works) {
        return { ...state, running: false, lastTry: result, working: { ...state.working, [state.job]: keyOf(state.job, state.source) }, message: COPY.fix.works(state.job) }
      }
      const message = result.wrong === 'device' ? COPY.fix.wrongDevice(state.device) : COPY.fix.wrongSource(state.job, state.source)
      return { ...state, running: false, lastTry: result, message }
    }

    case 'pickChain': {
      if (!working || state.chained.includes(working)) return state
      const option = chainOptions(working)[action.index]
      if (!option) return state
      if (option.right) {
        const chained = [...state.chained, working]
        const completed = state.completed || JOB_ORDER.every((j) => chained.some((k) => jobOf(k) === j))
        return { ...state, chained, completed, wrongChain: null, message: COPY.fix.chainRight(working), memory: { ...state.memory, wrongOnChain: 0 } }
      }
      const times = state.memory.wrongOnChain + 1
      return {
        ...state,
        wrongChain: action.index,
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.fix.chainHint.more : COPY.fix.chainHint[option.kind as 'order' | 'tile'],
        memory: { ...state.memory, wrongOnChain: times },
      }
    }

    case 'nextJob': {
      const next = firstUndone(state.chained, state.job)
      if (next === null) return { ...state, step: 'town', message: null, lastTry: null, wrongChain: null }
      return open(state, next)
    }

    case 'reset':
      return initialTownState()
  }
}
