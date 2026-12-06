import { testGuide } from './copy'
import { initialRampState, rampReducer } from './state'
import type { RampAction, RampState, Step } from './state'

const s0 = initialRampState()
const run = (actions: RampAction[], from: RampState = s0) => actions.reduce(rampReducer, from)

const testedMedium: RampAction[] = [{ type: 'choose', start: 'medium' }, { type: 'release' }, { type: 'runEnded' }]
const testedMediumThenHigh: RampAction[] = [
  ...testedMedium,
  { type: 'tryAnother' },
  { type: 'choose', start: 'high' },
  { type: 'release' },
  { type: 'runEnded' },
]
const storyRight: RampAction[] = [
  { type: 'goStep', step: 'explain' },
  { type: 'placeTile', slot: 'top', tile: 'gravitational' },
  { type: 'placeTile', slot: 'end', tile: 'thermal' },
  { type: 'checkStory' },
]

test('starts on Predict with nothing chosen, tested or held', () => {
  expect(s0).toMatchObject({ step: 'predict', chosen: null, running: false, tested: [], hold: false, completed: false })
})

test('release does nothing until a start is chosen', () => {
  expect(run([{ type: 'release' }])).toBe(s0)
})

test('release does nothing while on hold', () => {
  const held = run([{ type: 'choose', start: 'medium' }], initialRampState({ hold: true }))
  expect(rampReducer(held, { type: 'release' })).toBe(held)
})

test('release moves to Test and starts the roll', () => {
  const s = run([{ type: 'choose', start: 'medium' }, { type: 'release' }])
  expect(s).toMatchObject({ step: 'test', running: true, lastRun: 'medium' })
})

test('a second release while rolling is ignored', () => {
  const rolling = run([{ type: 'choose', start: 'medium' }, { type: 'release' }])
  expect(rampReducer(rolling, { type: 'release' })).toBe(rolling)
})

test('runEnded records the start once', () => {
  const s = run([...testedMedium, { type: 'watchAgain' }, { type: 'runEnded' }])
  expect(s.tested).toEqual(['medium'])
  expect(s.running).toBe(false)
})

test('runEnded with no roll in progress changes nothing', () => {
  expect(rampReducer(s0, { type: 'runEnded' })).toBe(s0)
})

test('tested keeps the order starts were first tried in', () => {
  expect(run(testedMediumThenHigh).tested).toEqual(['medium', 'high'])
})

test('watchAgain replays the last run', () => {
  expect(run([...testedMedium, { type: 'watchAgain' }])).toMatchObject({ running: true, lastRun: 'medium', step: 'test' })
})

test('watchAgain is ignored while rolling and before any run', () => {
  const rolling = run([{ type: 'choose', start: 'medium' }, { type: 'release' }])
  expect(rampReducer(rolling, { type: 'watchAgain' })).toBe(rolling)
  expect(rampReducer(s0, { type: 'watchAgain' })).toBe(s0)
})

test('tryAnother returns to Predict with no start chosen', () => {
  expect(run([...testedMedium, { type: 'tryAnother' }])).toMatchObject({ step: 'predict', chosen: null, running: false })
})

test('leaving Test mid-roll cancels the roll and records nothing', () => {
  const s = run([{ type: 'choose', start: 'medium' }, { type: 'release' }, { type: 'goStep', step: 'lens' }])
  expect(s).toMatchObject({ step: 'lens', running: false, tested: [] })
  expect(rampReducer(s, { type: 'runEnded' }).tested).toEqual([])
})

test('tryAnother mid-roll cancels the roll and records nothing', () => {
  const s = run([{ type: 'choose', start: 'medium' }, { type: 'release' }, { type: 'tryAnother' }])
  expect(s).toMatchObject({ step: 'predict', running: false, tested: [] })
})

test.each(['predict', 'test', 'lens', 'explain'] as Step[])('%s can be opened from a fresh state', (step) => {
  expect(rampReducer(s0, { type: 'goStep', step }).step).toBe(step)
})

test('with nothing tested, only the first lens moment can be selected', () => {
  const s = run([{ type: 'goStep', step: 'lens' }, { type: 'setMoment', moment: 'track' }])
  expect(s.moment).toBe('top')
})

test('with a start tested, any lens moment can be selected', () => {
  const s = run([...testedMedium, { type: 'goStep', step: 'lens' }, { type: 'setMoment', moment: 'stopped' }])
  expect(s.moment).toBe('stopped')
})

test('opening the lens starts at the top moment', () => {
  const s = run([
    ...testedMedium,
    { type: 'goStep', step: 'lens' },
    { type: 'setMoment', moment: 'track' },
    { type: 'goStep', step: 'test' },
    { type: 'goStep', step: 'lens' },
  ])
  expect(s.moment).toBe('top')
})

