import { COPY } from './copy'
import { FOOD_ORDER, RUNNING_MAX } from './model'
import type { AfterAnswer, FoodId, Moment, SpaceId, TileId } from './model'

export type Step = 'fuel' | 'lens' | 'explain'
export type Checked = 'none' | 'wrong' | 'right'

export interface Chain {
  food: TileId | null
  running: TileId[]
}

export interface FuelState {
  step: Step
  /** The snack just eaten, for the run to come or the one just finished. */
  eaten: FoodId | null
  running: boolean
  atTree: boolean
  /** Snacks eaten before a finished run, in the order first tried. */
  tried: FoodId[]
  moment: Moment
  part: 'chain' | 'after'
  chain: Chain
  armed: SpaceId | null
  chainChecked: Checked
  marked: { space: SpaceId; tile: TileId | null } | null
  chainRight: boolean
  afterWrong: AfterAnswer | null
  afterRight: boolean
  message: string | null
  wrongChecks: number
  completed: boolean
  /** closedBefore: the case was closed on an earlier visit, so the guide says so on the way back in. */
  memory: { returning: boolean; closedBefore: boolean; wrongAfter: number }
}

export type FuelAction =
  | { type: 'goStep'; step: Step }
  | { type: 'eat'; food: FoodId }
  | { type: 'run' }
  | { type: 'runEnded' }
  | { type: 'goMoment'; moment: Moment }
  | { type: 'arm'; space: SpaceId }
  | { type: 'place'; tile: TileId }
  | { type: 'takeOutTile'; space: SpaceId; tile: TileId }
  | { type: 'checkChain' }
  | { type: 'nextPart' }
  | { type: 'answerAfter'; answer: AfterAnswer }
  | { type: 'reset' }

export function initialFuelState(saved: { tried?: FoodId[]; completed?: boolean } = {}): FuelState {
  const tried = FOOD_ORDER.filter((f) => saved.tried?.includes(f))
  return {
    step: 'fuel',
    eaten: null,
    running: false,
    atTree: false,
    tried,
    moment: 'food',
    part: 'chain',
    chain: { food: null, running: [] },
    armed: null,
    chainChecked: 'none',
    marked: null,
    chainRight: false,
    afterWrong: null,
    afterRight: false,
    message: null,
    wrongChecks: 0,
    completed: false,
    memory: { returning: tried.length > 0 || saved.completed === true, closedBefore: saved.completed === true, wrongAfter: 0 },
  }
}

export interface ChainFeedback {
  right: boolean
  text: string
  space: SpaceId | null
  tile: TileId | null
}

/** Checks both spaces. Running needs kinetic and thermal; sound (puffing) may be there too. */
export function chainFeedback(chain: Chain): ChainFeedback {
  if (chain.food === null || chain.running.length === 0) return { right: false, text: COPY.explain.fillBoth, space: null, tile: null }
  if (chain.food !== 'chemical') return { right: false, text: COPY.explain.hint('food', chain.food), space: 'food', tile: chain.food }
  const wrong = chain.running.find((t) => t !== 'kinetic' && t !== 'thermal' && t !== 'sound')
  if (wrong) return { right: false, text: COPY.explain.hint('running', wrong), space: 'running', tile: wrong }
  const missing = (['kinetic', 'thermal'] as const).find((t) => !chain.running.includes(t))
  if (missing) return { right: false, text: COPY.explain.missing(missing), space: 'running', tile: null }
  return { right: true, text: COPY.explain.chainRight, space: null, tile: null }
}

function placeTile(state: FuelState, tile: TileId): Chain {
  const { chain, marked } = state
  const target = state.armed ?? marked?.space ?? (chain.food === null ? 'food' : 'running')
  const rest: Chain = { food: chain.food === tile ? null : chain.food, running: chain.running.filter((t) => t !== tile) }
  if (target === 'food') return { ...rest, food: tile }
  if (chain.running.includes(tile)) return chain
  if (marked?.space === 'running' && marked.tile !== null && rest.running.includes(marked.tile)) {
    return { ...rest, running: rest.running.map((t) => (t === marked.tile ? tile : t)) }
  }
  if (rest.running.length >= RUNNING_MAX) return chain
  return { ...rest, running: [...rest.running, tile] }
}

/** The experiment itself (a snack eaten and the run done). Answering Explain alone does not close the case. */
export const experimentDone = (state: { tried: readonly string[] }) => state.tried.length > 0

export function fuelReducer(state: FuelState, action: FuelAction): FuelState {
  const acted = { ...state.memory, returning: false }
  switch (action.type) {
    case 'goStep':
      if (state.running) return state
      return { ...state, step: action.step, armed: null, message: null }

    case 'eat':
      if (state.running) return state
      return { ...state, eaten: action.food, atTree: false, message: null, memory: acted }

    case 'run':
      if (state.running || state.eaten === null || state.atTree) return state
      return { ...state, running: true, message: null }

    case 'runEnded': {
      if (!state.running || state.eaten === null) return state
      const tried = state.tried.includes(state.eaten) ? state.tried : [...state.tried, state.eaten]
      const allNow = tried.length === FOOD_ORDER.length && tried.length > state.tried.length
      const completed = state.completed || (state.chainRight && state.afterRight && experimentDone({ tried }))
      return { ...state, running: false, atTree: true, tried, completed, message: allNow ? COPY.fuel.allTried : COPY.fuel.ran(state.eaten) }
    }

    case 'goMoment':
      return { ...state, moment: action.moment, message: null }

    case 'arm':
      if (state.chainRight) return state
      return { ...state, armed: state.armed === action.space ? null : action.space }

    case 'place':
      if (state.chainRight) return state
      return { ...state, chain: placeTile(state, action.tile), armed: null, chainChecked: 'none', marked: null, message: null, memory: acted }

    case 'takeOutTile': {
      if (state.chainRight) return state
      const chain = action.space === 'food' ? { ...state.chain, food: null } : { ...state.chain, running: state.chain.running.filter((t) => t !== action.tile) }
      return { ...state, chain, chainChecked: 'none', marked: null, message: null }
    }

    case 'checkChain': {
      if (state.chainRight) return state
      const result = chainFeedback(state.chain)
      if (result.right) return { ...state, chainRight: true, chainChecked: 'right', marked: null, message: result.text, completed: state.completed || (state.afterRight && experimentDone(state)), memory: acted }
      return {
        ...state,
        chainChecked: 'wrong',
        marked: result.space ? { space: result.space, tile: result.tile } : null,
        wrongChecks: state.wrongChecks + 1,
        message: result.text,
        memory: acted,
      }
    }

    case 'nextPart':
      if (!state.chainRight) return state
      return { ...state, part: 'after', message: null }

    case 'answerAfter': {
      if (state.afterRight) return state
      if (action.answer === 'became') {
        return { ...state, afterRight: true, afterWrong: null, completed: state.completed || (state.chainRight && experimentDone(state)), message: COPY.explain.afterRight, memory: acted }
      }
      const times = state.memory.wrongAfter + 1
      return {
        ...state,
        afterWrong: action.answer,
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.explain.afterHintMore : COPY.explain.afterHint(action.answer),
        memory: { ...acted, wrongAfter: times },
      }
    }

    case 'reset':
      return initialFuelState()
  }
}
