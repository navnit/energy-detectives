import { COPY, tokensLine } from './copy'
import { tokensReducer, initialTokensState } from './state'
import type { TokensAction, TokensState } from './state'

const run = (actions: TokensAction[], from: TokensState = initialTokensState()) => actions.reduce(tokensReducer, from)
const play: TokensAction[] = [{ type: 'play' }, { type: 'playEnded' }]
const answers = (pairs: [string, string][]): TokensAction[] => pairs.map(([question, answer]) => ({ type: 'answer', question, answer }) as TokensAction)

test('step 1: a guess comes before watching, and watching tells where most went', () => {
  let s = run([{ type: 'play' }])
  expect(s.running).toBe(false)
  // Pick every box you think: tapping one again takes it back out.
  s = run([{ type: 'guess', out: 'sound' }, { type: 'guess', out: 'light' }, { type: 'guess', out: 'light' }], s)
  expect(s.guesses.swing).toEqual(['sound'])
  s = run(play, s)
  expect(s.watched).toEqual(['swing'])
  expect(tokensLine(s)).toBe(COPY.slow.result('swing'))
  s = run([{ type: 'next' }], s)
  expect(tokensLine(s)).toBe(COPY.slow.ask('bell'))
})

test('step 1: Next on the last case goes on to the fan', () => {
  let s = initialTokensState()
  for (let i = 0; i < 3; i++) s = run([{ type: 'guess', out: 'thermal' }, ...play, { type: 'next' }], s)
  expect(s.step).toBe('fan')
  expect(s.watched).toEqual(['swing', 'bell', 'ball'])
})

test('step 2: the fan questions wait for the fan, go in order, and hint at a wrong count', () => {
  let s = run([{ type: 'goStep', step: 'fan' }, ...answers([['air', 'n7']])])
  expect(s.answered).toEqual([])
  s = run([...play, ...answers([['want', 'kinetic'], ['air', 'n10']])], s)
  expect(s.answered).toEqual([])
  expect(tokensLine(s)).toBe(COPY.explain.hint('air', 'n10'))
  s = run(answers([['air', 'n7'], ['want', 'kinetic'], ['all', 'n10']]), s)
  expect(s.answered).toEqual(['air', 'want', 'all'])
})

test('step 3: two fans compared', () => {
  const s = run([{ type: 'goStep', step: 'fans' }, ...play, ...answers([['more', 'a'], ['cool', 'a']])])
  expect(tokensLine(s)).toBe(COPY.explain.right('cool'))
})

test('the case closes only when every step is done; otherwise Explain says what is left', () => {
  const explain: TokensAction[] = [
    { type: 'goStep', step: 'explain' },
    ...answers([['bell', 'soundWarming']]),
    { type: 'nextQuestion' },
    ...answers([['total', 'n10']]),
    { type: 'nextQuestion' },
    ...answers([['after', 'warmsRoom']]),
  ]
  let s = run(explain)
  expect(s.completed).toBe(false)
  expect(tokensLine({ ...s, message: null })).toBe(COPY.explain.nearly('slow'))
  s = initialTokensState({ watched: ['swing', 'bell', 'ball'], fan: true, fans: true })
  s = run(explain, s)
  expect(s.completed).toBe(true)
  expect(tokensLine({ ...s, message: null })).toBe(COPY.explain.doneLine)
})

test('a second wrong answer on the same question gets the stronger hint', () => {
  const s = run([{ type: 'goStep', step: 'explain' }, ...answers([['bell', 'destroyed'], ['bell', 'shaking']])])
  expect(tokensLine(s)).toBe(COPY.explain.hintMore('bell'))
  expect(s.wrongChecks).toBe(2)
})

test('a return visit opens on the first step not finished, with what was done', () => {
  const s = initialTokensState({ watched: ['swing', 'bell', 'ball'], fan: true })
  expect(s.step).toBe('fans')
  expect(s.answered).toEqual(['air', 'want', 'all'])
  expect(tokensLine(s)).toBe(COPY.welcomeBack)
})

test('nothing else happens while something is playing', () => {
  const s = run([{ type: 'guess', out: 'thermal' }, { type: 'play' }, { type: 'goStep', step: 'explain' }, { type: 'next' }])
  expect(s.step).toBe('slow')
  expect(s.caseAt).toBe(0)
})

test('returning after closing welcomes the child back as done, and tapping another step clears Welcome back', () => {
  const done = initialTokensState({ watched: ['swing', 'bell', 'ball'], fan: true, fans: true, completed: true })
  expect(done.completed).toBe(true)
  expect(tokensLine(done)).toBe(COPY.welcomeBackDone)
  const atFan = run([{ type: 'goStep', step: 'fan' }], done)
  expect(tokensLine(atFan)).not.toBe(COPY.welcomeBack)
})