test('placing a tile fills the slot and clears the last check', () => {
  const wrong = run([
    { type: 'placeTile', slot: 'top', tile: 'chemical' },
    { type: 'placeTile', slot: 'end', tile: 'thermal' },
    { type: 'checkStory' },
  ])
  expect(wrong.story.checked).toBe('wrong')
  const s = rampReducer(wrong, { type: 'placeTile', slot: 'top', tile: 'gravitational' })
  expect(s.story).toEqual({
    top: 'gravitational',
    end: ['thermal'],
    checked: 'none',
  })
  expect(s.message).toBeNull()
})

test('a tile moved to the other space leaves the first space empty', () => {
  const s = run([
    { type: 'placeTile', slot: 'top', tile: 'thermal' },
    { type: 'placeTile', slot: 'end', tile: 'thermal' },
  ])
  expect(s.story).toMatchObject({ top: null, end: ['thermal'] })
})

test('clearSlot empties the slot', () => {
  const s = run([{ type: 'placeTile', slot: 'top', tile: 'chemical' }, { type: 'clearSlot', slot: 'top' }])
  expect(s.story.top).toBeNull()
})

test('checkStory with a wrong answer counts a wrong check and sets the message', () => {
  const s = run([
    { type: 'placeTile', slot: 'top', tile: 'chemical' },
    { type: 'placeTile', slot: 'end', tile: 'thermal' },
    { type: 'checkStory' },
  ])
  expect(s.wrongChecks).toBe(1)
  expect(s.story.checked).toBe('wrong')
  expect(s.message).toBe('That energy is stored, but not because of height. What made energy wait in the ball at the top?')
})

test('checkStory with an empty space asks for both and does not count as wrong', () => {
  const s = run([{ type: 'placeTile', slot: 'top', tile: 'gravitational' }, { type: 'checkStory' }])
  expect(s.message).toBe('Fill both empty spaces first.')
  expect(s.wrongChecks).toBe(0)
  expect(s.story.checked).toBe('none')
})

test('checkStory with the right answer marks it right, and nextPart moves to why', () => {
  const right = run(storyRight)
  expect(right.story.checked).toBe('right')
  expect(right.explainPart).toBe('story')
  expect(rampReducer(right, { type: 'nextPart' })).toMatchObject({ explainPart: 'why', message: null })
})

test('nextPart is ignored until the story is right', () => {
  const s = run([{ type: 'goStep', step: 'explain' }])
  expect(rampReducer(s, { type: 'nextPart' })).toBe(s)
})

test('checkWhy wrong counts a wrong check and does not complete', () => {
  const s = run([...storyRight, { type: 'nextPart' }, { type: 'chooseWhy', answer: 'heavier' }, { type: 'checkWhy' }])
  expect(s).toMatchObject({ completed: false, wrongChecks: 1 })
  expect(s.why.checked).toBe('wrong')
  expect(s.message).toBe('It was the same ball both times. What was different about the start?')
})

test('checkWhy right completes the activity once all three starts have been tested', () => {
  const s = run([...storyRight, { type: 'nextPart' }, { type: 'chooseWhy', answer: 'more-stored' }, { type: 'checkWhy' }], initialRampState({ tested: ['low', 'medium', 'high'] }))
  expect(s.completed).toBe(true)
  expect(s.why.checked).toBe('right')
  expect(s.message).toBe('Yes. A higher start means more stored energy, so the ball can roll further.')
})

test('checkWhy with no answer chosen changes nothing', () => {
  const s = run([...storyRight, { type: 'nextPart' }])
  expect(rampReducer(s, { type: 'checkWhy' })).toBe(s)
})

test('clue sets usedClue and the message', () => {
  const s = run([{ type: 'goStep', step: 'explain' }, { type: 'clue' }])
  expect(s.usedClue).toBe(true)
  expect(s.message).toBe('The ball was high up on the ramp.')
})

test('changing step clears the message', () => {
  const s = run([{ type: 'goStep', step: 'explain' }, { type: 'clue' }, { type: 'goStep', step: 'lens' }])
  expect(s.message).toBeNull()
})

test('setHold turns the hold on and off', () => {
  expect(rampReducer(s0, { type: 'setHold', hold: true }).hold).toBe(true)
})

test('reset returns to the initial state but keeps hold', () => {
  const s = run([...testedMediumThenHigh, ...storyRight], initialRampState({ hold: true }))
  expect(rampReducer(s, { type: 'reset' })).toEqual(initialRampState({ hold: true }))
})

test('initial state can start from saved tries', () => {
  expect(initialRampState({ tested: ['high'] }).tested).toEqual(['high'])
})

test('testGuide for one short try', () => {
  expect(testGuide(['medium'], 'medium')).toBe('The ball stopped before the flag. Try another start and see what changes.')
})

