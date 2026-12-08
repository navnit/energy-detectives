import { HUNT, KITCHEN_COPY, PLAYGROUND_COPY, allEvidenceLines, evidenceLine, settingLines } from './copy'
import { OBJECT_ORDER } from './model'
import type { ObjectId } from './model'
import { KITCHEN } from './model'
import { evidenceReducer, initialEvidenceState, makeEvidenceReducer } from './state'
import type { EvidenceAction, EvidenceState } from './state'

const run = (actions: EvidenceAction[], from: EvidenceState = initialEvidenceState()) => actions.reduce(evidenceReducer, from)
const s0 = initialEvidenceState()
const RIGHT: Record<ObjectId, EvidenceAction> = {
  football: { type: 'pickCard', kind: 'movement' },
  swing: { type: 'pickCard', kind: 'movement' },
  torch: { type: 'pickCard', kind: 'light' },
  bell: { type: 'pickCard', kind: 'sound' },
  hands: { type: 'pickCard', kind: 'warming' },
  band: { type: 'pickCard', kind: 'shape' },
}
const tryRight = (object: ObjectId): EvidenceAction[] => [{ type: 'act', object }, RIGHT[object]]
const allTried = OBJECT_ORDER.flatMap(tryRight)

// Try it ------------------------------------------------------------------------------------

test('it starts on "Try it" asking the child to tap something', () => {
  expect(s0).toMatchObject({ step: 'try', active: null, tried: [], spotted: [], completed: false })
  expect(evidenceLine(s0)).toBe('Tap something in the playground and see what happens.')
})

test('tapping a thing makes it the active one and the guide asks what changed', () => {
  const s = run([{ type: 'act', object: 'bell' }])
  expect(s.active).toBe('bell')
  expect(evidenceLine(s)).toBe('What changed? Pick a card.')
})

test('the right card records the thing and says what the evidence was', () => {
  const s = run(tryRight('bell'))
  expect(s.tried).toEqual(['bell'])
  expect(s.wrongChecks).toBe(0)
  expect(evidenceLine(s)).toBe('Yes. The bell made a sound. Sound is evidence of energy.')
})

test.each([
  ['football', 'Yes. The football moved. Moving is evidence of energy.'],
  ['swing', 'Yes. The swing moved to and fro. Moving is evidence of energy.'],
  ['torch', 'Yes. The torch lit up. Light is evidence of energy.'],
  ['hands', 'Yes. Your hands got warmer. Warming is evidence of energy.'],
  ['band', 'Yes. The rubber band changed shape. A change of shape is evidence of energy.'],
] as const)('the right card for the %s gets its own line', (object, line) => {
  expect(evidenceLine(run(tryRight(object)))).toBe(line)
})

test('a wrong card is marked, counted and answered with "look again"; a second gets a fuller hint', () => {
  const once = run([{ type: 'act', object: 'torch' }, { type: 'pickCard', kind: 'sound' }])
  expect(once).toMatchObject({ wrongCard: 'sound', wrongChecks: 1, tried: [] })
  expect(evidenceLine(once)).toBe('Look again. Tap it once more and watch what it does.')
  const twice = evidenceReducer(once, { type: 'pickCard', kind: 'movement' })
  expect(twice.wrongCard).toBe('movement')
  expect(evidenceLine(twice)).toBe('Not that one either. Does it move, light up, make a sound, get warmer or change shape?')
})

test('the fuller hint is per thing: a first wrong card on the next thing starts again gently', () => {
  const s = run([
    { type: 'act', object: 'torch' },
    { type: 'pickCard', kind: 'sound' },
    { type: 'pickCard', kind: 'shape' },
    { type: 'act', object: 'bell' },
    { type: 'pickCard', kind: 'light' },
  ])
  expect(evidenceLine(s)).toBe('Look again. Tap it once more and watch what it does.')
})

test('picking a card with nothing active changes nothing', () => {
  expect(evidenceReducer(s0, { type: 'pickCard', kind: 'light' })).toBe(s0)
})

test('tapping a thing again clears the wrong mark so the child can watch it afresh', () => {
  const s = run([{ type: 'act', object: 'torch' }, { type: 'pickCard', kind: 'sound' }, { type: 'act', object: 'torch' }])
  expect(s.wrongCard).toBeNull()
  expect(evidenceLine(s)).toBe('What changed? Pick a card.')
})

