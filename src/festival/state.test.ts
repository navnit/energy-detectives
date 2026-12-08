import { COPY, festivalLine } from './copy'
import { STATION, STATION_ORDER } from './model'
import type { Station } from './model'
import { festivalReducer, initialFestivalState } from './state'
import type { FestivalAction, FestivalState } from './state'

const run = (actions: FestivalAction[], from: FestivalState = initialFestivalState()) => actions.reduce(festivalReducer, from)

const rightChain = (s: Station) => STATION[s].chains.findIndex((c) => c.kind === 'right')

/** Everything a station needs, done right. */
const ready = (s: Station): FestivalAction[] => [
  { type: 'goStep', step: s },
  { type: 'pickSource', source: STATION[s].source },
  { type: 'tryIt' },
  { type: 'tryEnded' },
  ...STATION[s].out.map((form) => ({ type: 'toggleTile', form }) as FestivalAction),
  { type: 'checkOutputs' },
  { type: 'pickChain', index: rightChain(s) },
]

// The festival opens on the lights, the first thing to get ready.
test('it opens on the lights, asking for an energy source', () => {
  const s = initialFestivalState()
  expect(s.step).toBe('lights')
  expect(festivalLine(s)).toBe(COPY.station.ask('lights'))
})

// A wrong source never runs: the reason is given at once, and the choice is marked.
test('a source that is not there tonight does not run, and says why', () => {
  const s = run([{ type: 'pickSource', source: 'socket' }, { type: 'tryIt' }])
  expect(s.running).toBe(false)
  expect(s.wrongSource).toBe('socket')
  expect(festivalLine(s)).toBe(COPY.station.wrongSource('lights', 'socket'))
})

// The questions about what comes out appear only after the child has seen it run.
test('what comes out is asked only after the station has run', () => {
  const before = run([{ type: 'toggleTile', form: 'light' }])
  expect(before.picked).toEqual([])
  const s = run([{ type: 'pickSource', source: 'battery' }, { type: 'tryIt' }])
  expect(s.running).toBe(true)
  const after = festivalReducer(s, { type: 'tryEnded' })
  expect(after.ran).toContain('lights')
  expect(festivalLine(after)).toBe(COPY.station.runs('lights'))
})

const ran = (s: Station) => run(ready(s).slice(0, 4))

// The extra output counts: light alone is not everything that comes out of the lights.
test('the wanted output alone is not enough: the warming comes out too', () => {
  const s = run([{ type: 'toggleTile', form: 'light' }, { type: 'checkOutputs' }], ran('lights'))
  expect(s.outputsRight).not.toContain('lights')
  expect(festivalLine(s)).toBe(COPY.station.missing('lights', 'thermal'))
  expect(s.wrongChecks).toBe(1)
})

// A tile that does not come out is marked where it is.
test('a tile that does not come out is marked and named', () => {
  const s = run([{ type: 'toggleTile', form: 'light' }, { type: 'toggleTile', form: 'sound' }, { type: 'checkOutputs' }], ran('lights'))
  expect(s.wrongTile).toBe('sound')
  expect(festivalLine(s)).toBe(COPY.station.notOut('lights', 'sound'))
})

test('a second slip on the same question gets a bigger hint', () => {
  const s = run([{ type: 'toggleTile', form: 'light' }, { type: 'checkOutputs' }, { type: 'checkOutputs' }], ran('lights'))
  expect(festivalLine(s)).toBe(COPY.station.outputsMore('lights'))
})

// Changing a tile clears the mark, so the child sees their new choice, not the old feedback.
test('toggling a tile clears the last feedback', () => {
  const s = run([{ type: 'toggleTile', form: 'sound' }, { type: 'checkOutputs' }, { type: 'toggleTile', form: 'sound' }], ran('lights'))
  expect(s.wrongTile).toBeNull()
  expect(s.picked).toEqual([])
})

test('the chain question comes once everything that comes out is found', () => {
  const s = run(ready('lights').slice(0, -1))
  expect(s.outputsRight).toContain('lights')
  expect(festivalLine(s)).toBe(COPY.station.outRight('lights'))
  const wrong = festivalReducer(s, { type: 'pickChain', index: STATION.lights.chains.findIndex((c) => c.kind === 'order') })
  expect(wrong.wrongChain).not.toBeNull()
  expect(festivalLine(wrong)).toBe(COPY.station.chainHint('lights', 'order'))
})

test('a right chain makes the station ready', () => {
  const s = run(ready('lights'))
  expect(s.ready).toEqual(['lights'])
  expect(s.wrongChecks).toBe(0)
  expect(festivalLine(s)).toBe(COPY.station.chainRight('lights'))
})

// Every station can be opened at any time; the festival waits until all three are ready.
test('the festival cannot start until all three are ready', () => {
  const s = run([...ready('lights'), { type: 'goStep', step: 'festival' }, { type: 'start' }])
  expect(s.playing).toBe(false)
  expect(festivalLine(s)).toBe(COPY.festival.notReady)
  expect(s.completed).toBe(false)
})

test('starting the festival with everything ready closes the case', () => {
  const s = run([...STATION_ORDER.flatMap(ready), { type: 'goStep', step: 'festival' }])
  expect(festivalLine(s)).toBe(COPY.festival.startAsk)
  const playing = festivalReducer(s, { type: 'start' })
  expect(playing.playing).toBe(true)
  const done = festivalReducer(playing, { type: 'startEnded' })
  expect(done.completed).toBe(true)
  expect(festivalLine(done)).toBe(COPY.doneLine)
})

test('Next goes on to the following step', () => {
  const s = run([...ready('lights'), { type: 'next' }])
  expect(s.step).toBe('music')
  expect(s.source).toBeNull()
  expect(run([{ type: 'goStep', step: 'ride' }, { type: 'next' }]).step).toBe('festival')
})

// A station that is ready opens showing how it was done, with nothing to redo.
test('a ready station shows its answers when it is opened again', () => {
  const s = run([...ready('lights'), { type: 'goStep', step: 'music' }, { type: 'goStep', step: 'lights' }])
  expect(s.source).toBe('battery')
  expect(s.picked).toEqual(STATION.lights.out)
  expect(festivalLine(s)).toBe(COPY.station.ready('lights'))
})

test('a returning child is welcomed back, and told when the case was closed before', () => {
  expect(festivalLine(initialFestivalState({ ready: ['lights'] }))).toBe(COPY.welcomeBack)
  const closed = initialFestivalState({ ready: ['lights', 'music', 'ride'], completed: true })
  expect(closed.ready).toEqual(STATION_ORDER)
  expect(festivalLine(closed)).toBe(COPY.welcomeBackDone)
})

test('taps are ignored while a station runs', () => {
  const s = run([{ type: 'pickSource', source: 'battery' }, { type: 'tryIt' }, { type: 'goStep', step: 'music' }])
  expect(s.step).toBe('lights')
})
