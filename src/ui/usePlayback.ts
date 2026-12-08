import { useEffect, useState } from 'react'

/** True when the device asks for less movement. */
function reducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  } catch {
    return false
  }
}

/**
 * Plays something once, frame by frame, for drawings whose parts must move together (a catapult's
 * band carrying its ball, a ball rolling down a slope). Returns progress from 0 to 1. When `play`
 * is false, or movement is calmed, it is 1 at once: the end of the event, shown still.
 * A new `run` value plays it again.
 */
export function usePlayback(play: boolean, run: number, seconds: number, calm = false): number {
  const still = !play || calm || reducedMotion()
  // Progress belongs to one playing (this run, at this length). Until the effect starts a new one,
  // a new playing reads as its start, never as the end pose left over from before.
  const key = `${run}|${seconds}|${still}`
  const [progress, setProgress] = useState({ key, p: still ? 1 : 0 })
  useEffect(() => {
    // Standing still needs no clock: the hook returns the end pose directly.
    if (still) return
    const began = performance.now()
    let frame = 0
    const tick = () => {
      const t = Math.min((performance.now() - began) / 1000 / seconds, 1)
      setProgress({ key, p: t })
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [still, key, seconds])
  if (still) return 1
  return progress.key === key ? progress.p : 0
}

/** Where a point is after `d` along a path of straight pieces, and how far the whole path is. */
export function along(points: ReadonlyArray<{ x: number; y: number }>, fraction: number): { x: number; y: number; distance: number } {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q.x - points[i].x, q.y - points[i].y))
  const total = lengths.reduce((a, b) => a + b, 0)
  let d = Math.min(Math.max(fraction, 0), 1) * total
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i] || i === lengths.length - 1) {
      const f = lengths[i] === 0 ? 0 : Math.min(d / lengths[i], 1)
      return { x: points[i].x + (points[i + 1].x - points[i].x) * f, y: points[i].y + (points[i + 1].y - points[i].y) * f, distance: Math.min(fraction, 1) * total }
    }
    d -= lengths[i]
  }
  return { ...points[points.length - 1], distance: total }
}
