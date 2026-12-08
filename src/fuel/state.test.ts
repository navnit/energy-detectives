import { COPY, fuelLine } from './copy'
import { chainFeedback, fuelReducer, initialFuelState } from './state'
import type { FuelAction, FuelState } from './state'

const run = (actions: FuelAction[], from: FuelState = initialFuelState()) => actions.reduce(fuelReducer, from)

describe('fuel up', () => {
  test('eating a snack, then running, takes the detective to the tree', () => {
    let s = run([{ type: 'eat', food: 'banana' }])
    expect(fuelLine(s)).toBe(COPY.fuel.ate('banana'))
    s = run([{ type: 'run' }], s)
    expect(s.running).toBe(true)
    s = run([{ type: 'runEnded' }], s)
    expect(s.atTree).toBe(true)
    expect(s.tried).toEqual(['banana'])
    expect(fuelLine(s)).toBe(COPY.fuel.ran('banana'))
  })

  test('there is nothing to run on until a snack is eaten', () => {
    expect(run([{ type: 'run' }]).running).toBe(false)
  })

  test('every snack works the same, and after all three the guide says so', () => {
    let s = initialFuelState()
    for (const food of ['banana', 'sandwich', 'apple'] as const) s = run([{ type: 'eat', food }, { type: 'run' }, { type: 'runEnded' }], s)
    expect(fuelLine(s)).toBe(COPY.fuel.allTried)
    expect(COPY.fuel.allTried).not.toMatch(/better|best|healthy|more energy/i)
  })

  test('choosing a new snack brings the detective back to the start', () => {
    const s = run([{ type: 'eat', food: 'banana' }, { type: 'run' }, { type: 'runEnded' }, { type: 'eat', food: 'apple' }])
    expect(s.atTree).toBe(false)
    expect(s.eaten).toBe('apple')
  })
})

describe('explain', () => {
  test.each([
    [{ food: null, running: ['kinetic'] }, COPY.explain.fillBoth, null],
    [{ food: 'electrical', running: ['kinetic'] }, COPY.explain.hint('food', 'electrical'), 'food'],
    [{ food: 'chemical', running: ['kinetic', 'light'] }, COPY.explain.hint('running', 'light'), 'running'],
    [{ food: 'chemical', running: ['thermal'] }, COPY.explain.missing('kinetic'), 'running'],
    [{ food: 'chemical', running: ['kinetic'] }, COPY.explain.missing('thermal'), 'running'],
  ] as const)('chain %j', (chain, text, space) => {
    const result = chainFeedback({ food: chain.food, running: [...chain.running] })
    expect(result.text).toBe(text)
    expect(result.space).toBe(space)
  })

  test('kinetic and thermal are right, and sound may be there too', () => {
    expect(chainFeedback({ food: 'chemical', running: ['thermal', 'kinetic'] }).right).toBe(true)
    expect(chainFeedback({ food: 'chemical', running: ['kinetic', 'thermal', 'sound'] }).right).toBe(true)
  })

  test('the chain, then the question about where the energy is now, closes the case', () => {
    let s = run([{ type: 'goStep', step: 'explain' }, ...(['chemical', 'kinetic', 'thermal'] as const).map((tile) => ({ type: 'place', tile }) as const), { type: 'checkChain' }], initialFuelState({ tried: ['apple'] }))
    expect(s.chainRight).toBe(true)
    s = run([{ type: 'nextPart' }, { type: 'answerAfter', answer: 'usedUp' }], s)
    expect(fuelLine(s)).toBe(COPY.explain.afterHint('usedUp'))
    s = run([{ type: 'answerAfter', answer: 'became' }], s)
    expect(s.completed).toBe(true)
  })
})

test('the lens waits for a run, and a returning child sees it', () => {
  expect(fuelLine(run([{ type: 'goStep', step: 'lens' }]))).toBe(COPY.lens.notRun)
  expect(fuelLine(run([{ type: 'goStep', step: 'lens' }], initialFuelState({ tried: ['apple'] })))).toBe(COPY.lens.line('food'))
})

test('the lens never names a form, and never says energy is gone or used up', () => {
  for (const m of ['food', 'running', 'tree'] as const) {
    expect(COPY.lens.line(m)).not.toMatch(/chemical|kinetic|thermal|gone|used up/i)
  }
})

test('answering Explain before any snack is eaten leaves the case open, and says what is left', () => {
  let s = run([{ type: 'goStep', step: 'explain' }, ...(['chemical', 'kinetic', 'thermal'] as const).map((tile) => ({ type: 'place', tile }) as const), { type: 'checkChain' }])
  s = run([{ type: 'nextPart' }, { type: 'answerAfter', answer: 'became' }], s)
  expect(s.completed).toBe(false)
  expect(fuelLine({ ...s, message: null })).toBe(COPY.explain.nearly)
  // Eating a snack and finishing a run afterwards closes the case.
  s = run([{ type: 'goStep', step: 'fuel' }, { type: 'eat', food: 'apple' }, { type: 'run' }, { type: 'runEnded' }], s)
  expect(s.completed).toBe(true)
})

// A child who closed this case before is told so when they come back, not greeted as if halfway.
test('coming back to a closed case says it was closed before', () => {
  expect(fuelLine(initialFuelState({ tried: ['banana', 'sandwich', 'apple'], completed: true }))).toBe(COPY.explain.welcomeBackDone)
  expect(fuelLine(initialFuelState({ tried: ['banana'] }))).toBe(COPY.fuel.welcomeBack)
})
