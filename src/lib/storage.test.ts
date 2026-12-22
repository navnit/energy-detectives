import {
  DEFAULT_SAVED,
  activityStatus,
  caseAfter,
  loadSaved,
  rampStatus,
  saveSaved,
  withoutActivityProgress,
  withoutProgress,
} from './storage'
import type { Saved } from './storage'

const holding = (value: string | null) => ({ getItem: () => value })

test('returns defaults when nothing is stored', () => {
  expect(loadSaved(holding(null))).toEqual(DEFAULT_SAVED)
})

test('returns defaults when getItem throws', () => {
  const broken = {
    getItem: () => {
      throw new Error('blocked')
    },
  }
  expect(loadSaved(broken)).toEqual(DEFAULT_SAVED)
})

test('returns defaults when the value is not JSON', () => {
  expect(loadSaved(holding('not json{'))).toEqual(DEFAULT_SAVED)
})

test('returns defaults when the version is not 1', () => {
  expect(loadSaved(holding('{"v":0}'))).toEqual(DEFAULT_SAVED)
})

test.each(['null', '42', '"text"', '[]'])('returns defaults when the value is %s', (junk) => {
  expect(loadSaved(holding(junk))).toEqual(DEFAULT_SAVED)
})

test('fills in missing parts from the defaults', () => {
  expect(loadSaved(holding('{"v":1,"support":"reduced"}'))).toEqual({ ...DEFAULT_SAVED, support: 'reduced' })
})

test('ignores a support value it does not know', () => {
  expect(loadSaved(holding('{"v":1,"support":"lots"}')).support).toBe('full')
})

test('drops unknown and repeated start names from tested', () => {
  const stored = JSON.stringify({ v: 1, support: 'full', ramp: { tested: ['medium', 'sideways', 'medium', 7], completed: false, clean: false } })
  expect(loadSaved(holding(stored)).ramp.tested).toEqual(['medium'])
})

test('saveSaved swallows a throwing setItem', () => {
  const full = {
    setItem: () => {
      throw new Error('quota')
    },
  }
  expect(() => saveSaved(DEFAULT_SAVED, full)).not.toThrow()
})

test('round trip', () => {
  const box = new Map<string, string>()
  const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }
  const saved: Saved = {
    v: 1,
    support: 'reduced',
    voice: 'bramble',
    readAloud: 'ask',
    motion: 'calm',
    sounds: 'off',
    ramp: { tested: ['low', 'high'], completed: true, clean: true },
    evidence: { tried: ['bell', 'torch'], spotted: ['movement'], completed: false, clean: false },
    kitchen: { tried: ['tap'], spotted: [], completed: false, clean: false },
    scan: { scanned: ['lamp', 'battery'], named: ['football'], solved: ['fan'], completed: false, clean: false },
    sort: { released: ['band'], sorted: ['raised-ball'], completed: false, clean: false },
    launcher: { tried: ['lot'], completed: false, clean: false },
    windup: { tried: [2], completed: false, clean: false },
    torch: { tried: ['big', 'medium'], completed: false, clean: false },
    fuel: { tried: ['apple'], completed: false, clean: false },
    follow: { solved: ['marbles'], completed: false, clean: false },
    shift: { done: ['machine:light'], completed: false, clean: false },
    chain: { done: ['lamp'], completed: false, clean: false },
    car: { found: ['wheels'], rolled: true, counted: false, floors: false, completed: false, clean: false },
    tokens: { watched: ['bell'], fan: false, fans: false, completed: false, clean: false },
    town: { fixed: ['bell:battery'], completed: false, clean: false },
    festival: { ready: ['lights'], completed: false, clean: false },
  }
  saveSaved(saved, storage)
  expect([...box.keys()]).toEqual(['energy-detectives'])
  expect(loadSaved(storage)).toEqual(saved)
})

