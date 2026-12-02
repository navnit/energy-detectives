import { guideLine } from './dialogue'
import { initialRampState, rampReducer } from './state'
import type { RampAction, RampState } from './state'

const run = (actions: RampAction[], from: RampState = initialRampState()) => actions.reduce(rampReducer, from)
const say = (state: RampState, completedBefore = false) => guideLine(state, { completedBefore })

const roll = (start: 'low' | 'medium' | 'high'): RampAction[] => [
  { type: 'choose', start },
  { type: 'release' },
  { type: 'runEnded' },
]
const QUESTION = 'Where should the ball start so it rolls all the way to the flag?'

// Predict -----------------------------------------------------------------------------------

test('the first time, Predict asks the opening question', () => {
  expect(say(initialRampState())).toBe(QUESTION)
})

test.each([
  ['low', 'Low stopped short. Which start will you try next?'],
  ['medium', 'Medium stopped short. Which start will you try next?'],
  ['high', 'High reached the flag. Which start will you try next?'],
] as const)('back on Predict after trying %s, the guide says what happened and asks what is next', (start, line) => {
  expect(say(run([...roll(start), { type: 'tryAnother' }]))).toBe(line)
})

test('back on Predict with every start tried, the guide says so', () => {
  const s = run([...roll('low'), { type: 'tryAnother' }, ...roll('medium'), { type: 'tryAnother' }, ...roll('high'), { type: 'tryAnother' }])
  expect(say(s)).toBe('You have tried all three starts. Try one again, or look closer.')
})

test('picking a start that was already tried gets a line about it, and picking a new one clears it', () => {
  const back = run([...roll('medium'), { type: 'tryAnother' }])
  const again = rampReducer(back, { type: 'choose', start: 'medium' })
  expect(say(again)).toBe('You have tried Medium already. Let it go to watch it again, or pick another start.')
  expect(say(rampReducer(again, { type: 'choose', start: 'low' }))).toBe('Medium stopped short. Which start will you try next?')
})

test('a child who comes back another day is welcomed back', () => {
  expect(say(initialRampState({ tested: ['medium'] }))).toBe('Welcome back, detective. Pick a start and let the ball go.')
  expect(say(initialRampState({ tested: ['low', 'medium', 'high'] }))).toBe(
    'Welcome back, detective. You have tried every start. Look closer to see why they differ.',
  )
})

test('a child who closed the case before is told so', () => {
  expect(say(initialRampState({ tested: ['medium', 'high'] }), true)).toBe(
    'Welcome back, detective. You closed this case before. Can you do it again?',
  )
})

test('the welcome is said once: after the first roll of the visit the guide talks about that roll', () => {
  const s = run([...roll('low'), { type: 'tryAnother' }], initialRampState({ tested: ['medium'] }))
  expect(say(s)).toBe('Low stopped short. Which start will you try next?')
})

test('a brand new child is not welcomed back', () => {
  expect(say(initialRampState(), true)).toBe(QUESTION)
})

// Test --------------------------------------------------------------------------------------

test('while the ball rolls the guide says to watch; on a replay it asks where the ball slows', () => {
  const rolling = run([{ type: 'choose', start: 'medium' }, { type: 'release' }])
  expect(say(rolling)).toBe('Watch the ball.')
  const replay = run([...roll('medium'), { type: 'watchAgain' }])
  expect(say(replay)).toBe('Watch again. Where does the ball start to slow down?')
})

test.each([
  ['low', 'Low stopped in the same place again. Same start, same result.'],
  ['medium', 'Medium stopped in the same place again. Same start, same result.'],
  ['high', 'High reached the flag again. Same start, same result.'],
] as const)('rolling %s a second time gets a line about getting the same result', (start, line) => {
  expect(say(run([...roll(start), { type: 'tryAnother' }, ...roll(start)]))).toBe(line)
})

test('watching a replay to the end does not count as rolling it again', () => {
  const s = run([...roll('medium'), { type: 'watchAgain' }, { type: 'runEnded' }])
  expect(say(s)).toBe('The ball stopped before the flag. Try another start and see what changes.')
})

test('a first roll of a new start still gets the usual comparison', () => {
  const s = run([...roll('medium'), { type: 'tryAnother' }, ...roll('high')])
  expect(say(s)).toBe('Same ball, same track. High rolled further than Medium. Now try Low.')
})

// Look closer -------------------------------------------------------------------------------

test('with one start tried, the lens does not ask the child to compare starts', () => {
  const s = run([...roll('medium'), { type: 'goStep', step: 'lens' }])
  expect(say(s)).toBe('The glow is energy waiting in the ball. Follow the roll to see where it goes.')
})

test('with two starts tried, the lens asks the child to compare them', () => {
  const s = run([...roll('medium'), { type: 'tryAnother' }, ...roll('high'), { type: 'goStep', step: 'lens' }])
  expect(say(s)).toBe('The glow is energy waiting in the ball. Compare your starts, then follow the roll.')
})

