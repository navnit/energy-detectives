import { FLAG_X, BALL_R, KINK, START_ORDER, STARTS, reachesFlag, simulateRun, stopCentre } from './model'
import type { StartId } from './model'

test.each([
  ['low', 604],
  ['medium', 732],
  ['high', 860],
] as const)('%s stops at x=%i', (s, x) => {
  expect(stopCentre(s)).toEqual({ x, y: 382 })
})

test('only High reaches the flag', () => {
  expect(START_ORDER.map(reachesFlag)).toEqual([false, false, true])
})

test('the High ball stops touching the flag pole, not past it', () => {
  expect(stopCentre('high').x + BALL_R).toBeLessThanOrEqual(FLAG_X)
  expect(stopCentre('high').x + BALL_R).toBeGreaterThan(FLAG_X - 5)
})

test('start heights are in the ratio 1 : 2 : 3, matching the blocks', () => {
  const h = (s: StartId) => KINK.y - STARTS[s].centre.y
  expect(h('medium') / h('low')).toBeCloseTo(2, 1)
  expect(h('high') / h('low')).toBeCloseTo(3, 1)
  expect(START_ORDER.map((s) => STARTS[s].blocks)).toEqual([1, 2, 3])
})

test.each(START_ORDER)('%s run starts at its start centre and ends at its stop centre', (s) => {
  const run = simulateRun(s)
  expect(run.centreAt(0)).toEqual(STARTS[s].centre)
  expect(run.centreAt(run.duration).x).toBeCloseTo(stopCentre(s).x, 3)
  expect(run.centreAt(run.duration).y).toBeCloseTo(382, 3)
})

test.each(START_ORDER)('%s passes through the kink at kinkTime', (s) => {
  const run = simulateRun(s)
  expect(run.centreAt(run.kinkTime).x).toBeCloseTo(476, 1)
  expect(run.centreAt(run.kinkTime).y).toBeCloseTo(382, 1)
})

test.each(START_ORDER)('%s never moves backwards and never dips below the track', (s) => {
  const run = simulateRun(s)
  let lastX = -Infinity
  for (let i = 0; i <= 200; i++) {
    const p = run.centreAt((run.duration * i) / 200)
    expect(p.x).toBeGreaterThanOrEqual(lastX - 1e-6)
    expect(p.y).toBeLessThanOrEqual(382 + 1e-6)
    lastX = p.x
  }
})

test('speed is zero at both ends and continuous at the kink', () => {
  const run = simulateRun('high')
  expect(run.speedAt(0)).toBe(0)
  expect(run.speedAt(run.duration)).toBeCloseTo(0, 3)
  expect(run.speedAt(run.kinkTime - 0.0005)).toBeCloseTo(run.speedAt(run.kinkTime + 0.0005), 0)
})

test('durations', () => {
  expect(simulateRun('low').duration).toBeCloseTo(1.85, 1)
  expect(simulateRun('medium').duration).toBeCloseTo(2.62, 1)
  expect(simulateRun('high').duration).toBeCloseTo(3.2, 1)
})

test('time outside the run is clamped', () => {
  const run = simulateRun('medium')
  expect(run.centreAt(-5)).toEqual(run.centreAt(0))
  expect(run.centreAt(99)).toEqual(run.centreAt(run.duration))
  expect(run.speedAt(-5)).toBe(0)
})

test.each(START_ORDER)('%s distance travelled grows from zero to slope plus track', (s) => {
  const run = simulateRun(s)
  const slope = Math.hypot(KINK.x - STARTS[s].centre.x, KINK.y - STARTS[s].centre.y)
  expect(run.distanceAt(0)).toBe(0)
  expect(run.distanceAt(run.kinkTime)).toBeCloseTo(slope, 3)
  expect(run.distanceAt(run.duration)).toBeCloseTo(slope + stopCentre(s).x - KINK.x, 3)
})
