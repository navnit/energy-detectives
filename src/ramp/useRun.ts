import { useEffect, useMemo, useRef, useState } from 'react'
import { BALL_R, simulateRun } from './model'
import type { Point, StartId } from './model'

export interface RunFrame {
  /** Where the ball is now, or null when no roll is in progress. */
  centre: Point | null
  /** Seconds since the ball was let go. */
  t: number
  /** How far the ball has turned, in radians. */
  roll: number
}

/**
 * Rolls the ball from `start` while `running` is true, one animation frame at a time.
 * `onEnd` is called once when the ball comes to rest. Turning `running` off, or
 * unmounting, cancels the roll without calling it.
 */
export function useRun(start: StartId | null, running: boolean, onEnd: () => void): RunFrame {
  const [t, setT] = useState(0)
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  })

  const run = useMemo(() => (start ? simulateRun(start) : null), [start])

  useEffect(() => {
    if (!running || !run) return
    const began = performance.now()
    let frame = 0
    const tick = () => {
      const elapsed = (performance.now() - began) / 1000
      if (elapsed >= run.duration) {
        setT(run.duration)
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
  }, [run, running])

  if (!running || !run) return { centre: null, t: 0, roll: 0 }
  return { centre: run.centreAt(t), t, roll: run.distanceAt(t) / BALL_R }
}
