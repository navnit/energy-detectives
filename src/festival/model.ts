/**
 * Level 8, The Town Festival: get the lights, the music and the ride ready on the town green,
 * then start the festival. Each station: choose an energy source that is there tonight, say
 * everything that comes out, then choose the energy chain.
 */
import type { EnergyForm } from '../ui/shared-copy'

export type Station = 'lights' | 'music' | 'ride'
export const STATION_ORDER: Station[] = ['lights', 'music', 'ride']

export type Step = Station | 'festival'
export const STEP_ORDER: Step[] = ['lights', 'music', 'ride', 'festival']

export type SourceId = 'battery' | 'socket' | 'wind' | 'solar' | 'spring' | 'push'

export type ChainKind = 'right' | 'order' | 'tile'

interface StationInfo {
  /** The sources offered, in the order shown. The right one is in a different place each time. */
  sources: SourceId[]
  /** The one that works here tonight. */
  source: SourceId
  /** The tiles offered for what comes out, and the ones that really do. */
  offered: EnergyForm[]
  out: EnergyForm[]
  /** The three chains offered, in the order shown. */
  chains: { forms: EnergyForm[]; kind: ChainKind }[]
}

export const STATION: Record<Station, StationInfo> = {
  lights: {
    sources: ['socket', 'battery', 'wind'],
    source: 'battery',
    offered: ['light', 'sound', 'kinetic', 'thermal'],
    out: ['light', 'thermal'],
    chains: [
      { forms: ['light', 'electrical', 'chemical'], kind: 'order' },
      { forms: ['chemical', 'electrical', 'light'], kind: 'right' },
      { forms: ['chemical', 'electrical', 'sound'], kind: 'tile' },
    ],
  },
  music: {
    sources: ['solar', 'spring', 'socket'],
    source: 'socket',
    offered: ['light', 'sound', 'electrical', 'thermal'],
    out: ['sound', 'thermal'],
    chains: [
      { forms: ['electrical', 'light'], kind: 'tile' },
      { forms: ['sound', 'electrical'], kind: 'order' },
      { forms: ['electrical', 'sound'], kind: 'right' },
    ],
  },
  ride: {
    sources: ['push', 'battery', 'solar'],
    source: 'push',
    offered: ['light', 'kinetic', 'sound', 'thermal'],
    out: ['kinetic', 'sound', 'thermal'],
    chains: [
      { forms: ['chemical', 'kinetic'], kind: 'right' },
      { forms: ['elastic', 'kinetic'], kind: 'tile' },
      { forms: ['kinetic', 'chemical'], kind: 'order' },
    ],
  },
}

/** What a set of picked tiles gets wrong: a tile that does not come out, or one that is missing. */
export function outputsProblem(station: Station, picked: readonly EnergyForm[]): { wrong: EnergyForm } | { missing: EnergyForm } | null {
  const { out, offered } = STATION[station]
  const wrong = offered.find((f) => picked.includes(f) && !out.includes(f))
  if (wrong) return { wrong }
  const missing = out.find((f) => !picked.includes(f))
  if (missing) return { missing }
  return null
}
