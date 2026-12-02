import { useEffect, useRef, useState } from 'react'
import { RUN_TIME, detectiveAt } from './model'

/**
 * Plays the detective's run while `running` is true, from the blanket to the tree. Returns
 * where the detective's left edge is, or null when no run is in progress. `onEnd` is called once.
 */
export function useDash(running: boolean, onEnd: () => void): number | null {
  const [t, setT] = useState(0)
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  })
  useEffect(() => {
    if (!running) return
    const began = performance.now()
    let frame = 0
    const tick = () => {
      const elapsed = (performance.now() - began) / 1000
      if (elapsed >= RUN_TIME) {
        setT(RUN_TIME)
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
  }, [running])
  return running ? detectiveAt(t) : null
}
