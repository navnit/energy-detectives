import type { Cue } from '../ui/useSoundCues'
import type { JobId } from './model'
import { outcome } from './model'
import type { TownAction, TownState } from './state'

/** A pair that works brings its place to life: the bell rings, the fan hums, water gushes, the cart rolls. */
const WORKS: Record<JobId, Cue> = {
  sign: { sound: 'click' },
  torch: { sound: 'click' },
  bell: { sound: 'schoolBell', seconds: 1.6 },
  pump: { sound: 'water', seconds: 1.8 },
  cart: { sound: 'roll', seconds: 1.8 },
  cool: { sound: 'hum', seconds: 1.8 },
  village: { sound: 'hum', seconds: 1.6 },
}

export function townCues(before: TownState, after: TownState, _action: TownAction): Cue[] {
  if (before.running || !after.running || !after.source || !after.device) return []
  return outcome(after.job, after.source, after.device).works ? [WORKS[after.job]] : []
}
