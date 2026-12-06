import { COPY, carLine } from './copy'
import { carReducer, initialCarState } from './state'
import type { CarAction, CarState } from './state'

const run = (actions: CarAction[], from: CarState = initialCarState()) => actions.reduce(carReducer, from)
const roll: CarAction[] = [{ type: 'push' }, { type: 'rollEnded' }]

test('step 1: clues can be checked only once the car has rolled and stopped', () => {
  let s = run([{ type: 'check', clue: 'wheels' }])
  expect(s.found).toEqual([])
  expect(carLine(s)).toBe(COPY.roll.ask)
  s = run([...roll, { type: 'check', clue: 'wheels' }], s)
  expect(s.found).toEqual(['wheels'])
  expect(carLine(s)).toBe(COPY.roll.clue('wheels'))
})

test('step 2: the token questions wait for the push, and a wrong count gets a hint', () => {
  let s = run([{ type: 'goStep', step: 'tokens' }, { type: 'answer', question: 'moving', answer: 'n0' }])
  expect(s.answered).toEqual([])
  s = run([...roll, { type: 'answer', question: 'moving', answer: 'n10' }], s)
  expect(carLine(s)).toBe(COPY.explain.hint('moving', 'n10'))
  s = run([{ type: 'answer', question: 'moving', answer: 'n0' }, { type: 'answer', question: 'total', answer: 'n10' }], s)
  expect(s.answered).toEqual(['moving', 'total'])
  expect(carLine(s)).toBe(COPY.explain.right('total'))
})

test('step 2: the second question waits for the first', () => {
  const s = run([{ type: 'goStep', step: 'tokens' }, ...roll, { type: 'answer', question: 'total', answer: 'n10' }])
  expect(s.answered).toEqual([])
})

test('step 3: a guess first, then both cars, then what was noticed, then why', () => {
  let s = run([{ type: 'goStep', step: 'floors' }, { type: 'push' }])
  expect(s.running).toBe(false)
  s = run([{ type: 'guess', guess: 'smooth' }, ...roll], s)
  // The guide does not say what happened: the child says what they noticed first.
  expect(carLine(s)).toBe(COPY.floors.bothStopped)
  s = run([{ type: 'answer', question: 'why', answer: 'rubs' }], s)
  expect(s.answered).toEqual([])
  s = run([{ type: 'answer', question: 'stopped', answer: 'onSmooth' }], s)
  expect(carLine(s)).toBe(COPY.explain.hint('stopped', 'onSmooth'))
  s = run([{ type: 'answer', question: 'stopped', answer: 'onCarpet' }], s)
  expect(carLine(s)).toBe(COPY.explain.right('stopped'))
  s = run([{ type: 'answer', question: 'why', answer: 'weaker' }], s)
  expect(carLine(s)).toBe(COPY.explain.hint('why', 'weaker'))
  s = run([{ type: 'answer', question: 'why', answer: 'rubs' }], s)
  expect(carLine(s)).toBe(COPY.explain.right('why'))
})

test('the why question waits until the cars have been pushed and what happened has been said', () => {
  const s = run([{ type: 'goStep', step: 'floors' }, { type: 'guess', guess: 'carpet' }, { type: 'answer', question: 'stopped', answer: 'onCarpet' }])
  expect(s.answered).toEqual([])
})

test('step 4: the case closes only once the tokens are counted too', () => {
  const explain: CarAction[] = [
    { type: 'goStep', step: 'explain' },
    { type: 'answer', question: 'less', answer: 'kinetic' },
    { type: 'nextQuestion' },
    { type: 'answer', question: 'most', answer: 'warmSound' },
    { type: 'nextQuestion' },
    { type: 'answer', question: 'claim', answer: 'spread' },
  ]
  let s = run(explain)
  expect(s.completed).toBe(false)
  expect(carLine({ ...s, message: null })).toBe(COPY.explain.nearly)
  s = run([{ type: 'goStep', step: 'tokens' }, ...roll, { type: 'answer', question: 'moving', answer: 'n0' }, { type: 'answer', question: 'total', answer: 'n10' }], s)
  expect(s.completed).toBe(true)
  expect(carLine({ ...run([{ type: 'goStep', step: 'explain' }], s), message: null })).toBe(COPY.explain.doneLine)
})

test('the explain questions go in order, and a wrong answer is held against the question', () => {
  let s = run([{ type: 'goStep', step: 'explain' }, { type: 'answer', question: 'most', answer: 'warmSound' }])
  expect(s.answered).toEqual([])
  s = run([{ type: 'answer', question: 'less', answer: 'sound' }, { type: 'answer', question: 'less', answer: 'thermal' }], s)
  expect(carLine(s)).toBe(COPY.explain.hintMore('less'))
  expect(s.wrongChecks).toBe(2)
})

test('a return visit remembers what was done and opens on the first step not finished', () => {
  const s = initialCarState({ found: ['wheels', 'floor', 'sound'], rolled: true, counted: true, floors: false })
  expect(s.step).toBe('floors')
  expect(s.answered).toEqual(['moving', 'total'])
  expect(initialCarState({ floors: true }).answered).toEqual(['stopped', 'why'])
  expect(carLine(s)).toBe(COPY.welcomeBack)
})

test('the car cannot be pushed again while it is rolling, and steps wait for it to stop', () => {
  const s = run([{ type: 'push' }, { type: 'goStep', step: 'explain' }])
  expect(s.step).toBe('roll')
  expect(s.running).toBe(true)
})

test('returning after closing welcomes the child back as done, and saved floors can still be pushed again', () => {
  const done = initialCarState({ found: ['wheels', 'floor', 'sound'], rolled: true, counted: true, floors: true, completed: true })
  expect(done.completed).toBe(true)
  expect(carLine(done)).toBe(COPY.welcomeBackDone)
  // Switching to step 3 clears "Welcome back" and still allows pushing both cars to watch again.
  const atFloors = run([{ type: 'goStep', step: 'floors' }], done)
  expect(carLine(atFloors)).not.toBe(COPY.welcomeBack)
  expect(run([{ type: 'push' }], atFloors).running).toBe(true)
})
