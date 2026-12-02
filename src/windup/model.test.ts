import { PER_TURN, ROBOT_W, START_X, TURN_OPTIONS, markX, robotAt, walkDuration } from './model'

test('more turns, further: one, two and three turns walk in the ratio 1 : 2 : 3', () => {
  const walked = TURN_OPTIONS.map((n) => robotAt(n, 99) - START_X)
  expect(walked).toEqual([PER_TURN, 2 * PER_TURN, 3 * PER_TURN])
  for (const n of TURN_OPTIONS) expect(robotAt(n, 99) + ROBOT_W).toBe(markX(n))
})

test('it walks steadily from the start and rests where it stops', () => {
  expect(robotAt(2, 0)).toBe(START_X)
  expect(robotAt(2, walkDuration(2) / 2)).toBeCloseTo(START_X + PER_TURN)
})

test('the longest walk is over in under five seconds', () => {
  expect(walkDuration(3)).toBeLessThan(5)
})

test('three turns still fit on the table', () => {
  expect(markX(3)).toBeLessThan(1010)
})
