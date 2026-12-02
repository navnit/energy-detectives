import { useEffect, useRef, useState } from 'react'
import { LAUNCH_X, SPRING_LENGTH, SPRING_REST, WALL_X, carAt, launchDuration } from './model'
import type { Squash } from './model'

/** How long the spring takes to spring back and push the car off, in seconds. */
export const PUSH = 0.2

export interface LaunchFrame {
  /** Where the car's back is now, or null when no launch is in progress. */
  carX: number | null
  /** The spring's length now. */
  spring: number
}

/**
 * Plays a launch while `running` is true: the spring springs back and pushes the car, which
 * then rolls and slows to a stop. `onEnd` is called once, when the car stops.
 */
export function useLaunch(squash: Squash | null, running: boolean, onEnd: () => void): LaunchFrame {
  const [t, setT] = useState(0)
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  })

  useEffect(() => {
    if (!running || !squash) return
    const total = PUSH + launchDuration(squash)
    const began = performance.now()
    let frame = 0
    const tick = () => {
      const elapsed = (performance.now() - began) / 1000
      if (elapsed >= total) {
        setT(total)
        onEndRef.current()
        return
      }
      setT(elapsed)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      setT(0)
    }
  }, [squash, running])

  if (!running || !squash) return { carX: null, spring: SPRING_REST }
  if (t < PUSH) {
    const spring = SPRING_LENGTH[squash] + (SPRING_REST - SPRING_LENGTH[squash]) * (t / PUSH)
    return { carX: WALL_X + spring, spring }
  }
  return { carX: t < PUSH ? LAUNCH_X : carAt(squash, t - PUSH), spring: SPRING_REST }
}
