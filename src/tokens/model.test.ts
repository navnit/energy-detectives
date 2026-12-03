import { BALL_REST, CASE_PLAN, FAN_PLAN, MOST, SECONDS, ballHeight, bellShake, flowAt, swingAngle } from './model'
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

test('every plan ends with all ten landed, and the most where the model says', () => {
  for (const [id, plan] of Object.entries(CASE_PLAN)) {
    const end = flowAt(plan, SECONDS)
    expect(end.start).toBe(0)
    expect(end.flying).toEqual([])
    const most = (Object.entries(end.landed) as [string, number][]).sort((a, b) => b[1] - a[1])[0][0]
    expect(most).toBe(MOST[id as keyof typeof MOST])
  }
  expect(flowAt(FAN_PLAN.a, SECONDS).landed).toEqual({ kinetic: 7, thermal: 2, sound: 1 })
  expect(flowAt(FAN_PLAN.b, SECONDS).landed).toEqual({ kinetic: 4, thermal: 4, sound: 2 })
})

test('the swing, the bell and the ball each come to rest by the end', () => {
  expect(Math.abs(swingAngle(0))).toBeGreaterThan(0.3)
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