test('loading never hands back the shared default object', () => {
  const a = loadSaved(holding(null))
  a.ramp.tested.push('low')
  expect(loadSaved(holding(null)).ramp.tested).toEqual([])
})

test.each([
  [{ tested: [], completed: false, clean: false }, 'not-tried'],
  [{ tested: ['low'], completed: false, clean: false }, 'practising'],
  [{ tested: ['low'], completed: true, clean: false }, 'practising'],
  [{ tested: ['low', 'high'], completed: true, clean: true }, 'alone'],
  [{ tested: [], completed: true, clean: true }, 'not-tried'],
] as const)('status %o is %s', (ramp, status) => {
  expect(rampStatus({ ...DEFAULT_SAVED, ramp: { ...ramp, tested: [...ramp.tested] } })).toBe(status)
})

test('no voice is chosen until someone picks one', () => {
  expect(loadSaved(holding(null)).voice).toBeNull()
  expect(loadSaved(holding('{"v":1,"support":"full"}')).voice).toBeNull()
})

test('a chosen voice is kept', () => {
  expect(loadSaved(holding('{"v":1,"voice":"meera"}')).voice).toBe('meera')
})

test.each(['42', 'null', '["hazel"]', '""'])('a voice stored as %s is ignored', (junk) => {
  expect(loadSaved(holding(`{"v":1,"voice":${junk}}`)).voice).toBeNull()
})

test('lines are read aloud and movement is on until someone changes them', () => {
  expect(loadSaved(holding(null))).toMatchObject({ readAloud: 'auto', motion: 'full' })
})

test('read-aloud and movement choices are kept', () => {
  expect(loadSaved(holding('{"v":1,"readAloud":"ask","motion":"calm"}'))).toMatchObject({ readAloud: 'ask', motion: 'calm' })
})

test('unknown read-aloud and movement values are ignored', () => {
  expect(loadSaved(holding('{"v":1,"readAloud":"loud","motion":7}'))).toMatchObject({ readAloud: 'auto', motion: 'full' })
  // Sound effects are on unless a grown-up switched them off.
  expect(loadSaved(holding('{"v":1,"sounds":"loud"}')).sounds).toBe('on')
  expect(loadSaved(holding('{"v":1,"sounds":"off"}')).sounds).toBe('off')
})

test('clearing for a new student removes the tries and the finding, and keeps the device settings', () => {
  const used: Saved = {
    v: 1,
    support: 'reduced',
    voice: 'meera',
    readAloud: 'ask',
    motion: 'calm',
    sounds: 'off',
    ramp: { tested: ['medium', 'high'], completed: true, clean: true },
    evidence: { tried: ['football'], spotted: ['movement', 'light'], completed: true, clean: false },
    kitchen: { tried: ['pan'], spotted: [], completed: false, clean: false },
    scan: { scanned: ['apple'], named: ['soup'], solved: [], completed: false, clean: false },
    sort: { released: ['ball'], sorted: [], completed: false, clean: false },
    launcher: { tried: ['more'], completed: true, clean: false },
    windup: { tried: [1, 3], completed: false, clean: false },
    torch: { tried: ['tiny'], completed: false, clean: false },
    fuel: { tried: ['banana'], completed: false, clean: false },
    follow: { solved: ['kick'], completed: false, clean: false },
    shift: { done: ['which:fall'], completed: false, clean: false },
    chain: { done: ['mixer'], completed: false, clean: false },
    car: { found: ['sound'], rolled: true, counted: true, floors: true, completed: false, clean: false },
    tokens: { watched: ['swing'], fan: true, fans: false, completed: false, clean: false },
    town: { fixed: ['cart:ramp'], completed: false, clean: false },
    festival: { ready: ['music', 'ride'], completed: false, clean: false },
  }
  const fresh = withoutProgress(used)
  expect(fresh).toEqual({
    ...used,
    ramp: { tested: [], completed: false, clean: false },
    evidence: { tried: [], spotted: [], completed: false, clean: false },
    kitchen: { tried: [], spotted: [], completed: false, clean: false },
    scan: { scanned: [], named: [], solved: [], completed: false, clean: false },
    sort: { released: [], sorted: [], completed: false, clean: false },
    launcher: { tried: [], completed: false, clean: false },
    windup: { tried: [], completed: false, clean: false },
    torch: { tried: [], completed: false, clean: false },
    fuel: { tried: [], completed: false, clean: false },
    follow: { solved: [], completed: false, clean: false },
    shift: { done: [], completed: false, clean: false },
    chain: { done: [], completed: false, clean: false },
    car: { found: [], rolled: false, counted: false, floors: false, completed: false, clean: false },
    tokens: { watched: [], fan: false, fans: false, completed: false, clean: false },
    town: { fixed: [], completed: false, clean: false },
    festival: { ready: [], completed: false, clean: false },
  })
  expect(activityStatus(fresh, 'evidence')).toBe('not-tried')
  expect(rampStatus(fresh)).toBe('not-tried')
})

