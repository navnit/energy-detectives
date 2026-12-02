import { useEffect, useRef, useState } from 'react'
import { robotAt, walkDuration } from './model'
import type { Turns } from './model'

/**
 * Plays a go while `running` is true: the robot walks at a steady pace until its spring
 * has unwound. Returns where its left edge is, or null when no go is in progress.
 * `onEnd` is called once, when it stops.
 */
export function useWalk(turns: Turns | null, running: boolean, onEnd: () => void): number | null {
  const [t, setT] = useState(0)
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  })
  useEffect(() => {
    if (!running || !turns) return
    const total = walkDuration(turns)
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
  }, [turns, running])
  if (!running || !turns) return null
  return robotAt(turns, t)
}
