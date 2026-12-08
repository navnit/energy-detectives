import { COPY } from './copy'
import { BATTERY_FIT, BATTERY_ORDER, BULB_MAX, SPACE_ORDER } from './model'
import type { BatteryId, Guess, Moment, OffAnswer, SpaceId, TileId } from './model'

export type Step = 'shine' | 'lens' | 'explain'
export type Checked = 'none' | 'wrong' | 'right'

export interface Chain {
  battery: TileId | null
  wire: TileId | null
  bulb: TileId[]
}

export interface TorchState {
  step: Step
  /** The battery in the torch, if any. */
  inTorch: BatteryId | null
  on: boolean
  /** The guess for the battery now in the torch. */
  guess: Guess | null
  /** Batteries tried: put in and switched on, or found too big. */
  tried: BatteryId[]
  /** The torch has shone at least once, so the lens has something to show. */
  lit: boolean
  moment: Moment
  part: 'chain' | 'off'
  chain: Chain
  armed: SpaceId | null
  chainChecked: Checked
  /** After a wrong Check: the space to change, and the wrong tile in it (null when one is missing). */
  marked: { space: SpaceId; tile: TileId | null } | null
  chainRight: boolean
  offWrong: OffAnswer | null
  offRight: boolean
  message: string | null
  wrongChecks: number
  completed: boolean
  /** closedBefore: the case was closed on an earlier visit, so the guide says so on the way back in. */
  memory: { returning: boolean; closedBefore: boolean; wrongOff: number }
}

export type TorchAction =
  | { type: 'goStep'; step: Step }
  | { type: 'insert'; battery: BatteryId }
  | { type: 'takeOut' }
  | { type: 'predict'; guess: Guess }
  | { type: 'switch' }
  | { type: 'goMoment'; moment: Moment }
  | { type: 'arm'; space: SpaceId }
  | { type: 'place'; tile: TileId }
  | { type: 'takeOutTile'; space: SpaceId; tile: TileId }
  | { type: 'checkChain' }
  | { type: 'nextPart' }
  | { type: 'answerOff'; answer: OffAnswer }
  | { type: 'reset' }

const EMPTY: Chain = { battery: null, wire: null, bulb: [] }

export function initialTorchState(saved: { tried?: BatteryId[]; completed?: boolean } = {}): TorchState {
  const tried = BATTERY_ORDER.filter((b) => saved.tried?.includes(b))
  return {
    step: 'shine',
    inTorch: null,
    on: false,
    guess: null,
    tried,
    lit: tried.includes('medium'),
    moment: 'off',
    part: 'chain',
    chain: EMPTY,
    armed: null,
    chainChecked: 'none',
    marked: null,
    chainRight: false,
    offWrong: null,
    offRight: false,
    message: null,
    wrongChecks: 0,
    completed: false,
    memory: { returning: tried.length > 0 || saved.completed === true, closedBefore: saved.completed === true, wrongOff: 0 },
  }
}

export interface ChainFeedback {
  right: boolean
  text: string
  space: SpaceId | null
  tile: TileId | null
}

/** Checks the chain, space by space. The first problem found is the one reported. */
export function chainFeedback(chain: Chain): ChainFeedback {
  if (chain.battery === null || chain.wire === null || chain.bulb.length === 0) return { right: false, text: COPY.explain.fillAll, space: null, tile: null }
  if (chain.battery !== 'chemical') return { right: false, text: COPY.explain.hint('battery', chain.battery), space: 'battery', tile: chain.battery }
  if (chain.wire !== 'electrical') return { right: false, text: COPY.explain.hint('wire', chain.wire), space: 'wire', tile: chain.wire }
  const wrong = chain.bulb.find((t) => t !== 'light' && t !== 'thermal')
  if (wrong) return { right: false, text: COPY.explain.hint('bulb', wrong), space: 'bulb', tile: wrong }
  if (!chain.bulb.includes('light')) return { right: false, text: COPY.explain.missingLight, space: 'bulb', tile: null }
  return { right: true, text: COPY.explain.chainRight, space: null, tile: null }
}

function without(chain: Chain, tile: TileId): Chain {
  return {
    battery: chain.battery === tile ? null : chain.battery,
    wire: chain.wire === tile ? null : chain.wire,
    bulb: chain.bulb.filter((t) => t !== tile),
  }
}