test('clearing does not change the saved record it was given, or the shared defaults', () => {
  const used: Saved = { ...DEFAULT_SAVED, ramp: { tested: ['low'], completed: true, clean: false } }
  const fresh = withoutProgress(used)
  expect(used.ramp.tested).toEqual(['low'])
  fresh.ramp.tested.push('high')
  expect(DEFAULT_SAVED.ramp.tested).toEqual([])
})

test('clearing one activity removes its tries and finding and keeps the device settings', () => {
  const used: Saved = {
    ...DEFAULT_SAVED,
    support: 'reduced',
    voice: 'bramble',
    ramp: { tested: ['medium', 'high'], completed: true, clean: true },
  }
  const fresh = withoutActivityProgress(used, 'ramp')
  expect(fresh).toEqual({ ...used, ramp: { tested: [], completed: false, clean: false } })
  expect(used.ramp.tested).toEqual(['medium', 'high'])
})

test('Evidence Hunt progress starts empty and is read back', () => {
  expect(loadSaved(holding(null)).evidence).toEqual({ tried: [], spotted: [], completed: false, clean: false })
  const stored = JSON.stringify({ v: 1, evidence: { tried: ['bell', 'swing'], spotted: ['light'], completed: true, clean: true } })
  expect(loadSaved(holding(stored)).evidence).toEqual({ tried: ['bell', 'swing'], spotted: ['light'], completed: true, clean: true })
})

test('unknown things and kinds are dropped from Evidence Hunt progress', () => {
  const stored = JSON.stringify({ v: 1, evidence: { tried: ['bell', 'dragon', 'bell', 3], spotted: ['light', 'magic'], completed: 'yes' } })
  expect(loadSaved(holding(stored)).evidence).toEqual({ tried: ['bell'], spotted: ['light'], completed: false, clean: false })
})

test('a record saved before Evidence Hunt existed still loads', () => {
  const old = JSON.stringify({ v: 1, support: 'reduced', ramp: { tested: ['high'], completed: true, clean: true } })
  const loaded = loadSaved(holding(old))
  expect(loaded.ramp.tested).toEqual(['high'])
  expect(loaded.evidence.tried).toEqual([])
})

test.each([
  [{ tried: [], spotted: [], completed: false, clean: false }, 'not-tried'],
  [{ tried: ['bell'], spotted: [], completed: false, clean: false }, 'practising'],
  [{ tried: [], spotted: ['light'], completed: false, clean: false }, 'practising'],
  [{ tried: ['bell'], spotted: ['light'], completed: true, clean: false }, 'practising'],
  [{ tried: ['bell'], spotted: ['light'], completed: true, clean: true }, 'alone'],
] as const)('Evidence Hunt progress %o reads %s', (evidence, status) => {
  const saved: Saved = { ...DEFAULT_SAVED, evidence: { ...evidence, tried: [...evidence.tried], spotted: [...evidence.spotted] } }
  expect(activityStatus(saved, 'evidence')).toBe(status)
})

