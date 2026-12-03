import { DISTANCE, START_X, TOKENS, carAt, rollTime, tokensAt, totalTime } from './model'

// The same push on both floors: the carpet stops the car sooner, in less time.
test('the car slows steadily and stops sooner on the carpet', () => {
  expect(carAt('smooth', 0)).toBe(START_X)
  expect(carAt('smooth', rollTime('smooth'))).toBe(START_X + DISTANCE.smooth)
  expect(carAt('carpet', rollTime('carpet'))).toBe(START_X + DISTANCE.carpet)
  expect(rollTime('carpet')).toBeLessThan(rollTime('smooth'))
  // Slowing down: it covers more ground in the first half of its time than in the second.
  const half = carAt('smooth', rollTime('smooth') / 2) - START_X
  expect(half).toBeGreaterThan(DISTANCE.smooth / 2)
})

test('the whole roll, tokens included, stays under five seconds', () => {
  expect(totalTime('smooth')).toBeLessThan(5)
})

// Conservation: tokens only ever move between boxes, so there are always ten.
test('there are ten tokens at every moment', () => {
  for (const floor of ['smooth', 'carpet'] as const) {
    for (let t = 0; t <= totalTime(floor); t += 0.05) {
      const at = tokensAt(floor, t)
      expect(at.kinetic + at.thermal + at.sound + at.flying.length).toBe(TOKENS)
    }
  }
})

test('all ten start in Moving and end as eight in Warming and two in Sound', () => {
  expect(tokensAt('smooth', 0)).toMatchObject({ kinetic: 10, thermal: 0, sound: 0, flying: [] })
  expect(tokensAt('smooth', totalTime('smooth'))).toMatchObject({ kinetic: 0, thermal: 8, sound: 2, flying: [] })
  expect(tokensAt('carpet', totalTime('carpet'))).toMatchObject({ kinetic: 0, thermal: 8, sound: 2, flying: [] })
})

test('while the car still moves, some tokens are still in Moving', () => {
  const t = rollTime('smooth') * 0.9
  expect(tokensAt('smooth', t).kinetic).toBeGreaterThan(0)
})
