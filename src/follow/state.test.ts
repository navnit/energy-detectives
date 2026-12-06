import { COPY, followLine } from './copy'
import { CASE_ORDER, SOURCE } from './model'
import { caseOf, followReducer, initialFollowState } from './state'
import type { FollowAction, FollowState } from './state'

const run = (actions: FollowAction[], from: FollowState = initialFollowState()) => actions.reduce(followReducer, from)
const solveHere = (s: FollowState): FollowState => {
  const c = caseOf(s)
  const src = SOURCE[c]
  return run([{ type: 'play' }, { type: 'tap', side: src }, { type: 'tap', side: src === 'a' ? 'b' : 'a' }], s)
}

test('a case starts by asking the child to watch, then to draw the arrow', () => {
  let s = initialFollowState()
  expect(followLine(s)).toBe(COPY.intro('marbles'))
  s = run([{ type: 'tap', side: 'a' }], s)
  expect(followLine(s)).toBe(COPY.watchFirst)
  s = run([{ type: 'play' }], s)
  expect(followLine(s)).toBe(COPY.draw)
  s = run([{ type: 'tap', side: 'a' }], s)
  expect(followLine(s)).toBe(COPY.pickTo)
})

test('an arrow from the source to the receiver solves the case', () => {
  const s = run([{ type: 'play' }, { type: 'tap', side: 'a' }, { type: 'tap', side: 'b' }])
  expect(s.solved).toEqual(['marbles'])
  expect(followLine(s)).toBe(COPY.right('marbles'))
})

test('an arrow the wrong way round is marked and hinted; a second gets a fuller hint', () => {
  let s = run([{ type: 'play' }, { type: 'tap', side: 'b' }, { type: 'tap', side: 'a' }])
  expect(s.wrongArrow).toEqual({ from: 'b', to: 'a' })
  expect(followLine(s)).toBe(COPY.hint('marbles'))
  s = run([{ type: 'tap', side: 'b' }, { type: 'tap', side: 'a' }], s)
  expect(followLine(s)).toBe(COPY.hintMore)
  expect(s.wrongChecks).toBe(2)
})

test('tapping the same thing twice takes the start of the arrow back', () => {
  expect(run([{ type: 'play' }, { type: 'tap', side: 'a' }, { type: 'tap', side: 'a' }]).from).toBeNull()
})

test('the reversed spoon goes the other way: the warmer one is the source', () => {
  // The direction depends on which is warmer, not on which is the water.
  expect(SOURCE.spoon).toBe('a')
  expect(SOURCE.spoonBack).toBe('b')
})

test('Next case moves on only once the case is solved, then into the next step', () => {
  let s = run([{ type: 'nextCase' }])
  expect(caseOf(s)).toBe('marbles')
  s = run([{ type: 'nextCase' }], solveHere(s))
  expect(caseOf(s)).toBe('kick')
  s = run([{ type: 'nextCase' }], solveHere(s))
  expect(s.step).toBe('heating')
  expect(caseOf(s)).toBe('spoon')
})

test('all seven solved closes the case', () => {
  let s = initialFollowState()
  for (let i = 0; i < CASE_ORDER.length; i++) {
    s = solveHere(s)
    if (i < CASE_ORDER.length - 1) s = run([{ type: 'nextCase' }], s)
  }
  expect(s.completed).toBe(true)
  expect(followLine({ ...s, message: null })).toBe(COPY.doneLine)
})

test('a returning child opens on the first case still to do', () => {
  const s = initialFollowState({ solved: ['marbles', 'kick', 'spoon'] })
  expect(s.step).toBe('heating')
  expect(caseOf(s)).toBe('spoonBack')
  expect(followLine(s)).toBe(COPY.welcomeBack)
})

test('finishing step 4 first wraps Next to the remaining open step, and finishing out of order closes the case', () => {
  let s = run([{ type: 'goStep', step: 'new' }])
  s = solveHere(s)
  expect(s.completed).toBe(false)
  // Next must lead to the first unsolved step rather than leaving a dead end.
  s = run([{ type: 'nextCase' }], s)
  expect(s.step).toBe('moving')
  // Solving the final remaining case on an earlier step still says Case closed.
  const almost = initialFollowState({ solved: ['kick', 'spoon', 'spoonBack', 'torch', 'bell', 'sun'] })
  const closed = solveHere(almost)
  expect(closed.step).toBe('moving')
  expect(closed.completed).toBe(true)
  expect(followLine({ ...closed, message: null })).toBe(COPY.doneLine)
})
