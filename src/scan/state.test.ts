import { allScanLines } from './copy'
import { COPY, THING_LINE, scanLine } from './copy'
import { formsMet } from './model'
import { applianceFeedback, initialScanState, scanReducer } from './state'
import type { ScanAction, ScanState } from './state'

const run = (actions: ScanAction[], from: ScanState = initialScanState()) => actions.reduce(scanReducer, from)

describe('step 1, scan it', () => {
  test('scanning a thing shows its line and counts it once', () => {
    // Tapping again to hear the line again must not count twice.
    const s = run([{ type: 'scan', thing: 'lamp' }, { type: 'scan', thing: 'lamp' }])
    expect(s.active).toBe('lamp')
    expect(s.scanned).toEqual(['lamp'])
    expect(scanLine(s)).toBe(THING_LINE.lamp)
  })

  test('the apple and the battery are both chemical, so seven things meet six forms', () => {
    const s = run(
      (['lamp', 'car', 'speaker', 'water', 'charger', 'apple', 'battery'] as const).map((thing) => ({ type: 'scan', thing }) as const),
    )
    expect(formsMet(s.scanned)).toHaveLength(6)
    expect(formsMet(['apple', 'battery'])).toEqual(['chemical'])
  })

  test('the battery line says it is not electrical energy', () => {
    // The misconception this level is asked to correct.
    expect(THING_LINE.battery).toMatch(/^A battery is not electrical energy\. It stores chemical energy\./)
  })

  test('with every thing scanned and nothing tapped, the guide points to Next', () => {
    const s = run([{ type: 'goStep', step: 'scan' }], initialScanState({ scanned: ['lamp', 'car', 'speaker', 'water', 'charger', 'apple', 'battery'] }))
    expect(scanLine(s)).toBe(COPY.scan.allScanned)
  })

  test('a returning child is welcomed back until they do something', () => {
    const s = initialScanState({ scanned: ['lamp'] })
    expect(scanLine(s)).toBe(COPY.scan.welcomeBack)
    expect(scanLine(run([{ type: 'scan', thing: 'car' }], s))).toBe(THING_LINE.car)
    expect(run([{ type: 'scan', thing: 'car' }], s).memory.returning).toBe(false)
  })
})

describe('step 2, name it', () => {
  const named = (s: ScanState) => run([{ type: 'goStep', step: 'name' }], s)

  test('the right tile names the picture and gives the right line', () => {
    const s = run([{ type: 'pick', form: 'kinetic' }], named(initialScanState()))
    expect(s.named).toEqual(['football'])
    expect(scanLine(s)).toBe(COPY.name.right('football'))
  })

  test('a wrong tile is marked, counted, and the second gets a fuller hint', () => {
    let s = run([{ type: 'pick', form: 'sound' }], named(initialScanState()))
    expect(s.wrongPick).toBe('sound')
    expect(s.wrongChecks).toBe(1)
    expect(scanLine(s)).toBe(COPY.name.hint('football'))
    s = run([{ type: 'pick', form: 'light' }], s)
    expect(scanLine(s)).toBe(COPY.name.hintMore('football'))
  })

  test('next picture only moves on once the picture is named, and the hint count starts again', () => {
    let s = run([{ type: 'pick', form: 'sound' }, { type: 'nextRound' }], named(initialScanState()))
    expect(s.round).toBe(0)
    s = run([{ type: 'pick', form: 'kinetic' }, { type: 'nextRound' }], s)
    expect(s.round).toBe(1)
    expect(s.wrongPick).toBeNull()
    expect(scanLine(s)).toBe(COPY.name.question('torch'))
    s = run([{ type: 'pick', form: 'sound' }], s)
    expect(scanLine(s)).toBe(COPY.name.hint('torch'))
  })

  test('the circuit picture wants electrical, not chemical: the battery stores, the wires carry', () => {
    const s = run([{ type: 'pick', form: 'chemical' }], named(initialScanState({ named: ['football', 'torch', 'bell', 'soup'] })))
    expect(s.round).toBe(4)
    expect(s.named).not.toContain('circuit')
    expect(run([{ type: 'pick', form: 'electrical' }], s).named).toContain('circuit')
  })

  test('picking again on a named picture changes nothing', () => {
    const s = run([{ type: 'pick', form: 'kinetic' }, { type: 'pick', form: 'sound' }], named(initialScanState()))
    expect(s.wrongPick).toBeNull()
    expect(s.wrongChecks).toBe(0)
  })

  test('with all six named the guide points to Next', () => {
    const s = named(initialScanState({ named: ['football', 'torch', 'bell', 'soup', 'circuit', 'sandwich'] }))
    expect(scanLine(s)).toBe(COPY.name.allNamed)
  })
})