test('clearing one activity leaves the other alone', () => {
  const used: Saved = {
    ...DEFAULT_SAVED,
    ramp: { tested: ['high'], completed: true, clean: true },
    evidence: { tried: ['bell'], spotted: ['sound'], completed: false, clean: false },
  }
  expect(withoutActivityProgress(used, 'evidence').ramp).toEqual(used.ramp)
  expect(withoutActivityProgress(used, 'evidence').evidence).toEqual(DEFAULT_SAVED.evidence)
  expect(withoutActivityProgress(used, 'ramp').evidence).toEqual(used.evidence)
  expect(activityStatus(used, 'ramp')).toBe(rampStatus(used))
})

test('Kitchen Clues progress is saved separately from Evidence Hunt', () => {
  expect(loadSaved(holding(null)).kitchen).toEqual({ tried: [], spotted: [], completed: false, clean: false })
  const stored = JSON.stringify({
    v: 1,
    evidence: { tried: ['bell'], spotted: [], completed: false, clean: false },
    kitchen: { tried: ['whisk', 'bell', 'pan'], spotted: ['light', 'sound'], completed: true, clean: true },
  })
  const loaded = loadSaved(holding(stored))
  // A playground thing is not a kitchen thing, so it is dropped from the kitchen's list.
  expect(loaded.kitchen).toEqual({ tried: ['whisk', 'pan'], spotted: ['light', 'sound'], completed: true, clean: true })
  expect(activityStatus(loaded, 'kitchen')).toBe('alone')
  expect(activityStatus(loaded, 'evidence')).toBe('practising')
})

test('clearing for a new student clears Kitchen Clues too, and clearing one hunt leaves the other', () => {
  const used: Saved = {
    ...DEFAULT_SAVED,
    evidence: { tried: ['bell'], spotted: [], completed: false, clean: false },
    kitchen: { tried: ['whisk'], spotted: ['movement'], completed: false, clean: false },
  }
  expect(withoutProgress(used).kitchen).toEqual(DEFAULT_SAVED.kitchen)
  expect(withoutActivityProgress(used, 'kitchen').evidence).toEqual(used.evidence)
  expect(withoutActivityProgress(used, 'evidence').kitchen).toEqual(used.kitchen)
})

test('Scan the Town progress starts empty, keeps only what it knows, and is read back', () => {
  expect(loadSaved(holding(null)).scan).toEqual({ scanned: [], named: [], solved: [], completed: false, clean: false })
  const stored = JSON.stringify({
    v: 1,
    scan: { scanned: ['lamp', 'swing', 'lamp', 'apple'], named: ['torch', 'pan'], solved: ['tv', 'radio'], completed: true, clean: true },
  })
  const loaded = loadSaved(holding(stored))
  expect(loaded.scan).toEqual({ scanned: ['lamp', 'apple'], named: ['torch'], solved: ['tv'], completed: true, clean: true })
  expect(activityStatus(loaded, 'scan')).toBe('alone')
})

test('Scan the Town counts as started once anything is scanned, named or solved', () => {
  const scan = { scanned: [], named: [], solved: [], completed: false, clean: false }
  expect(activityStatus({ ...DEFAULT_SAVED, scan }, 'scan')).toBe('not-tried')
  expect(activityStatus({ ...DEFAULT_SAVED, scan: { ...scan, named: ['bell' as const] } }, 'scan')).toBe('practising')
})

test('clearing for a new student clears Scan the Town too', () => {
  const used: Saved = { ...DEFAULT_SAVED, scan: { scanned: ['lamp'], named: [], solved: [], completed: false, clean: false } }
  expect(withoutProgress(used).scan).toEqual(DEFAULT_SAVED.scan)
  expect(withoutActivityProgress(used, 'scan').scan).toEqual(DEFAULT_SAVED.scan)
})

