import { clueFor, storyFeedback, whyFeedback } from './explain'
import { initialRampState, rampReducer } from './state'
import type { TileId } from './state'

test('gravitational then thermal is right', () => {
  expect(storyFeedback('gravitational', ['thermal'])).toEqual({
    right: true,
    slot: null,
    tile: null,
    text: 'That is the story: stored energy at the top, movement on the way down, then warming and a little sound.',
  })
})

test('gravitational then sound is right', () => {
  expect(storyFeedback('gravitational', ['sound']).right).toBe(true)
})

test.each<[TileId | null, TileId | null, string]>([
  [null, 'thermal', 'Fill both empty spaces first.'],
  ['elastic', null, 'Fill both empty spaces first.'],
  ['chemical', 'thermal', 'That energy is stored, but not because of height. What made energy wait in the ball at the top?'],
  ['elastic', 'sound', 'That energy is stored, but not because of height. What made energy wait in the ball at the top?'],
  ['light', 'thermal', 'At the top the ball is not moving yet. Look for a stored energy.'],
  ['sound', 'thermal', 'At the top the ball is not moving yet. Look for a stored energy.'],
  ['gravitational', 'chemical', 'Stored energy is waiting. At the end something was happening. What was it?'],
  ['gravitational', 'elastic', 'Stored energy is waiting. At the end something was happening. What was it?'],
  ['gravitational', 'light', 'Nothing lit up. Think about what the lens showed on the rough track.'],
])('story %s / %s', (top, end, text) => {
  expect(storyFeedback(top, end === null ? [] : [end])).toMatchObject({
    right: false,
    text,
  })
})

test('warming and sound together are right, and either alone is right too', () => {
  expect(storyFeedback('gravitational', ['thermal', 'sound']).right).toBe(true)
  expect(storyFeedback('gravitational', ['sound', 'thermal']).right).toBe(true)
})

test('one wrong tile among right ones is the tile to change', () => {
  expect(storyFeedback('gravitational', ['thermal', 'light'])).toEqual({
    right: false,
    slot: 'end',
    tile: 'light',
    text: 'Nothing lit up. Think about what the lens showed on the rough track.',
  })
  expect(storyFeedback('chemical', ['thermal'])).toMatchObject({
    slot: 'top',
    tile: 'chemical',
  })
})

test('a wrong top is reported before a wrong end', () => {
  expect(storyFeedback('thermal', ['light']).text).toBe(
    'At the top the ball is not moving yet. Look for a stored energy.',
  )
})

test.each([
  ['heavier', 'It was the same ball both times. What was different about the start?'],
  ['smoother', 'It was the same track both times. What was different about the start?'],
] as const)('why %s', (answer, text) => {
  expect(whyFeedback(answer)).toEqual({ right: false, text })
})

test('more-stored is right', () => {
  expect(whyFeedback('more-stored')).toEqual({
    right: true,
    text: 'Yes. A higher start means more stored energy, so the ball can roll further.',
  })
})

test('clue points at height until the top is right, then at the particles, then at the blocks in part 2', () => {
  let s = rampReducer(initialRampState(), { type: 'goStep', step: 'explain' })
  expect(clueFor(s)).toBe('The ball was high up on the ramp.')
  s = rampReducer(s, { type: 'placeTile', slot: 'top', tile: 'gravitational' })
  expect(clueFor(s)).toBe('Remember the jiggling particles on the track.')
  s = rampReducer(s, { type: 'placeTile', slot: 'end', tile: 'sound' })
  s = rampReducer(s, { type: 'checkStory' })
  s = rampReducer(s, { type: 'nextPart' })
  expect(clueFor({ ...s, tested: ['medium', 'high'] })).toBe('Count the blocks at the top for High and for Medium.')
})

test('the part 2 clue sends a child who has not tested both starts to test them first', () => {
  // Otherwise the clue leads to a lens that says "test it to see".
  const cold = { ...initialRampState(), explainPart: 'why' as const }
  const text = 'Test the Medium start and the High start first. Then look closer and count their blocks.'
  expect(clueFor(cold)).toBe(text)
  expect(clueFor({ ...cold, tested: ['low', 'high'] })).toBe(text)
})

test.each<[TileId | null, TileId | null, 'top' | 'end' | null]>([
  ['chemical', 'thermal', 'top'],
  ['light', 'chemical', 'top'],
  ['gravitational', 'light', 'end'],
  ['gravitational', 'elastic', 'end'],
  [null, 'thermal', null],
  ['gravitational', 'sound', null],
])('story %s / %s points at the %s space', (top, end, slot) => {
  expect(storyFeedback(top, end === null ? [] : [end]).slot).toBe(slot)
})
