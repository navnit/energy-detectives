import { useEffect, useRef, useState } from 'react'

/**
 * Plays a roll while `running` is true and returns the seconds since the push, frame by frame, so
 * the car, its wheels and its tokens are all drawn from one value. `onEnd` is called once, after
 * `seconds`. The roll always plays, even under Calm: like the Ramp's ball, it is the content.
 */
export function useRoll(seconds: number, running: boolean, onEnd: () => void): number {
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