/** Where a tapped tile goes: the space aimed at, else the space marked wrong, else the first empty one. */
function placeTile(state: TorchState, tile: TileId): Chain {
  const { chain, marked } = state
  const target = state.armed ?? marked?.space ?? SPACE_ORDER.find((s) => (s === 'bulb' ? chain.bulb.length === 0 : chain[s] === null)) ?? 'bulb'
  if (target !== 'bulb') return { ...without(chain, tile), [target]: tile }
  if (chain.bulb.includes(tile)) return chain
  const rest = without(chain, tile)
  if (marked?.space === 'bulb' && marked.tile !== null && rest.bulb.includes(marked.tile)) {
    return { ...rest, bulb: rest.bulb.map((t) => (t === marked.tile ? tile : t)) }
  }
  if (rest.bulb.length >= BULB_MAX) return chain
  return { ...rest, bulb: [...rest.bulb, tile] }
}

/** The experiment itself (every battery tried). Answering Explain alone does not close the case. */
export const experimentDone = (state: { tried: readonly string[] }) => BATTERY_ORDER.every((b) => state.tried.includes(b))

export function torchReducer(state: TorchState, action: TorchAction): TorchState {
  const acted = { ...state.memory, returning: false }
  switch (action.type) {
    case 'goStep':
      return { ...state, step: action.step, armed: null, message: null }

    case 'insert': {
      const tried = (b: BatteryId) => (state.tried.includes(b) ? state.tried : [...state.tried, b])
      if (BATTERY_FIT[action.battery] === 'tooBig') {
        const nextTried = tried('big')
        const completed = state.completed || (state.chainRight && state.offRight && experimentDone({ tried: nextTried }))
        return { ...state, tried: nextTried, completed, message: COPY.shine.tooBig, memory: acted }
      }
      if (state.inTorch === action.battery) return state
      return { ...state, inTorch: action.battery, on: false, guess: null, message: null, memory: acted }
    }

    case 'takeOut':
      return { ...state, inTorch: null, on: false, guess: null, message: null }

    case 'predict':
      if (state.inTorch === null) return state
      return { ...state, guess: action.guess, message: null }

    case 'switch': {
      if (state.on) return { ...state, on: false, message: COPY.shine.off }
      if (state.inTorch === null) return { ...state, message: COPY.shine.noBattery }
      if (state.guess === null) return state
      const tried = state.tried.includes(state.inTorch) ? state.tried : [...state.tried, state.inTorch]
      const works = BATTERY_FIT[state.inTorch] === 'works'
      const completed = state.completed || (state.chainRight && state.offRight && experimentDone({ tried }))
      return {
        ...state,
        on: true,
        tried,
        lit: state.lit || works,
        completed,
        message: works ? COPY.shine.works(state.guess) : COPY.shine.tooShort(state.guess),
        memory: acted,
      }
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
      const { chain } = state
      const next = action.space === 'bulb' ? { ...chain, bulb: chain.bulb.filter((t) => t !== action.tile) } : { ...chain, [action.space]: null }
      return { ...state, chain: next, chainChecked: 'none', marked: null, message: null }
    }

    case 'checkChain': {
      if (state.chainRight) return state
      const result = chainFeedback(state.chain)
      if (result.right) return { ...state, chainRight: true, chainChecked: 'right', marked: null, message: result.text, completed: state.completed || (state.offRight && experimentDone(state)), memory: acted }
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
      return { ...state, part: 'off', message: null }

    case 'answerOff': {
      if (state.offRight) return state
      if (action.answer === 'storing') {
        return { ...state, offRight: true, offWrong: null, completed: state.completed || (state.chainRight && experimentDone(state)), message: COPY.explain.offRight, memory: acted }
      }
      const times = state.memory.wrongOff + 1
      return {
        ...state,
        offWrong: action.answer,
        wrongChecks: state.wrongChecks + 1,
        message: times >= 2 ? COPY.explain.offHintMore : COPY.explain.offHint(action.answer),
        memory: { ...acted, wrongOff: times },
      }
    }

    case 'reset':
      return initialTorchState()
  }
}
