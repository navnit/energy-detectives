import { ENERGY_TILE } from './shared-copy'
import type { EnergyForm } from './shared-copy'
import type { TileInfo } from './EnergyTile'

/** Each form's tile colour. Every activity uses the same tile, so a child meets the same thing each time. */
export const TILE_COLOUR: Record<EnergyForm, string> = {
  gravitational: 'var(--tile-grav)',
  chemical: 'var(--tile-chemical)',
  elastic: 'var(--tile-elastic)',
  kinetic: 'var(--tile-kinetic)',
  thermal: 'var(--tile-thermal)',
  sound: 'var(--tile-sound)',
  light: 'var(--tile-light)',
  electrical: 'var(--tile-electrical)',
}

/** Everything a tile needs to be drawn: name, short explanation, shape and colour. */
export const tileInfo = (form: EnergyForm): TileInfo => ({ ...ENERGY_TILE[form], colour: TILE_COLOUR[form] })