describe('step 3, find them all', () => {
  const atFan = () => run([{ type: 'goStep', step: 'all' }])
  const fill = (inForm: 'electrical' | 'chemical' | 'light', out: Array<'kinetic' | 'sound' | 'thermal' | 'light' | 'electrical'>) =>
    [{ type: 'place', form: inForm } as const, ...out.map((form) => ({ type: 'place', form }) as const)]

  test('the first tile goes in, the rest come out, at most three', () => {
    const s = run([...fill('electrical', ['kinetic', 'sound', 'thermal', 'light'])], atFan())
    expect(s.placed).toEqual({ in: 'electrical', out: ['kinetic', 'sound', 'thermal'] })
  })

  test('a space that is aimed at takes the next tile', () => {
    const s = run([{ type: 'place', form: 'electrical' }, { type: 'arm', slot: 'in' }, { type: 'place', form: 'chemical' }], atFan())
    expect(s.placed).toEqual({ in: 'chemical', out: [] })
    expect(s.armed).toBeNull()
  })

  test('a tile is never in both spaces', () => {
    const s = run([{ type: 'place', form: 'electrical' }, { type: 'arm', slot: 'out' }, { type: 'place', form: 'electrical' }], atFan())
    expect(s.placed).toEqual({ in: null, out: ['electrical'] })
  })

  test('taking a tile out empties its place', () => {
    const s = run([...fill('electrical', ['kinetic', 'sound']), { type: 'takeOut', slot: 'out', form: 'kinetic' }], atFan())
    expect(s.placed.out).toEqual(['sound'])
  })

  test('right for the fan, then Next moves to the TV with empty spaces', () => {
    let s = run([...fill('electrical', ['kinetic', 'sound', 'thermal']), { type: 'check' }], atFan())
    expect(s.solved).toEqual(['fan'])
    expect(s.completed).toBe(false)
    expect(scanLine(s)).toBe(COPY.all.right('fan'))
    s = run([{ type: 'nextThing' }], s)
    expect(s.appliance).toBe('tv')
    expect(s.placed).toEqual({ in: null, out: [] })
    expect(scanLine(s)).toBe(COPY.all.ask('tv'))
  })

  test('both right, with every picture named, completes the activity', () => {
    const s = run(
      [...fill('electrical', ['kinetic', 'sound', 'thermal']), { type: 'check' }, { type: 'nextThing' }, ...fill('electrical', ['light', 'sound', 'thermal']), { type: 'check' }],
      run([{ type: 'goStep', step: 'all' }], initialScanState({ named: ['football', 'torch', 'bell', 'soup', 'circuit', 'sandwich'] })),
    )
    expect(s.solved).toEqual(['fan', 'tv'])
    expect(s.completed).toBe(true)
  })

  test('a wrong tile coming out is marked on its space, and the next tile takes its place', () => {
    let s = run([...fill('electrical', ['kinetic', 'light', 'sound']), { type: 'check' }], atFan())
    expect(s.checked).toBe('wrong')
    expect(s.marked).toEqual({ slot: 'out', form: 'light' })
    expect(scanLine(s)).toBe(COPY.all.outWrong('fan', 'light'))
    expect(s.wrongChecks).toBe(1)
    s = run([{ type: 'place', form: 'thermal' }], s)
    expect(s.placed.out).toEqual(['kinetic', 'thermal', 'sound'])
    expect(s.marked).toBeNull()
  })

  test('clue and its line', () => {
    const s = run([{ type: 'clue' }], atFan())
    expect(s.usedClue).toBe(true)
    expect(scanLine(s)).toBe(COPY.all.clue('fan'))
  })

  test('tiles cannot be moved once that thing is solved', () => {
    const s = run([...fill('electrical', ['kinetic', 'sound', 'thermal']), { type: 'check' }, { type: 'takeOut', slot: 'out', form: 'sound' }], atFan())
    expect(s.placed.out).toEqual(['kinetic', 'sound', 'thermal'])
  })

  test('a returning child who solved the fan starts at the TV', () => {
    expect(initialScanState({ solved: ['fan'] }).appliance).toBe('tv')
  })
})