test('testGuide for one try that reached the flag', () => {
  expect(testGuide(['high'], 'high')).toBe('The ball reached the flag. Try another start and see what changes.')
})

test('with one start still untried, testGuide compares the two tried and points at the last one', () => {
  // It must not send the child to the lens while there is still a start to try.
  expect(testGuide(['medium', 'high'], 'high')).toBe('Same ball, same track. High rolled further than Medium. Now try Low.')
  expect(testGuide(['high', 'low'], 'low')).toBe('Same ball, same track. High rolled further than Low. Now try Medium.')
  expect(testGuide(['low', 'medium'], 'medium')).toBe('Same ball, same track. Medium rolled further than Low. Now try High.')
})

test('once all three starts are tried, testGuide sends the child to look closer', () => {
  expect(testGuide(['medium', 'high', 'low'], 'low')).toBe(
    'Same ball, same track. High rolled further than Low. Look closer to find out why.',
  )
})

test('testGuide after re-watching an earlier start compares it with the newest other start', () => {
  expect(testGuide(['medium', 'high', 'low'], 'medium')).toBe(
    'Same ball, same track. Medium rolled further than Low. Look closer to find out why.',
  )
})

test('cancelling a roll falls back to the last finished run', () => {
  const s = run([
    ...testedMedium,
    { type: 'tryAnother' },
    { type: 'choose', start: 'high' },
    { type: 'release' },
    { type: 'goStep', step: 'predict' },
  ])
  expect(s.lastRun).toBe('medium')
  expect(run([{ type: 'choose', start: 'low' }, { type: 'release' }, { type: 'tryAnother' }]).lastRun).toBeNull()
})

test('saved tries make the most recent one the last run', () => {
  expect(initialRampState({ tested: ['high', 'low'] }).lastRun).toBe('low')
})

// The last space holds more than one tile: the ball's energy went into warming and sound.

const topRight: RampAction = {
  type: 'placeTile',
  slot: 'top',
  tile: 'gravitational',
}
const toEnd = (tile: 'chemical' | 'elastic' | 'thermal' | 'sound' | 'light'): RampAction => ({
  type: 'placeTile',
  slot: 'end',
  tile,
})

test('the last space holds more than one tile, in the order they were put there', () => {
  expect(run([topRight, toEnd('thermal'), toEnd('sound')]).story.end).toEqual(['thermal', 'sound'])
})

test('a tile already in the last space is not put there twice', () => {
  expect(run([toEnd('thermal'), toEnd('thermal')]).story.end).toEqual(['thermal'])
})

test('the last space holds three tiles at most', () => {
  const full = run([toEnd('thermal'), toEnd('sound'), toEnd('light')])
  expect(full.story.end).toEqual(['thermal', 'sound', 'light'])
  expect(rampReducer(full, toEnd('chemical'))).toBe(full)
})

test('takeOut removes a tile from whichever space holds it', () => {
  const s = run([topRight, toEnd('thermal'), toEnd('sound')])
  expect(rampReducer(s, { type: 'takeOut', tile: 'thermal' }).story).toMatchObject({
    top: 'gravitational',
    end: ['sound'],
  })
  expect(rampReducer(s, { type: 'takeOut', tile: 'gravitational' }).story).toMatchObject({
    top: null,
    end: ['thermal', 'sound'],
  })
})

test('after a wrong Check, a tile put in the last space takes the place of the one marked wrong', () => {
  const wrong = run([topRight, toEnd('thermal'), toEnd('light'), { type: 'checkStory' }])
  expect(wrong.story.checked).toBe('wrong')
  expect(rampReducer(wrong, toEnd('sound')).story.end).toEqual(['thermal', 'sound'])
})

test('warming and sound together in the last space is right', () => {
  const s = run([topRight, toEnd('thermal'), toEnd('sound'), { type: 'checkStory' }])
  expect(s.story.checked).toBe('right')
})

// Answering Explain from a lesson link is not the same as doing the experiment.
test('checkWhy right before every start is tested leaves the case open, then finishing the starts closes it', () => {
  let s = run([...storyRight, { type: 'nextPart' }, { type: 'chooseWhy', answer: 'more-stored' }, { type: 'checkWhy' }], initialRampState({ tested: ['medium'] }))
  expect(s.why.checked).toBe('right')
  expect(s.completed).toBe(false)
  // Testing the remaining starts afterwards closes the case without needing to re-answer Explain.
  s = run(
    [
      { type: 'goStep', step: 'predict' },
      { type: 'choose', start: 'low' },
      { type: 'release' },
      { type: 'runEnded' },
      { type: 'goStep', step: 'predict' },
      { type: 'choose', start: 'high' },
      { type: 'release' },
      { type: 'runEnded' },
    ],
    s,
  )
  expect(s.completed).toBe(true)
})
