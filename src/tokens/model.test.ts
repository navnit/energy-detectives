import { BALL_REST, CASE_PLAN, FAN_PLAN, SECONDS, ballHeight, bellShake, flowAt, swingAngle } from './model'
import type { Plan } from './model'

const count = (plan: Plan, t: number) => {
  const now = flowAt(plan, t)
  return now.start + now.flying.length + Object.values(now.landed).reduce((a, b) => a + b, 0)
}

// Conservation: tokens only move between boxes, so every case and every fan has ten at every moment.
test('there are ten tokens at every moment, in every plan', () => {
  const plans = [...Object.values(CASE_PLAN), ...Object.values(FAN_PLAN)]
  for (const plan of plans) for (let t = 0; t <= SECONDS + 0.01; t += 0.05) expect(count(plan, t)).toBe(10)
})

test('every plan ends with all ten landed, in warming and sound only', () => {
  for (const plan of Object.values(CASE_PLAN)) {
    const end = flowAt(plan, SECONDS)
    expect(end.start).toBe(0)
    expect(end.flying).toEqual([])
    expect(end.landed.kinetic).toBe(0)
    expect(end.landed.thermal).toBeGreaterThan(0)
    expect(end.landed.sound).toBeGreaterThan(0)
  }
  expect(flowAt(FAN_PLAN.a, SECONDS).landed).toEqual({ kinetic: 7, thermal: 2, sound: 1 })
  expect(flowAt(FAN_PLAN.b, SECONDS).landed).toEqual({ kinetic: 4, thermal: 4, sound: 2 })
})

// The tokens start in Moving, so each thing starts moving, not held up high and still,
// which would be stored energy, as the Ramp taught.
test('the swing and the ball start moving through the bottom, not held up high', () => {
  expect(swingAngle(0)).toBeCloseTo(0, 5)
  expect(Math.abs(swingAngle(0.5))).toBeGreaterThan(0.25)
  expect(ballHeight(0)).toBe(0)
  expect(ballHeight(0.2)).toBeGreaterThan(40)
})

test('the swing, the bell and the ball each come to rest by the end', () => {
  expect(swingAngle(SECONDS)).toBeCloseTo(0, 5)
  expect(bellShake(SECONDS)).toBeCloseTo(0, 5)
  expect(ballHeight(SECONDS)).toBe(BALL_REST)
})

test('each bounce of the ball is lower than the one before', () => {
  const peaks: number[] = []
  let prev = ballHeight(0)
  let rising = false
  for (let t = 0.01; t < SECONDS; t += 0.01) {
    const h = ballHeight(t)
    if (rising && h < prev) peaks.push(prev)
    rising = h > prev
    prev = h
  }
  expect(peaks.length).toBeGreaterThan(3)
  for (let i = 1; i < peaks.length; i++) expect(peaks[i]).toBeLessThan(peaks[i - 1])
})
