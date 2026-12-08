import { COPY, windupLine } from './copy'
import { initialWindupState, windupReducer } from './state'
import type { WindupAction, WindupState } from './state'

const run = (actions: WindupAction[], from: WindupState = initialWindupState()) => actions.reduce(windupReducer, from)
const go = (turns: 1 | 2 | 3, from?: WindupState): WindupState =>
  run([...Array.from({ length: turns }, () => ({ type: 'turnKey' }) as const), { type: 'predict', guess: 'walk' }, { type: 'letGo' }, { type: 'walkEnded' }], from)

describe('wind it', () => {
  test('the key turns up to three times, and says so when it is full', () => {
    const s = run([{ type: 'turnKey' }, { type: 'turnKey' }, { type: 'turnKey' }, { type: 'turnKey' }])
    expect(s.turns).toBe(3)
    expect(windupLine(s)).toBe(COPY.wind.full)
  })

  test('before the first go, the child is asked what it will do, and cannot let go until they answer', () => {
    let s = run([{ type: 'turnKey' }])
    expect(windupLine(s)).toBe(COPY.wind.predict)
    s = run([{ type: 'letGo' }], s)
    expect(s.running).toBe(false)
    s = run([{ type: 'predict', guess: 'still' }, { type: 'letGo' }, { type: 'walkEnded' }], s)
    expect(s.tried).toEqual([1])
    // A "stay still" guess is answered by what happened, not counted as a mistake.
    expect(windupLine(s)).toBe(COPY.wind.first('still'))
    expect(s.wrongChecks).toBe(0)
  })

  test('after the first go, no prediction is asked; each go says how far it walked and unwinds the key', () => {
    const s = go(2, go(1))
    expect(windupLine(s)).toBe(COPY.wind.result(2))
    expect(s.turns).toBe(0)
  })

  test('nothing to let go with no turns', () => {
    expect(run([{ type: 'predict', guess: 'walk' }, { type: 'letGo' }]).running).toBe(false)
  })

  test('the third new number of turns points to Look closer', () => {
    expect(windupLine(go(3, go(2, go(1))))).toBe(COPY.wind.allTried)
  })
})

describe('look closer', () => {
  test('before any go the lens asks for one', () => {
    expect(windupLine(run([{ type: 'goStep', step: 'lens' }]))).toBe(COPY.lens.noGo)
  })

  test('the lens words never name a form', () => {
    for (const m of ['wound', 'walking', 'stopped'] as const) expect(COPY.lens.line(m)).not.toMatch(/elastic|potential|kinetic|thermal/i)
  })
})

describe('explain', () => {
  // Every winding tried first: the case closes only once the experiment is done.
  const at = () => run([{ type: 'goStep', step: 'explain' }], initialWindupState({ tried: [1, 2, 3] }))
  const toWalking = () => run([{ type: 'answer', answer: 'elastic' }, { type: 'nextQuestion' }], at())

  test('the stored energy question takes one tile', () => {
    let s = run([{ type: 'answer', answer: 'chemical' }], at())
    expect(windupLine(s)).toBe(COPY.explain.storeHint('chemical'))
    s = run([{ type: 'answer', answer: 'elastic' }], s)
    expect(s.answered).toEqual(['store'])
  })

  test('walking: both kinetic and sound are needed, and a missing one is hinted', () => {
    let s = run([{ type: 'toggle', tile: 'kinetic' }, { type: 'check' }], toWalking())
    expect(windupLine(s)).toBe(COPY.explain.missing('sound'))
    s = run([{ type: 'toggle', tile: 'sound' }, { type: 'check' }], s)
    expect(s.answered).toContain('walking')
  })

  test('walking: thermal is allowed alongside, light is marked wrong', () => {
    const ok = run([{ type: 'toggle', tile: 'kinetic' }, { type: 'toggle', tile: 'sound' }, { type: 'toggle', tile: 'thermal' }, { type: 'check' }], toWalking())
    expect(ok.answered).toContain('walking')
    const bad = run([{ type: 'toggle', tile: 'kinetic' }, { type: 'toggle', tile: 'light' }, { type: 'check' }], toWalking())
    expect(bad.wrong).toBe('light')
    expect(windupLine(bad)).toBe(COPY.explain.noLight)
  })

  test('walking: checking with nothing picked asks for a tile, and is not a mistake', () => {
    const s = run([{ type: 'check' }], toWalking())
    expect(windupLine(s)).toBe(COPY.explain.pickFirst)
    expect(s.wrongChecks).toBe(0)
  })

  test('all three right closes the case', () => {
    const s = run(
      [{ type: 'toggle', tile: 'kinetic' }, { type: 'toggle', tile: 'sound' }, { type: 'check' }, { type: 'nextQuestion' }, { type: 'answer', answer: 'nowhere' }, { type: 'answer', answer: 'you' }],
      toWalking(),
    )
    expect(windupLine(run([{ type: 'answer', answer: 'nowhere' }], toWalking()))).not.toBe('')
    expect(s.completed).toBe(true)
    expect(s.wrongChecks).toBe(1)
  })
})

test('a returning child sees their last saved go in the lens, in chronological order', () => {
  const s = run([{ type: 'goStep', step: 'lens' }], initialWindupState({ tried: [3, 1] }))
  expect(s.tried).toEqual([3, 1])
  expect(windupLine(s)).toBe(COPY.lens.line('wound'))
})

test('answering Explain without trying every winding leaves the case open, and says what is left', () => {
  const s = run([
    { type: 'goStep', step: 'explain' },
    { type: 'answer', answer: 'elastic' },
    { type: 'nextQuestion' },
    { type: 'toggle', tile: 'kinetic' },
    { type: 'toggle', tile: 'sound' },
    { type: 'check' },
    { type: 'nextQuestion' },
    { type: 'answer', answer: 'you' },
  ])
  expect(s.completed).toBe(false)
  expect(windupLine({ ...s, message: null })).toBe(COPY.explain.nearly)
  // Trying one, two and three turns afterwards closes the case.
  const go = (turns: number, first = false) => [
    { type: 'goStep' as const, step: 'wind' as const },
    ...Array.from({ length: turns }, () => ({ type: 'turnKey' as const })),
    ...(first ? [{ type: 'predict' as const, guess: 'walk' as const }] : []),
    { type: 'letGo' as const },
    { type: 'walkEnded' as const },
  ]
  const done = run([...go(1, true), ...go(2), ...go(3)], s)
  expect(done.completed).toBe(true)
})

// After a guess, the guide says what to do next instead of starting again from its first line.
test('after a guess, the guide says to let it go', () => {
  const s = run([{ type: 'turnKey' }, { type: 'predict', guess: 'walk' }])
  expect(windupLine({ ...s, message: null })).toBe(COPY.wind.letGoNow)
})

// A child who closed this case before is told so when they come back, not greeted as if halfway.
test('coming back to a closed case says it was closed before', () => {
  expect(windupLine(initialWindupState({ tried: [1, 2, 3], completed: true }))).toBe(COPY.explain.welcomeBackDone)
  expect(windupLine(initialWindupState({ tried: [1] }))).toBe(COPY.wind.welcomeBack)
})