test('Waiting or Happening? progress keeps only what it knows, and counts as started once anything is done', () => {
  expect(loadSaved(holding(null)).sort).toEqual({ released: [], sorted: [], completed: false, clean: false })
  const stored = JSON.stringify({ v: 1, sort: { released: ['band', 'kite'], sorted: ['lamp', 'lamp', 'toaster'], completed: false, clean: false } })
  const loaded = loadSaved(holding(stored))
  expect(loaded.sort).toEqual({ released: ['band'], sorted: ['lamp'], completed: false, clean: false })
  expect(activityStatus(loaded, 'sort')).toBe('practising')
  expect(activityStatus(DEFAULT_SAVED, 'sort')).toBe('not-tried')
})

test('Elastic Launcher progress keeps only squashes it knows, and counts as started after a launch', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, launcher: { tried: ['lot', 'huge', 'lot'], completed: true, clean: true } })))
  expect(loaded.launcher).toEqual({ tried: ['lot'], completed: true, clean: true })
  expect(activityStatus(loaded, 'launcher')).toBe('alone')
  expect(activityStatus(DEFAULT_SAVED, 'launcher')).toBe('not-tried')
})

test('Wind-up Toy progress keeps only one, two or three turns', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, windup: { tried: [3, 7, '1', 3, 1], completed: false, clean: false } })))
  expect(loaded.windup).toEqual({ tried: [3, 1], completed: false, clean: false })
  expect(activityStatus(loaded, 'windup')).toBe('practising')
})

test('Battery and Torch progress keeps only the three batteries', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, torch: { tried: ['huge', 'medium', 'medium'], completed: true, clean: false } })))
  expect(loaded.torch).toEqual({ tried: ['medium'], completed: true, clean: false })
  expect(activityStatus(loaded, 'torch')).toBe('practising')
})

test('Fuel for the Detective progress keeps only the three snacks', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, fuel: { tried: ['cake', 'apple'], completed: true, clean: true } })))
  expect(loaded.fuel).toEqual({ tried: ['apple'], completed: true, clean: true })
  expect(activityStatus(loaded, 'fuel')).toBe('alone')
})

test('Where Did It Go? progress keeps only the seven cases', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, follow: { solved: ['bell', 'kettle', 'bell'], completed: false, clean: false } })))
  expect(loaded.follow).toEqual({ solved: ['bell'], completed: false, clean: false })
  expect(activityStatus(loaded, 'follow')).toBe('practising')
})

test('Shapeshifter Workshop progress keeps only rounds it knows', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, shift: { done: ['main:fan', 'main:toaster', 'machine:light'], completed: false, clean: false } })))
  expect(loaded.shift).toEqual({ done: ['main:fan', 'machine:light'], completed: false, clean: false })
  expect(activityStatus(loaded, 'shift')).toBe('practising')
})

test('Chain Builder progress keeps only rounds it knows', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, chain: { done: ['torch', 'kettle'], completed: false, clean: false } })))
  expect(loaded.chain).toEqual({ done: ['torch'], completed: false, clean: false })
  expect(activityStatus(loaded, 'chain')).toBe('practising')
})

test('The Stopped Car keeps only clues it knows, and a push alone counts as practising', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, car: { found: ['wheels', 'roof'], rolled: true, counted: 'yes', floors: false, completed: false, clean: false } })))
  expect(loaded.car).toEqual({ found: ['wheels'], rolled: true, counted: false, floors: false, completed: false, clean: false })
  expect(activityStatus(loaded, 'car')).toBe('practising')
  expect(activityStatus(loadSaved(holding(JSON.stringify({ v: 1, car: { rolled: true } }))), 'car')).toBe('practising')
})