test('a thing already found says so when tapped again, and is not recorded twice', () => {
  const s = run([...tryRight('bell'), { type: 'act', object: 'bell' }])
  expect(evidenceLine(s)).toBe('You found this one already. Watch it again, or try another.')
  expect(evidenceReducer(s, RIGHT.bell).tried).toEqual(['bell'])
})

test('after all six things the guide sends the child on', () => {
  const s = run(allTried)
  expect(s.tried).toHaveLength(6)
  expect(evidenceLine(s)).toBe('You found all five kinds of evidence. Tap Next to hunt for more.')
})

test('a child who comes back with some things tried is welcomed back, once', () => {
  const back = initialEvidenceState({ tried: ['bell'], spotted: [] })
  expect(evidenceLine(back)).toBe('Welcome back, detective. Carry on hunting for evidence.')
  expect(evidenceLine(evidenceReducer(back, { type: 'act', object: 'torch' }))).toBe('What changed? Pick a card.')
})

// Find it -----------------------------------------------------------------------------------

const atFind = () => run([{ type: 'goStep', step: 'find' }])

test('"Find it" asks for each kind of evidence in turn, starting with movement', () => {
  expect(evidenceLine(atFind())).toBe('Find something that is moving.')
})

test('finding the right thing is recorded and the guide asks for the next kind', () => {
  const s = evidenceReducer(atFind(), { type: 'tapSpot', spot: 'roundabout' })
  expect(s.spotted).toEqual(['movement'])
  expect(s.spotResult).toBe('right')
  expect(evidenceLine(s)).toBe('Well spotted. Find something that is giving out light.')
})

test('a thing that is doing something else is not it', () => {
  const s = evidenceReducer(atFind(), { type: 'tapSpot', spot: 'lamp' })
  expect(s).toMatchObject({ spotted: [], spotResult: 'other', lastSpot: 'lamp', wrongChecks: 1 })
  expect(evidenceLine(s)).toBe('Something is happening there, but it is not what we are looking for. Look again.')
})

test('a thing at rest is not described as having no energy', () => {
  const s = evidenceReducer(atFind(), { type: 'tapSpot', spot: 'bicycle' })
  expect(s).toMatchObject({ spotted: [], spotResult: 'resting', wrongChecks: 1 })
  expect(evidenceLine(s)).toBe('Nothing is happening there right now. That does not mean it has no energy.')
})

test('all five kinds can be found in order, and then the guide sends the child on', () => {
  const s = run(
    (['roundabout', 'lamp', 'radio', 'mug', 'trampoline'] as const).map((spot) => ({ type: 'tapSpot', spot })),
    atFind(),
  )
  expect(s.spotted).toEqual(['movement', 'light', 'sound', 'warming', 'shape'])
  expect(evidenceLine(s)).toBe('Well spotted. You found all five kinds. Tap Next.')
  expect(evidenceReducer(s, { type: 'tapSpot', spot: 'bicycle' })).toBe(s)
})

test('coming back to "Find it" part-way asks for the next kind plainly', () => {
  const s = run([{ type: 'goStep', step: 'find' }], initialEvidenceState({ tried: [], spotted: ['movement', 'light'] }))
  expect(evidenceLine(s)).toBe('Find something that is making a sound.')
})

// Say it ------------------------------------------------------------------------------------

const atSay = () => run([{ type: 'goStep', step: 'say' }])
const answer = (a: 'does' | 'moving' | 'size'): EvidenceAction[] => [{ type: 'chooseSay', answer: a }, { type: 'checkSay' }]

test('"Say it" asks how you can tell energy is there', () => {
  expect(evidenceLine(atSay())).toBe('How can you tell that energy is there?')
})

/** Say, once all five kinds have been found in the second picture. */
const atSayFound = () => run([{ type: 'goStep', step: 'say' }], initialEvidenceState({ tried: [], spotted: ['movement', 'light', 'sound', 'warming', 'shape'] }))

test('the right answer closes the case once every kind of clue has been found', () => {
  const s = run(answer('does'), atSayFound())
  expect(s.completed).toBe(true)
  expect(evidenceLine(s)).toBe('Yes. Energy makes things move, work or change. You spot it by what it does.')
})

