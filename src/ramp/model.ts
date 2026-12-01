/**
 * The ramp, the ball and how the ball moves.
 * All positions are in the lab scene's SVG units (viewBox 0 0 1024 508).
 */

export type StartId = 'low' | 'medium' | 'high'

export interface Point {
  x: number
  y: number
}

export const BALL_R = 18
/** Where the ball's centre is when it leaves the ramp and meets the track. */
export const KINK: Point = { x: 476, y: 382 }
export const FLAG_X = 880
export const TRACK_END_X = 1000

export const START_ORDER: StartId[] = ['low', 'medium', 'high']

/**
 * The start centres sit 86, 172 and 258 units above the resting centre,
 * so the heights are in the same 1 : 2 : 3 ratio as the blocks.
 */
export const STARTS: Record<StartId, { blocks: 1 | 2 | 3; centre: Point }> = {
  low: { blocks: 1, centre: { x: 363, y: 296 } },
  medium: { blocks: 2, centre: { x: 251, y: 210 } },
  high: { blocks: 3, centre: { x: 138, y: 124 } },
}

/** How far along the track the ball rolls for each block of stored energy. */
const TRACK_PER_BLOCK = 128
/** Acceleration down the ramp, in units per second squared. */
const RAMP_ACCEL = 300

export function stopCentre(start: StartId): Point {
  return { x: KINK.x + TRACK_PER_BLOCK * STARTS[start].blocks, y: KINK.y }
}

export function reachesFlag(start: StartId): boolean {
  return stopCentre(start).x + BALL_R >= FLAG_X - 2
}

export interface Run {
  start: StartId
  /** Seconds from release to rest. */
  duration: number
  /** Seconds from release to the foot of the ramp. */
  kinkTime: number
  /** The ball's centre at time t. Times outside the run are clamped. */
  centreAt(t: number): Point
  /** The ball's speed at time t, in units per second. */
  speedAt(t: number): number
  /** How far the ball has rolled along its path by time t. */
  distanceAt(t: number): number
}

export function simulateRun(start: StartId): Run {
  const from = STARTS[start].centre
  const stop = stopCentre(start)
  const slope = Math.hypot(KINK.x - from.x, KINK.y - from.y)
  const track = stop.x - KINK.x

  const kinkTime = Math.sqrt((2 * slope) / RAMP_ACCEL)
  const kinkSpeed = RAMP_ACCEL * kinkTime
  const trackTime = (2 * track) / kinkSpeed
  const trackDecel = kinkSpeed / trackTime
  const duration = kinkTime + trackTime

  const clamp = (t: number) => Math.min(duration, Math.max(0, t))

  return {
    start,
    duration,
    kinkTime,
    centreAt(time) {
      const t = clamp(time)
      if (t >= duration) return stop
      if (t <= kinkTime) {
        const along = (0.5 * RAMP_ACCEL * t * t) / slope
        return {
          x: from.x + (KINK.x - from.x) * along,
          y: from.y + (KINK.y - from.y) * along,
        }
      }
      const u = t - kinkTime
      return { x: KINK.x + kinkSpeed * u - 0.5 * trackDecel * u * u, y: KINK.y }
    },
    distanceAt(time) {
      const t = clamp(time)
      if (t <= kinkTime) return 0.5 * RAMP_ACCEL * t * t
      const u = t - kinkTime
      return slope + kinkSpeed * u - 0.5 * trackDecel * u * u
    },
    speedAt(time) {
      const t = clamp(time)
      if (t <= kinkTime) return RAMP_ACCEL * t
      return Math.max(0, kinkSpeed - trackDecel * (t - kinkTime))
    },
  }
}
