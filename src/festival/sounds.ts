import type { Cue } from '../ui/useSoundCues'
import type { Station } from './model'
import type { FestivalAction, FestivalState } from './state'

/** How long a station runs when it is first tried, and how long the whole festival plays. */
export const TRY_SECONDS = 2.2
export const FESTIVAL_SECONDS = 4

/**
 * A station that runs makes its sound: the band plays, the roundabout creaks. The lights come on
 * silently, because the child is told the lights make no sound (a click would contradict that).
 */
const RUNS: Record<Station, Cue[]> = {
  lights: [],
  music: [{ sound: 'music' }],
  ride: [{ sound: 'creak' }],
}

export function festivalCues(before: FestivalState, after: FestivalState, _action: FestivalAction): Cue[] {
  if (!before.running && after.running && after.step !== 'festival') return RUNS[after.step]
  // The whole festival at once: the music, and the roundabout creaking as it turns.
  if (!before.playing && after.playing) return [...RUNS.music, { sound: 'creak', delay: 0.4 }]
  return []
}