test('each wrong answer gets its own reply, and a second wrong answer a different one', () => {
  const moving = run(answer('moving'), atSay())
  expect(moving).toMatchObject({ completed: false, wrongChecks: 1 })
  expect(evidenceLine(moving)).toBe('Movement is one clue. The torch and the bell stayed where they were. What else did you see?')
  expect(evidenceLine(run(answer('size'), atSay()))).toBe(
    'The small bell and the big swing both showed energy. Size does not tell you. What did they do?',
  )
  expect(evidenceLine(run(answer('size'), moving))).toBe('Think of all five cards you collected. What do they have in common?')
})

test('working it out after a mistake is praised differently', () => {
  const s = run([...answer('moving'), ...answer('does')], atSay())
  expect(evidenceLine(s)).toBe('Now you have it. Energy makes things move, work or change. You spot it by what it does.')
})

test('checking with no answer chosen changes nothing; a clue is remembered', () => {
  expect(evidenceReducer(atSay(), { type: 'checkSay' })).toEqual(atSay())
  const clue = evidenceReducer(atSay(), { type: 'clue' })
  expect(clue.usedClue).toBe(true)
  expect(evidenceLine(clue)).toBe('Think about the torch and the bell. They did not move away.')
})

// General -----------------------------------------------------------------------------------

test('every step can be opened from a fresh start, and changing step clears what was said', () => {
  for (const step of ['try', 'find', 'say'] as const) expect(evidenceReducer(s0, { type: 'goStep', step }).step).toBe(step)
  const s = run([{ type: 'act', object: 'bell' }, { type: 'pickCard', kind: 'light' }, { type: 'goStep', step: 'find' }])
  expect(s.message).toBeNull()
  expect(s.active).toBeNull()
})

test('reset forgets everything', () => {
  expect(evidenceReducer(run([...allTried, ...answer('moving')]), { type: 'reset' })).toEqual(initialEvidenceState())
})

test('finishing Find it after answering Say it closes the case', () => {
  // A child who answers Say it from a lesson link and then goes back to find the five clues must not get stuck.
  let s = run(answer('does'), atSay())
  expect(s.completed).toBe(false)
  s = run(
    [
      { type: 'goStep', step: 'find' },
      ...(['roundabout', 'lamp', 'radio', 'mug', 'trampoline'] as const).map((spot) => ({ type: 'tapSpot' as const, spot })),
    ],
    s,
  )
  expect(s.completed).toBe(true)
})

test('every line the guide can say in this activity is in the list that gets recorded', () => {
  const lines = settingLines(PLAYGROUND_COPY)
  expect(new Set(lines).size).toBe(lines.length)
  const said = new Set<string>()
  const walk = (state: EvidenceState, actions: EvidenceAction[]) =>
    actions.reduce((st, a) => {
      const next = evidenceReducer(st, a)
      said.add(evidenceLine(next))
      return next
    }, state)
  said.add(evidenceLine(s0))
  said.add(evidenceLine(initialEvidenceState({ tried: ['bell'], spotted: [] })))
  said.add(evidenceLine(atFind()))
  said.add(evidenceLine(atSay()))
  walk(s0, tryRight('band'))
  walk(s0, [{ type: 'act', object: 'torch' }, { type: 'pickCard', kind: 'sound' }, { type: 'pickCard', kind: 'shape' }, ...allTried, { type: 'act', object: 'bell' }])
  walk(atFind(), [
    { type: 'tapSpot', spot: 'lamp' },
    { type: 'tapSpot', spot: 'kite' },
    ...(['roundabout', 'lamp', 'radio', 'mug', 'trampoline'] as const).map((spot) => ({ type: 'tapSpot' as const, spot })),
  ])
  for (const spotted of [['movement'], ['movement', 'light'], ['movement', 'light', 'sound'], ['movement', 'light', 'sound', 'warming']] as const) {
    said.add(evidenceLine(run([{ type: 'goStep', step: 'find' }], initialEvidenceState({ tried: [], spotted: [...spotted] }))))
  }
  walk(atSay(), [{ type: 'clue' }, ...answer('moving'), ...answer('size'), ...answer('does')])
  walk(atSay(), [...answer('size')])
  walk(atSay(), [...answer('does')])
  said.add(evidenceLine({ ...run(answer('does'), atSay()), message: null }))
  expect([...said].filter((line) => !lines.includes(line))).toEqual([])
  expect(lines.filter((line) => !said.has(line))).toEqual([])
})

