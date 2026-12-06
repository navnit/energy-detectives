import { COPY, chainLine } from './copy'
import { ROUND, ROUND_ORDER } from './model'
import type { RoundId } from './model'
import { chainReducer, initialChainState } from './state'
import type { ChainAction, ChainState } from './state'

const run = (actions: ChainAction[], from: ChainState = initialChainState()) => actions.reduce(chainReducer, from)

/** Solves whatever round is on screen. */
function solve(s: ChainState): ChainState {
  const r = ROUND[s.round]
  if (r.step === 'gap') return run([{ type: 'place', form: r.chain[r.gap!] }], s)
  if (r.step === 'fix') {
    let t = s
    for (let i = 0; i < r.chain.length; i++) {
      const at = t.slots.indexOf(r.chain[i])
      if (at !== i) t = run([{ type: 'tapSpace', index: i }, { type: 'tapSpace', index: at }], t)
    }
    return run([{ type: 'check' }], t)
  }
  const forms = r.step === 'branch' ? r.chain.slice(1) : r.chain
  return run([...forms.map((form) => ({ type: 'place', form }) as ChainAction), { type: 'check' }], s)
}

test('build: tiles fill the spaces in order; check finds the first space out of place', () => {
  let s = run([{ type: 'place', form: 'light' }, { type: 'place', form: 'electrical' }, { type: 'check' }])
  expect(s.wrongAt).toBe(0)
  expect(chainLine(s)).toBe(COPY.hint.start)
  s = run([{ type: 'tapSpace', index: 0 }, { type: 'place', form: 'electrical' }, { type: 'tapSpace', index: 1 }, { type: 'place', form: 'light' }, { type: 'check' }], s)
  expect(s.done).toEqual(['lamp'])
  expect(chainLine(s)).toBe(COPY.right('lamp'))
})

test('check with an empty space asks for every space first', () => {
  expect(chainLine(run([{ type: 'place', form: 'electrical' }, { type: 'check' }]))).toBe(COPY.hint.fillAll)
})

test('a wrong middle tile gets the middle hint', () => {
  const s = run([{ type: 'goStep', step: 'build' }], initialChainState({ done: ['lamp', 'fall'] }))
  const t = run([{ type: 'place', form: 'chemical' }, { type: 'place', form: 'light' }, { type: 'place', form: 'electrical' }, { type: 'check' }], s)
  expect(t.wrongAt).toBe(1)
  expect(chainLine(t)).toBe(COPY.hint.middle)
})

test('a missing link is checked as soon as a tile goes in', () => {
  let s = run([{ type: 'goStep', step: 'gap' }])
  s = run([{ type: 'place', form: 'sound' }], s)
  expect(chainLine(s)).toBe(COPY.hint.gap)
  s = run([{ type: 'place', form: 'electrical' }], s)
  expect(s.done).toContain('torchGap')
})

test('fix it: two taps swap two tiles', () => {
  let s = run([{ type: 'goStep', step: 'fix' }])
  expect(s.slots).toEqual(['light', 'chemical', 'electrical'])
  s = run([{ type: 'tapSpace', index: 0 }, { type: 'tapSpace', index: 1 }], s)
  expect(s.slots).toEqual(['chemical', 'light', 'electrical'])
})

test('branch: the input is fixed, and the outputs go in any order', () => {
  let s = run([{ type: 'goStep', step: 'branch' }])
  s = run([{ type: 'tapSpace', index: 0 }], s)
  expect(s.slots[0]).toBe('electrical')
  s = run([{ type: 'place', form: 'thermal' }, { type: 'place', form: 'kinetic' }, { type: 'place', form: 'sound' }, { type: 'check' }], s)
  expect(s.done).toContain('mixer')
})

test('every round solved closes the case', () => {
  let s = initialChainState()
  for (let i = 0; i < ROUND_ORDER.length; i++) {
    s = solve(s)
    expect(s.done).toContain(s.round as RoundId)
    if (i < ROUND_ORDER.length - 1) s = run([{ type: 'next' }], s)
  }
  expect(s.completed).toBe(true)
  expect(chainLine({ ...s, message: null })).toBe(COPY.doneLine)
})

test('solving branch first wraps Next to an open round instead of dead-ending', () => {
  let s = run([{ type: 'goStep', step: 'branch' }])
  s = solve(s)
  expect(s.completed).toBe(false)
  s = run([{ type: 'next' }], s)
  expect(s.step).toBe('build')
  expect(s.round).toBe('lamp')
})
