import { useCallback, useEffect, useRef } from 'react'
import { playSound } from '../lib/sfx'
import type { SoundName } from '../lib/sfx'

/** One sound to play, and how long it lasts if it goes with a movement. */
export interface Cue {
  sound: SoundName
  seconds?: number
  delay?: number
}

/**
 * Plays the sounds a tap makes. The activity's own rules work out what the tap does (the reducer is
 * pure, so asking it costs nothing), and `cuesOf` compares before and after: a tap the rules ignore,
 * such as Let it go before a guess, makes no sound.
 */
export function useSoundCues<S, A>(state: S, reducer: (state: S, action: A) => S, cuesOf: (before: S, after: S, action: A) => Cue[]) {
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  })
  return useCallback(
    (action: A) => {
      const before = latest.current
      const after = reducer(before, action)
      if (after === before) return
      for (const cue of cuesOf(before, after, action)) playSound(cue.sound, { seconds: cue.seconds, delay: cue.delay })
    },
    [reducer, cuesOf],
  )
}