// The kitchen hunt: the same rules with its own things and wording ----------------------------

const kitchen = makeEvidenceReducer(KITCHEN, KITCHEN_COPY)
const cook = (actions: EvidenceAction[], from: EvidenceState = initialEvidenceState()) => actions.reduce(kitchen, from)
const kitchenLine = (state: EvidenceState) => evidenceLine(state, KITCHEN_COPY)

test('the kitchen hunt opens with its own invitation', () => {
  expect(kitchenLine(initialEvidenceState())).toBe('Tap something in the kitchen and see what happens.')
})

test.each([
  ['whisk', 'movement', 'Yes. The whisk moved round and round. Moving is evidence of energy.'],
  ['tap', 'movement', 'Yes. The water moved. Moving is evidence of energy.'],
  ['fridge', 'light', 'Yes. The fridge lit up inside. Light is evidence of energy.'],
  ['timer', 'sound', 'Yes. The timer made a sound. Sound is evidence of energy.'],
  ['pan', 'warming', 'Yes. The pan got warmer. Warming is evidence of energy.'],
  ['sponge', 'shape', 'Yes. The sponge changed shape. A change of shape is evidence of energy.'],
] as const)('in the kitchen the %s shows %s', (object, kind, line) => {
  const s = cook([{ type: 'act', object }, { type: 'pickCard', kind }])
  expect(s.tried).toEqual([object])
  expect(kitchenLine(s)).toBe(line)
})

test('the kitchen has its own things to find, five doing something and three at rest', () => {
  const s = cook([
    { type: 'goStep', step: 'find' },
    { type: 'tapSpot', spot: 'chair' },
    ...(['fan', 'lights', 'clock', 'toaster', 'dough'] as const).map((spot) => ({ type: 'tapSpot' as const, spot })),
  ])
  expect(s.spotted).toEqual(['movement', 'light', 'sound', 'warming', 'shape'])
  expect(s.wrongChecks).toBe(1)
})

test('the kitchen closes with a new case: light with nothing moving', () => {
  const at = cook([{ type: 'goStep', step: 'say' }], initialEvidenceState({ tried: [], spotted: ['movement', 'light', 'sound', 'warming', 'shape'] }))
  expect(kitchenLine(at)).toBe('The fridge light is on, but nothing in the fridge is moving. Is that evidence of energy?')
  const wrong = cook([{ type: 'chooseSay', answer: 'moving' }, { type: 'checkSay' }], at)
  expect(kitchenLine(wrong)).toBe('Movement is only one kind of evidence. What is the fridge doing?')
  const right = cook([{ type: 'chooseSay', answer: 'does' }, { type: 'checkSay' }], at)
  expect(right.completed).toBe(true)
  expect(kitchenLine(right)).toBe('Yes. Light is evidence of energy, even when nothing moves.')
})

test('the lines to record cover both hunts with nothing said twice', () => {
  const all = allEvidenceLines()
  expect(new Set(all).size).toBe(all.length)
  for (const line of [...settingLines(PLAYGROUND_COPY), ...settingLines(KITCHEN_COPY)]) expect(all).toContain(line)
})

// Answering from a lesson link is not the same as hunting for the clues.
test('the right answer before every clue is found leaves the case open, and says what is left', () => {
  const s = run(answer('does'), atSay())
  expect(s.completed).toBe(false)
  expect(evidenceLine({ ...s, message: null })).toBe(HUNT.say.nearly)
})

// Two things can show the same clue (the swing and the football both move). Once every kind of
// clue is found, the hunt moves on: a sixth tap that cannot find anything new is not required.
test('finding all five kinds of clue is enough, without trying every thing', () => {
  const oneEach = (['football', 'torch', 'bell', 'hands', 'band'] as const).flatMap(tryRight)
  const s = run(oneEach)
  expect(s.tried).not.toContain('swing')
  expect(evidenceLine({ ...s, message: null })).toBe(HUNT.try.allDone)
})