test('coming back to the lens after a wrong answer in Explain is noticed', () => {
  const s = run([
    ...roll('medium'),
    { type: 'goStep', step: 'explain' },
    { type: 'placeTile', slot: 'top', tile: 'chemical' },
    { type: 'placeTile', slot: 'end', tile: 'thermal' },
    { type: 'checkStory' },
    { type: 'goStep', step: 'lens' },
  ])
  expect(say(s)).toBe('Good idea to look again. Go through the stops and read each label.')
  expect(say(rampReducer(s, { type: 'setMoment', moment: 'down' }))).toBe(
    'As the ball rolls lower, some stored energy turns into moving. Count the blocks: the same number as at the top.',
  )
})

// Explain -----------------------------------------------------------------------------------

const story = (top: 'chemical' | 'gravitational' | 'light', end: 'thermal' | 'light' | 'sound'): RampAction[] => [
  { type: 'placeTile', slot: 'top', tile: top },
  { type: 'placeTile', slot: 'end', tile: end },
  { type: 'checkStory' },
]
const atExplain = () => run([{ type: 'goStep', step: 'explain' }])

test('a second wrong tile in the same space gets a stronger hint than the first', () => {
  const first = run(story('chemical', 'thermal'), atExplain())
  expect(say(first)).toBe('That energy is stored, but not because of height. What made energy wait in the ball at the top?')
  const second = run(story('light', 'thermal'), first)
  expect(say(second)).toBe('Not that one either. The ball waited high up. Which energy is stored because of height?')
})

test('a second wrong tile at the end gets its own stronger hint', () => {
  const first = run(story('gravitational', 'light'), atExplain())
  const second = run([{ type: 'placeTile', slot: 'end', tile: 'chemical' }, { type: 'checkStory' }], first)
  expect(say(second)).toBe('Not that one either. Think of the warm track and the sound of the ball rolling.')
})

test('a wrong top and then a wrong end are each a first mistake in their own space', () => {
  const first = run(story('chemical', 'thermal'), atExplain())
  const second = run(story('gravitational', 'light'), first)
  expect(say(second)).toBe('Nothing lit up. Think about what the lens showed on the rough track.')
})

test('getting the story right first time and working it out after a mistake are praised differently', () => {
  expect(say(run(story('gravitational', 'thermal'), atExplain()))).toBe(
    'That is the story: stored energy at the top, movement on the way down, then warming and a little sound.',
  )
  const worked = run([...story('chemical', 'thermal'), ...story('gravitational', 'thermal')], atExplain())
  expect(say(worked)).toBe(
    'You worked it out. Stored energy at the top, movement on the way down, then warming and a little sound.',
  )
})

const atWhy = () => run([...story('gravitational', 'sound'), { type: 'nextPart' }], atExplain())
const answer = (a: 'heavier' | 'smoother' | 'more-stored'): RampAction[] => [{ type: 'chooseWhy', answer: a }, { type: 'checkWhy' }]

test('a second wrong answer to "why" rules out both and points at the start', () => {
  const first = run(answer('heavier'), atWhy())
  expect(say(first)).toBe('It was the same ball both times. What was different about the start?')
  expect(say(run(answer('smoother'), first))).toBe(
    'Same ball and same track, so it is not that. What did the higher start give the ball?',
  )
})

test('the right "why" is praised differently first time and after a mistake', () => {
  expect(say(run(answer('more-stored'), atWhy()))).toBe(
    'Yes. A higher start means more stored energy, so the ball can roll further.',
  )
  expect(say(run([...answer('heavier'), ...answer('more-stored')], atWhy()))).toBe(
    'Now you have it. A higher start means more stored energy, so the ball can roll further.',
  )
})

test('asking for a clue twice in the same place gets a clue that says more', () => {
  const once = rampReducer(atExplain(), { type: 'clue' })
  expect(say(once)).toBe('The ball was high up on the ramp.')
  expect(say(rampReducer(once, { type: 'clue' }))).toBe(
    'The energy stored because of height is called gravitational potential.',
  )
})

test('the second clue for the last space names the two things that fit', () => {
  const top = rampReducer(atExplain(), { type: 'placeTile', slot: 'top', tile: 'gravitational' })
  const once = rampReducer(top, { type: 'clue' })
  expect(say(once)).toBe('Remember the jiggling particles on the track.')
  expect(say(rampReducer(once, { type: 'clue' }))).toBe('The track got warmer and the ball made a sound. Put one or both of those there.')
})

test('the second "why" clue gives the block counts, but only to a child who has tested both starts', () => {
  const tested = run(
    [...roll('medium'), { type: 'tryAnother' }, ...roll('high'), { type: 'goStep', step: 'explain' }, ...story('gravitational', 'sound'), { type: 'nextPart' }],
  )
  const once = rampReducer(tested, { type: 'clue' })
  expect(say(once)).toBe('Count the blocks at the top for High and for Medium.')
  expect(say(rampReducer(once, { type: 'clue' }))).toBe('High had three blocks of stored energy. Medium had two.')
  const cold = rampReducer(rampReducer(atWhy(), { type: 'clue' }), { type: 'clue' })
  expect(say(cold)).toBe('Test the Medium start and the High start first. Then look closer and count their blocks.')
})

test('starting the activity again forgets all of it', () => {
  const used = run([...roll('medium'), { type: 'goStep', step: 'explain' }, ...story('chemical', 'thermal'), { type: 'clue' }])
  expect(say(rampReducer(used, { type: 'reset' }))).toBe(QUESTION)
})
