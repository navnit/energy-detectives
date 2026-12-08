import { allTorchLines } from './copy'
import { COPY, torchLine } from './copy'
import { chainFeedback, initialTorchState, torchReducer } from './state'
import type { TorchAction, TorchState } from './state'

const run = (actions: TorchAction[], from: TorchState = initialTorchState()) => actions.reduce(torchReducer, from)

describe('make it shine', () => {
  test('the big battery will not go in', () => {
    const s = run([{ type: 'insert', battery: 'big' }])
    expect(s.inTorch).toBeNull()
    expect(torchLine(s)).toBe(COPY.shine.tooBig)
    expect(s.tried).toEqual(['big'])
  })

  test('with a battery in, the child guesses before switching on, and the guess is answered', () => {
    let s = run([{ type: 'insert', battery: 'medium' }])
    expect(torchLine(s)).toBe(COPY.shine.predict)
    s = run([{ type: 'switch' }], s)
    expect(s.on).toBe(false)
    s = run([{ type: 'predict', guess: 'no' }, { type: 'switch' }], s)
    expect(s.on).toBe(true)
    expect(s.lit).toBe(true)
    expect(torchLine(s)).toBe(COPY.shine.works('no'))
    expect(s.wrongChecks).toBe(0)
  })

  test('the tiny battery goes in but is too short: switched on, nothing lights', () => {
    const s = run([{ type: 'insert', battery: 'tiny' }, { type: 'predict', guess: 'yes' }, { type: 'switch' }])
    expect(s.on).toBe(true)
    expect(s.lit).toBe(false)
    expect(torchLine(s)).toBe(COPY.shine.tooShort('yes'))
  })

  test('switching off says the battery is still storing energy', () => {
    const s = run([{ type: 'insert', battery: 'medium' }, { type: 'predict', guess: 'yes' }, { type: 'switch' }, { type: 'switch' }])
    expect(s.on).toBe(false)
    expect(torchLine(s)).toBe(COPY.shine.off)
  })

  test('putting in another battery swaps it, switches off, and asks for a new guess', () => {
    const s = run([{ type: 'insert', battery: 'medium' }, { type: 'predict', guess: 'yes' }, { type: 'switch' }, { type: 'insert', battery: 'tiny' }])
    expect(s.inTorch).toBe('tiny')
    expect(s.on).toBe(false)
    expect(s.guess).toBeNull()
  })

  test('switching on with no battery does nothing', () => {
    expect(torchLine(run([{ type: 'switch' }]))).toBe(COPY.shine.noBattery)
  })
})

describe('explain, the chain', () => {
  // Every battery tried first: the case closes only once the experiment is done.
  const atChain = () => run([{ type: 'goStep', step: 'explain' }], initialTorchState({ tried: ['big', 'medium', 'tiny'] }))

  test('tiles fill the spaces in order, and the bulb takes two', () => {
    const s = run(
      ['chemical', 'electrical', 'light', 'thermal'].map((tile) => ({ type: 'place', tile }) as TorchAction),
      atChain(),
    )
    expect(s.chain).toEqual({ battery: 'chemical', wire: 'electrical', bulb: ['light', 'thermal'] })
  })

  test.each([
    [{ battery: null, wire: 'electrical', bulb: ['light'] }, COPY.explain.fillAll, null],
    [{ battery: 'electrical', wire: 'chemical', bulb: ['light'] }, COPY.explain.hint('battery', 'electrical'), 'battery'],
    [{ battery: 'chemical', wire: 'chemical', bulb: ['light'] }, COPY.explain.hint('wire', 'chemical'), 'wire'],
    [{ battery: 'chemical', wire: 'electrical', bulb: ['sound'] }, COPY.explain.hint('bulb', 'sound'), 'bulb'],
    [{ battery: 'chemical', wire: 'electrical', bulb: ['thermal'] }, COPY.explain.missingLight, 'bulb'],
  ] as const)('chain %j', (chain, text, space) => {
    expect(chainFeedback({ ...chain, bulb: [...chain.bulb] }).text).toBe(text)
    expect(chainFeedback({ ...chain, bulb: [...chain.bulb] }).space).toBe(space)
  })

  test('the right chain, then the switched-off question, closes the case', () => {
    let s = run(
      [...['chemical', 'electrical', 'light'].map((tile) => ({ type: 'place', tile }) as TorchAction), { type: 'checkChain' }],
      atChain(),
    )
    expect(s.chainRight).toBe(true)
    expect(torchLine(s)).toBe(COPY.explain.chainRight)
    s = run([{ type: 'nextPart' }, { type: 'answerOff', answer: 'nothing' }], s)
    expect(torchLine(s)).toBe(COPY.explain.offHint('nothing'))
    s = run([{ type: 'answerOff', answer: 'storing' }], s)
    expect(s.completed).toBe(true)
    expect(s.wrongChecks).toBe(1)
  })
})

test('the lens waits until the torch has shone', () => {
  expect(torchLine(run([{ type: 'goStep', step: 'lens' }]))).toBe(COPY.lens.notLit)
  expect(torchLine(run([{ type: 'goStep', step: 'lens' }], initialTorchState({ tried: ['medium'] })))).toBe(COPY.lens.line('off'))
})

test('the lens words never name a form', () => {
  for (const m of ['off', 'wire', 'bulb'] as const) expect(COPY.lens.line(m)).not.toMatch(/chemical|electrical|light |thermal/i)
})

test('answering Explain before trying all three batteries leaves the case open, then trying them closes it', () => {
  let s = run([
    { type: 'goStep', step: 'explain' },
    { type: 'place', tile: 'chemical' },
    { type: 'place', tile: 'electrical' },
    { type: 'place', tile: 'light' },
    { type: 'checkChain' },
    { type: 'nextPart' },
    { type: 'answerOff', answer: 'storing' },
  ])
  expect(s.completed).toBe(false)
  // Trying medium, tiny, then big (which is too big on insert) must close the case.
  s = run(
    [
      { type: 'goStep', step: 'shine' },
      { type: 'insert', battery: 'medium' },
      { type: 'predict', guess: 'yes' },
      { type: 'switch' },
      { type: 'insert', battery: 'tiny' },
      { type: 'predict', guess: 'no' },
      { type: 'switch' },
      { type: 'insert', battery: 'big' },
    ],
    s,
  )
  expect(s.completed).toBe(true)
})

// A child who closed this case before is told so when they come back, not greeted as if halfway.
test('coming back to a closed case says it was closed before', () => {
  expect(torchLine(initialTorchState({ tried: ['big', 'medium', 'tiny'], completed: true }))).toBe(COPY.explain.welcomeBackDone)
  expect(torchLine(initialTorchState({ tried: ['big'] }))).toBe(COPY.shine.welcomeBack)
})

// Every line in the list is recorded in every voice, so a line the guide can never say is not in it.
test('the lines to record are only ones the guide can say', () => {
  expect(allTorchLines()).not.toContain('Switched off.')
})
