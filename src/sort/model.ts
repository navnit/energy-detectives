/**
 * Level 3, "Waiting or Happening?". First the child lets four stored things go and sees what
 * their stored energy can do. Then they sort cards: is the energy waiting, or happening now?
 */
import type { EnergyForm } from '../ui/shared-copy'

/** Step 1: four still things, each storing energy. */
export type StoredId = 'ball' | 'band' | 'battery' | 'banana'
export const STORED_ORDER: StoredId[] = ['ball', 'band', 'battery', 'banana']
export const STORED_FORM: Record<StoredId, EnergyForm> = {
  ball: 'gravitational',
  band: 'elastic',
  battery: 'chemical',
  banana: 'chemical',
}

/** Each thing's two predictions. `could` is what it does when let go; `stays` is the guess that nothing happens. */
export type Prediction = 'could' | 'stays'

/** Step 2: the cards, in the order they are dealt. Stored cards are waiting; the rest are happening now. */
export type CardId =
  | 'raised-ball'
  | 'rolling-ball'
  | 'battery'
  | 'lamp'
  | 'banana'
  | 'warm-cup'
  | 'band'
  | 'bell'
  | 'fan'
  | 'cold-drink'
  | 'hands'
export const CARD_ORDER: CardId[] = [
  'raised-ball',
  'rolling-ball',
  'battery',
  'lamp',
  'banana',
  'warm-cup',
  'band',
  'bell',
  'fan',
  'cold-drink',
  'hands',
]

export type Pile = 'waiting' | 'happening'
export const CARD_PILE: Record<CardId, Pile> = {
  'raised-ball': 'waiting',
  'rolling-ball': 'happening',
  battery: 'waiting',
  lamp: 'happening',
  banana: 'waiting',
  'warm-cup': 'happening',
  band: 'waiting',
  bell: 'happening',
  fan: 'happening',
  'cold-drink': 'happening',
  hands: 'happening',
}

/** Each card's energy, for its colour once sorted. */
export const CARD_FORM: Record<CardId, EnergyForm> = {
  'raised-ball': 'gravitational',
  'rolling-ball': 'kinetic',
  battery: 'chemical',
  lamp: 'light',
  banana: 'chemical',
  'warm-cup': 'thermal',
  band: 'elastic',
  bell: 'sound',
  fan: 'kinetic',
  'cold-drink': 'thermal',
  hands: 'thermal',
}

/** Cards that show the lens's particle view, because the thing itself sits still. */
export const PARTICLE_CARDS: CardId[] = ['warm-cup', 'cold-drink']