describe('feedback on a check', () => {
  test.each([
    [null, ['kinetic'], COPY.all.fillBoth, null, null],
    ['electrical', [], COPY.all.fillBoth, null, null],
    ['chemical', ['kinetic'], COPY.all.inChemical, 'in', 'chemical'],
    ['sound', ['kinetic'], COPY.all.inWrong, 'in', 'sound'],
    ['electrical', ['kinetic', 'electrical'], COPY.all.outWrong('fan', 'electrical'), 'out', 'electrical'],
    ['electrical', ['kinetic', 'sound'], COPY.all.missing('thermal'), 'out', null],
    ['electrical', ['thermal'], COPY.all.missing('kinetic'), 'out', null],
  ] as const)('fan: in %s, out %j', (inForm, out, text, slot, form) => {
    expect(applianceFeedback('fan', inForm, [...out])).toEqual({ right: false, text, slot, form })
  })

  test('the TV does not move, and order does not matter', () => {
    expect(applianceFeedback('tv', 'electrical', ['sound', 'kinetic']).text).toBe(COPY.all.outWrong('tv', 'kinetic'))
    expect(applianceFeedback('tv', 'electrical', ['thermal', 'sound', 'light']).right).toBe(true)
  })
})

test('reset clears everything', () => {
  const s = run([{ type: 'scan', thing: 'lamp' }, { type: 'reset' }])
  expect(s).toEqual(initialScanState())
})

test('saved progress fills in where the child had got to', () => {
  const s = initialScanState({ scanned: ['lamp'], named: ['football', 'torch'], solved: [] })
  expect(s.round).toBe(2)
  expect(s.memory.returning).toBe(true)
})

describe('coming back, and closing the case', () => {
  const allNamed = ['football', 'torch', 'bell', 'soup', 'circuit', 'sandwich'] as const

  test('a solved thing shows its answer in the spaces, not empty spaces', () => {
    // A tick on an empty space would make no sense to a child who comes back.
    const s = initialScanState({ solved: ['fan', 'tv'], named: [...allNamed] })
    expect(s.appliance).toBe('tv')
    expect(s.placed).toEqual({ in: 'electrical', out: ['light', 'sound', 'thermal'] })
    expect(s.checked).toBe('right')
  })

  test('the welcome back after a closed case promises only what is on screen', () => {
    const s = run([{ type: 'goStep', step: 'all' }], initialScanState({ solved: ['fan', 'tv'], named: [...allNamed] }))
    expect(scanLine(s)).toBe(COPY.all.welcomeBackDone)
    expect(COPY.all.welcomeBackDone).not.toMatch(/fan/)
  })

  test('the case closes only when all six pictures are named as well as both things solved', () => {
    // The level asks for every form from several examples; chemical never comes out of the fan or TV.
    const both = initialScanState({ solved: ['fan'] })
    let s = run(
      [{ type: 'goStep', step: 'all' }, { type: 'place', form: 'electrical' }, ...(['light', 'sound', 'thermal'] as const).map((form) => ({ type: 'place', form }) as const), { type: 'check' }],
      both,
    )
    expect(s.solved).toEqual(['fan', 'tv'])
    expect(s.completed).toBe(false)
    s = run([{ type: 'nextThing' }], { ...s, message: null })
    expect(scanLine({ ...s, message: null })).toBe(COPY.all.nameFirst)
    s = run(
      [{ type: 'goStep', step: 'name' }],
      { ...s, named: ['football', 'torch', 'bell', 'soup', 'circuit'], round: 5 },
    )
    s = run([{ type: 'pick', form: 'chemical' }], s)
    expect(s.completed).toBe(true)
  })

  test('naming the last picture first, then solving both things, closes the case too', () => {
    const s = run(
      [{ type: 'goStep', step: 'all' }, { type: 'place', form: 'electrical' }, ...(['light', 'sound', 'thermal'] as const).map((form) => ({ type: 'place', form }) as const), { type: 'check' }],
      initialScanState({ solved: ['fan'], named: [...allNamed] }),
    )
    expect(s.completed).toBe(true)
  })
})

// The apple and the battery both store chemical energy: meeting all six forms is enough.
test('meeting all six forms of energy ends the first step, without scanning every thing', () => {
  let s = initialScanState()
  for (const thing of ['lamp', 'car', 'speaker', 'water', 'charger', 'apple'] as const) s = scanReducer(s, { type: 'scan', thing })
  expect(scanLine({ ...s, active: null, message: null })).toBe(COPY.scan.allScanned)
})

// Every line in the list is recorded in every voice, so a line the guide can never say is not in it.
test('the lines to record are only ones the guide can say', () => {
  expect(allScanLines()).not.toContain('That one does not come out of it. Look, listen and feel again.')
})
