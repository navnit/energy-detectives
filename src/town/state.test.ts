import { allTownLines } from './copy'
import { COPY, townLine } from './copy'
import { chainOptions } from './model'
import { initialTownState, townReducer } from './state'
import type { TownAction, TownState } from './state'

const run = (actions: TownAction[], from: TownState = initialTownState()) => actions.reduce(townReducer, from)
const tryPair = (source: string, device: string): TownAction[] => [
  { type: 'pickSource', source },
  { type: 'pickDevice', device },
  { type: 'tryIt' },
  { type: 'tryEnded' },
] as TownAction[]
const rightChain = (s: TownState): TownAction => ({ type: 'pickChain', index: chainOptions(s.working[s.job]!).findIndex((o) => o.right) })

test('the town opens on its map, and a place opens its job', () => {
  let s = initialTownState()
  expect(s.step).toBe('town')
  expect(townLine(s)).toBe(COPY.town.intro)
  s = run([{ type: 'openJob', job: 'torch' }], s)
  expect(s.step).toBe('fix')
  expect(townLine(s)).toBe(COPY.fix.ask('torch'))
})

test('Try it waits for both a source and a device', () => {
  const s = run([{ type: 'openJob', job: 'torch' }, { type: 'pickSource', source: 'battery' }, { type: 'tryIt' }])
  expect(s.running).toBe(false)
})

test('a wrong device says what it gives out; a wrong source says why it cannot work here', () => {
  let s = run([{ type: 'openJob', job: 'torch' }, ...tryPair('battery', 'fan')])
  expect(townLine(s)).toBe(COPY.fix.wrongDevice('fan'))
  expect(s.lastTry).toEqual({ works: false, wrong: 'device' })
  s = run(tryPair('socket', 'torch'), s)
  expect(townLine(s)).toBe(COPY.fix.wrongSource('torch', 'socket'))
})

test('a pair that works fixes the job, then its chain is chosen', () => {
  let s = run([{ type: 'openJob', job: 'bell' }, ...tryPair('socket', 'bell')])
  expect(s.working.bell).toBe('bell:socket')
  expect(townLine(s)).toBe(COPY.fix.works('bell'))
  const wrong = chainOptions('bell:socket').findIndex((o) => o.kind === 'order')
  s = run([{ type: 'pickChain', index: wrong }], s)
  expect(townLine(s)).toBe(COPY.fix.chainHint.order)
  s = run([rightChain(s)], s)
  expect(s.chained).toEqual(['bell:socket'])
  expect(townLine(s)).toBe(COPY.fix.chainRight('bell:socket'))
})

// Another scientifically valid solution is just as right, and its own chain is asked for.
test('the bell from a battery is right too, with its own chain', () => {
  const s = run([{ type: 'openJob', job: 'bell' }, ...tryPair('battery', 'bell')])
  expect(s.working.bell).toBe('bell:battery')
})

test('Next job goes to the next job not done, and the case closes when all seven are done', () => {
  const pairs = { sign: ['solar', 'lamp'], torch: ['battery', 'torch'], bell: ['socket', 'bell'], pump: ['wind', 'pump'], cart: ['spring', 'cart'], cool: ['socket', 'fan'], village: ['tank', 'generator'] } as const
  let s = run([{ type: 'goStep', step: 'fix' }])
  for (let i = 0; i < 7; i++) {
    const [source, device] = pairs[s.job]
    s = run([...tryPair(source, device)], s)
    s = run([rightChain(s)], s)
    if (i < 6) s = run([{ type: 'nextJob' }], s)
  }
  expect(s.completed).toBe(true)
  s = run([{ type: 'nextJob' }], s)
  expect(s.step).toBe('town')
  expect(townLine({ ...s, message: null })).toBe(COPY.doneLine)
})

test('a return visit keeps the jobs done and their chains', () => {
  const s = initialTownState({ fixed: ['bell:battery', 'cart:ramp'] })
  expect(s.working).toEqual({ bell: 'bell:battery', cart: 'cart:ramp' })
  expect(s.chained).toEqual(['bell:battery', 'cart:ramp'])
  expect(townLine(s)).toBe(COPY.town.welcomeBack)
})

test('nothing can be picked while it is being tried', () => {
  const s = run([{ type: 'openJob', job: 'sign' }, { type: 'pickSource', source: 'solar' }, { type: 'pickDevice', device: 'lamp' }, { type: 'tryIt' }, { type: 'pickSource', source: 'battery' }])
  expect(s.source).toBe('solar')
})

// Every line in the list is recorded in every voice, so a line the guide can never say is not in it.
test('the lines to record are only ones the guide can say', () => {
  expect(allTownLines()).not.toContain('A torch gives out light. Is that what this job needs?')
  expect(allTownLines()).not.toContain('A generator makes electricity from moving water. Is that what this job needs?')
})
