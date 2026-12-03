import { useEffect, useRef, useState } from 'react'

/**
 * Plays something while `running` is true and returns the seconds since it began, frame by frame,
 * so every moving part (a car, its wheels, its tokens) is drawn from one value. `onEnd` is called once, after
 * `seconds`. It always plays, even under Calm: like the Ramp's ball, it is the content.
 */
export function useClock(seconds: number, running: boolean, onEnd: () => void): number {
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
      if (elapsed >= seconds) {
        setT(seconds)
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
  }, [seconds, running])
  return running ? t : 0
}