test('Ten Tokens keeps only the cases it knows', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, tokens: { watched: ['bell', 'kite'], fan: true, fans: 1, completed: false, clean: false } })))
  expect(loaded.tokens).toEqual({ watched: ['bell'], fan: true, fans: false, completed: false, clean: false })
  expect(activityStatus(loaded, 'tokens')).toBe('practising')
})

test('Spark Town keeps only pairs that work, one per job', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, town: { fixed: ['bell:socket', 'bell:battery', 'torch:socket', 'cart:ramp'], completed: false, clean: false } })))
  expect(loaded.town.fixed).toEqual(['bell:socket', 'cart:ramp'])
  expect(activityStatus(loaded, 'town')).toBe('practising')
})

// "Can do alone" tells a teacher the child has shown they can do it without help. Once shown, a
// later replay with a slip does not take it away; a replay done cleanly after a helped first go earns it.
const go = { closed: false, slipped: false, replaying: false }
const open = { done: ['lamp'], completed: false, clean: false }
const helped = { done: ['lamp', 'fall'], completed: true, clean: false }
const alone = { ...helped, clean: true }

test('can do alone, once earned, is kept, and a clean replay earns it', () => {
  expect(caseAfter(alone, { done: ['lamp', 'fall'] }, { ...go, closed: true, slipped: true }).clean).toBe(true)
  expect(caseAfter(helped, { done: ['lamp', 'fall'] }, { ...go, closed: true }).clean).toBe(true)
  expect(caseAfter(open, { done: ['lamp', 'fall'] }, { ...go, closed: true, slipped: true })).toEqual(helped)
  // Not finished this time: nothing is earned.
  expect(caseAfter(open, { done: ['lamp'] }, go)).toEqual(open)
})

// Without this, a mistake was forgotten by leaving and coming back, and the child read as "Can do alone".
test('a slip in an unfinished go is saved, and forgotten once the case is closed', () => {
  expect(caseAfter(open, { done: ['lamp'] }, { ...go, slipped: true })).toEqual({ ...open, slipped: true })
  expect(caseAfter({ ...open, slipped: true }, { done: ['lamp'] }, go)).toEqual({ ...open, slipped: true })
  expect(caseAfter({ ...open, slipped: true }, { done: ['lamp', 'fall'] }, { ...go, closed: true, slipped: true })).toEqual(helped)
})

// Otherwise one child's slip on a finished case would count against the next child's clean go.
test('a slip on a case that is already finished is not saved', () => {
  expect(caseAfter(helped, { done: ['lamp', 'fall'] }, { ...go, slipped: true })).toEqual(helped)
})

// A child who starts a replay and wanders off must not lose the case they closed.
test('a replay leaves the finished record alone until it closes, and then can only earn "Can do alone"', () => {
  const replay = { ...go, replaying: true }
  expect(caseAfter(helped, { done: [] }, { ...replay, slipped: true })).toBe(helped)
  expect(caseAfter(helped, { done: ['fall'] }, { ...replay, closed: true })).toEqual(alone)
  expect(caseAfter(alone, { done: ['fall'] }, { ...replay, closed: true, slipped: true })).toEqual(alone)
})

test('a saved slip is read back, and anything else there is ignored', () => {
  const load = (slipped: unknown) => loadSaved(holding(JSON.stringify({ v: 1, chain: { done: ['lamp'], slipped } }))).chain
  expect(load(true)).toEqual({ ...open, slipped: true })
  expect(load('yes')).toEqual(open)
})

// The festival keeps only the stations it knows, once each.
test('loads festival progress, keeping only known stations', () => {
  const loaded = loadSaved(holding(JSON.stringify({ v: 1, festival: { ready: ['music', 'lights', 'music', 'stage'], completed: true, clean: 'yes' } })))
  expect(loaded.festival).toEqual({ ready: ['music', 'lights'], completed: true, clean: false })
  expect(activityStatus(loaded, 'festival')).toBe('practising')
  expect(activityStatus(DEFAULT_SAVED, 'festival')).toBe('not-tried')
})
