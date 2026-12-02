import { BLOCKS, BOX, CAR_W, LAUNCH_X, SQUASH_ORDER, carAt, launchDuration, resultOf, stopX } from './model'

test('a little stops short of the mat, more stops on it, a lot goes past', () => {
  // The most is not always best: the target asks for just enough.
  expect(SQUASH_ORDER.map(resultOf)).toEqual(['short', 'in', 'far'])
  expect(stopX('more')).toBeGreaterThanOrEqual(BOX.from)
  expect(stopX('more') + CAR_W).toBeLessThanOrEqual(BOX.to)
})

test('distance rolled is in the ratio 1 : 2 : 3, like the blocks of stored energy', () => {
  const rolled = SQUASH_ORDER.map((s) => stopX(s) - LAUNCH_X)
  expect(rolled.map((d) => d / rolled[0])).toEqual(SQUASH_ORDER.map((s) => BLOCKS[s]))
})

test('the car starts at the spring, slows steadily, and rests where it stops', () => {
  for (const s of SQUASH_ORDER) {
    expect(carAt(s, 0)).toBe(LAUNCH_X)
    expect(carAt(s, launchDuration(s))).toBeCloseTo(stopX(s))
    expect(carAt(s, launchDuration(s) + 5)).toBeCloseTo(stopX(s))
    const half = carAt(s, launchDuration(s) / 2) - LAUNCH_X
    expect(half).toBeCloseTo(0.75 * (stopX(s) - LAUNCH_X))
  }
})

test('every launch is over within about two and a half seconds', () => {
  for (const s of SQUASH_ORDER) expect(launchDuration(s)).toBeLessThan(2.5)
})
