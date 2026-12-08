import { COPY, sortLine } from './copy'
import { CARD_ORDER } from './model'
import { initialSortState, sortReducer } from './state'
import type { SortAction, SortState } from './state'

const run = (actions: SortAction[], from: SortState = initialSortState()) => actions.reduce(sortReducer, from)
const sortStep = () => run([{ type: 'goStep', step: 'sort' }])

describe('step 1, let it go', () => {
  test('tapping a thing asks what it could do; it can only be let go after a prediction', () => {
    let s = run([{ type: 'choose', thing: 'ball' }])
    expect(sortLine(s)).toBe(COPY.release.ask('ball'))
    s = run([{ type: 'letGo' }], s)
    expect(s.released).toEqual([])
    s = run([{ type: 'predict', guess: 'stays' }, { type: 'letGo' }], s)
    expect(s.released).toEqual(['ball'])
    expect(sortLine(s)).toBe(COPY.release.released('ball', 'stays'))
  })

  test('a prediction is never counted as a mistake: this step is for noticing', () => {
    const s = run([{ type: 'choose', thing: 'band' }, { type: 'predict', guess: 'stays' }, { type: 'letGo' }])
    expect(s.wrongChecks).toBe(0)
  })

  test('choosing another thing starts a fresh prediction', () => {
    const s = run([{ type: 'choose', thing: 'ball' }, { type: 'predict', guess: 'could' }, { type: 'choose', thing: 'band' }])
    expect(s.guess).toBeNull()
  })

  test('a thing already let go can be watched again without a new prediction', () => {
    const s = run([{ type: 'choose', thing: 'ball' }, { type: 'predict', guess: 'could' }, { type: 'letGo' }, { type: 'choose', thing: 'band' }, { type: 'choose', thing: 'ball' }])
    expect(sortLine(s)).toBe(COPY.release.already)
    const again = run([{ type: 'letGo' }], s)
    expect(again.plays.ball).toBe(s.plays.ball + 1)
  })

  test('after all four, the guide explains stored energy and the word potential', () => {
    const s = run(
      (['ball', 'band', 'battery', 'banana'] as const).flatMap((thing) => [
        { type: 'choose', thing } as const,
        { type: 'predict', guess: 'could' } as const,
        { type: 'letGo' } as const,
      ]),
    )
    expect(s.released).toHaveLength(4)
    expect(scanAll(s)).toBe(COPY.release.allDone)
    expect(COPY.release.allDone).toMatch(/potential means/)
  })
})

/** The usual line once nothing is being shown. */
const scanAll = (s: SortState) => sortLine({ ...s, message: null, active: null })

describe('step 2, sort them', () => {
  test('the first card is the raised ball, and it is waiting', () => {
    const s = run([{ type: 'place', pile: 'waiting' }], sortStep())
    expect(s.sorted).toEqual(['raised-ball'])
    expect(sortLine(s)).toBe(COPY.sort.right('raised-ball'))
  })

  test('a wrong pile is marked and counted, and the card stays', () => {
    const s = run([{ type: 'place', pile: 'happening' }], sortStep())
    expect(s.sorted).toEqual([])
    expect(s.wrongPile).toBe('happening')
    expect(s.wrongChecks).toBe(1)
    expect(sortLine(s)).toBe(COPY.sort.wrong('raised-ball'))
  })

  test('the warm cup under Waiting gets the redirection about jiggling particles', () => {
    const at = initialSortState({ sorted: CARD_ORDER.slice(0, 5) })
    const s = run([{ type: 'goStep', step: 'sort' }, { type: 'place', pile: 'waiting' }], at)
    expect(s.card).toBe(5)
    expect(sortLine(s)).toBe(COPY.sort.wrong('warm-cup'))
    expect(COPY.sort.wrong('warm-cup')).toMatch(/jiggling right now/)
  })

  test('Next card only deals once this card is sorted', () => {
    let s = run([{ type: 'nextCard' }], sortStep())
    expect(s.card).toBe(0)
    s = run([{ type: 'place', pile: 'waiting' }, { type: 'nextCard' }], s)
    expect(s.card).toBe(1)
    expect(s.wrongPile).toBeNull()
  })

  test('sorting every card closes the case', () => {
    let s = run([{ type: 'goStep', step: 'sort' }], initialSortState({ released: ['ball', 'band', 'battery', 'banana'] }))
    for (const [i, card] of CARD_ORDER.entries()) {
      if (i > 0) s = run([{ type: 'nextCard' }], s)
      s = run([{ type: 'place', pile: ['raised-ball', 'battery', 'banana', 'band'].includes(card) ? 'waiting' : 'happening' }], s)
    }
    expect(s.sorted).toHaveLength(CARD_ORDER.length)
    expect(s.completed).toBe(true)
    expect(scanAll(s)).toBe(COPY.sort.doneLine)
    // (This run started with all four already let go.)
  })
})

test('saved progress puts the child back where they were', () => {
  const s = initialSortState({ released: ['ball'], sorted: ['raised-ball', 'rolling-ball'] })
  expect(s.card).toBe(2)
  expect(s.memory.returning).toBe(true)
  expect(sortLine(s)).toBe(COPY.release.welcomeBack)
})

test('reset clears everything', () => {
  expect(run([{ type: 'choose', thing: 'ball' }, { type: 'reset' }])).toEqual(initialSortState())
})

test('letting one thing go replays only that thing', () => {
  // Each thing counts its own plays, so the ball does not roll again when the band is let go.
  const s = run([
    { type: 'choose', thing: 'ball' },
    { type: 'predict', guess: 'could' },
    { type: 'letGo' },
    { type: 'choose', thing: 'band' },
    { type: 'predict', guess: 'could' },
    { type: 'letGo' },
  ])
  expect(s.plays).toEqual({ ball: 1, band: 1, battery: 0, banana: 0 })
})

test('the case closes only when the four are let go as well as every card sorted', () => {
  // The first step is where "potential" is taught; sorting alone is not the whole activity.
  let s = initialSortState({ sorted: CARD_ORDER.slice(0, -1) })
  s = run([{ type: 'goStep', step: 'sort' }, { type: 'place', pile: 'happening' }], s)
  expect(s.sorted).toHaveLength(CARD_ORDER.length)
  expect(s.completed).toBe(false)
  expect(sortLine({ ...s, message: null })).toBe(COPY.sort.letGoFirst)
  s = run(
    (['ball', 'band', 'battery', 'banana'] as const).flatMap((thing) => [
      { type: 'choose', thing } as const,
      { type: 'predict', guess: 'could' } as const,
      { type: 'letGo' } as const,
    ]),
    { ...s, step: 'release' },
  )
  expect(s.completed).toBe(true)
})

// A child who closed this case before is told so when they come back, not greeted as if halfway.
test('coming back to a closed case says it was closed before', () => {
  const back = initialSortState({ released: ['ball', 'band', 'battery', 'banana'], sorted: [...CARD_ORDER] })
  expect(sortLine(back)).toBe(COPY.sort.welcomeBackDone)
})
