import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { CARD_ORDER, STORED_ORDER } from './sort/model'
import { APPLIANCE_ORDER, ROUND_ORDER, THING_ORDER } from './scan/model'
import { ACTIVITY_STEPS } from './lib/route'
import type { ActivityScreen } from './lib/route'
import { ACTIVITY_KEYS, DEFAULT_SAVED, activityStatus, loadSaved } from './lib/storage'
import type { ActivityKey, Saved } from './lib/storage'
import { BATTERY_ORDER } from './torch/model'
import { CASE_ORDER as FOLLOW_CASES } from './follow/model'
import { ROUND_ORDER as CHAIN_ROUNDS } from './chain/model'
import { ALL_ROUNDS } from './shift/model'
import { STATION_ORDER } from './festival/model'
import { STATION } from './festival/model'
import { COPY as FESTIVAL } from './festival/copy'
import { COPY as CHAIN } from './chain/copy'
import { COPY as SCAN } from './scan/copy'
import { CASE_ORDER as TOKEN_CASES } from './tokens/model'
import { SHARED } from './ui/shared-copy'
import { tileInfo } from './ui/tiles'

/**
 * What happens between visits: a child leaves and comes back, or a second class uses the same device.
 */

// Anything that plays ends at once: these tests are about what is kept, not what moves.
vi.mock('./ui/useClock', async () => {
  const { useEffect } = await import('react')
  return {
    useClock: (_seconds: number, running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running) onEnd()
      }, [running, onEnd])
      return 0
    },
  }
})

const KEY = 'energy-detectives'
const stored = () => loadSaved()
const keep = (saved: Partial<Saved>) => window.localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_SAVED, ...saved }))

/** Opens an address as a new visit: the page is loaded afresh and reads what was saved. */
let leave = () => {}
function visit(hash: string) {
  leave()
  window.location.hash = hash
  leave = render(<App />).unmount
}

beforeEach(() => {
  leave = () => {}
  window.localStorage.clear()
})

const done = { completed: true, clean: false }
/** Every activity finished, each with a slip along the way. */
const ALL_FINISHED: Partial<Saved> = {
  evidence: { tried: ['bell', 'torch', 'swing', 'soup'], spotted: ['movement', 'light', 'sound', 'warming', 'shape'], ...done },
  kitchen: { tried: ['pan'], spotted: ['movement', 'light', 'sound', 'warming', 'shape'], ...done },
  scan: { scanned: [...THING_ORDER], named: [...ROUND_ORDER], solved: [...APPLIANCE_ORDER], ...done },
  sort: { released: [...STORED_ORDER], sorted: [...CARD_ORDER], ...done },
  ramp: { tested: ['low', 'medium', 'high'], ...done },
  launcher: { tried: ['little', 'more', 'lot'], ...done },
  windup: { tried: [1, 2, 3], ...done },
  torch: { tried: [...BATTERY_ORDER], ...done },
  fuel: { tried: ['apple'], ...done },
  follow: { solved: [...FOLLOW_CASES], ...done },
  shift: { done: [...ALL_ROUNDS], ...done },
  chain: { done: [...CHAIN_ROUNDS], ...done },
  car: { found: ['wheels', 'floor', 'sound'], rolled: true, counted: true, floors: true, ...done },
  tokens: { watched: [...TOKEN_CASES], fan: true, fans: true, ...done },
  town: { fixed: ['sign:solar', 'torch:battery', 'bell:socket', 'pump:wind', 'cart:spring', 'cool:socket', 'village:tank'], ...done },
  festival: { ready: [...STATION_ORDER], ...done },
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const pills = () => within(screen.getByRole('list', { name: SHARED.stepsLabel })).getAllByRole('button')
const backLink = () => screen.queryByRole('link', { name: 'Back to the library' })

describe('a mistake is remembered after leaving', () => {
  const tray = () => within(screen.getByRole('group', { name: CHAIN.tilesLabel }))
  const branch = (...tiles: string[]) => {
    for (const t of tiles) fireEvent.click(tray().getByRole('button', { name: new RegExp(`^${t}`) }))
    fireEvent.click(button(CHAIN.check))
  }

  test('Chain Builder: a wrong check, then leaving, then finishing is not "Can do alone"', () => {
    keep({ chain: { done: CHAIN_ROUNDS.slice(0, -1), completed: false, clean: false } })
    visit('#/chain')
    branch('Light', 'Thermal', 'Kinetic')
    visit('#/chain')
    branch('Sound', 'Thermal', 'Kinetic')
    expect(stored().chain).toMatchObject({ completed: true, clean: false })
  })

  test('The Stopped Car: a wrong answer, then leaving, then finishing is not "Can do alone"', () => {
    keep({ car: { found: ['wheels', 'floor', 'sound'], rolled: true, counted: true, floors: true, completed: false, clean: false } })
    visit('#/car')
    fireEvent.click(button(/^Thermal/))
    visit('#/car')
    fireEvent.click(button(/^Kinetic/))
    fireEvent.click(button(/^Next/))
    fireEvent.click(button('Into warming and sound'))
    fireEvent.click(button(/^Next/))
    fireEvent.click(button('No. It went into warming and sound.'))
    expect(stored().car).toMatchObject({ completed: true, clean: false })
  })

  test('Scan the Town: a clue, then leaving, then finishing is not "Can do alone"', () => {
    keep({ scan: { scanned: [], named: [...ROUND_ORDER], solved: ['fan'], completed: false, clean: false } })
    visit('#/scan/all')
    fireEvent.click(button(SHARED.clue))
    visit('#/scan/all')
    for (const t of ['Electrical', 'Light', 'Sound', 'Thermal']) {
      fireEvent.click(within(screen.getByRole('group', { name: SCAN.all.tilesLabel })).getByRole('button', { name: new RegExp(`^${t}`) }))
    }
    fireEvent.click(button(SHARED.check))
    expect(stored().scan).toMatchObject({ completed: true, clean: false })
  })
})

const LINKS = Object.entries(ACTIVITY_STEPS).flatMap(([activity, steps]) => steps.map((step, i) => [activity as ActivityScreen, step as string, i] as const))
/** These keep what the child tried, and ask their questions again: their pictures need the tries. */
const KEEPS_TRIES: ActivityScreen[] = ['evidence', 'kitchen', 'ramp', 'launcher', 'windup', 'torch', 'fuel']

// A teacher's lesson link has to work for the second class on the same device, not only the first.
test.each(LINKS)('on a device that has finished everything, #/%s/%s opens a step to do', (activity, step, i) => {
  keep(ALL_FINISHED)
  const before = stored()
  visit(`#/${activity}/${step}`)
  expect(pills()[i]).toHaveAttribute('aria-current', 'step')
  // The one step kept as it was: the festival itself can always be started again.
  if (step !== 'festival') {
    expect(screen.queryByTestId('done')).toBeNull()
    expect(backLink()).toBeNull()
    if (!KEEPS_TRIES.includes(activity)) expect(pills()[i]).not.toHaveClass('pill--done')
  }
  // Looking is not doing: opening a link never changes what the child has finished.
  expect(stored()).toEqual(before)
})

const REPLAYED: ActivityKey[] = ['scan', 'sort', 'launcher', 'windup', 'follow', 'shift', 'chain', 'car', 'tokens', 'town', 'festival']

describe('Play again', () => {
  test.each(REPLAYED)('%s: starts the case again, and leaving halfway loses nothing', (activity) => {
    keep(ALL_FINISHED)
    const before = stored()
    visit(`#/${activity}`)
    // Some open on the closed case; in the others it is on the last step.
    if (!backLink()) fireEvent.click(pills().at(-1)!)
    expect(backLink()).toBeInTheDocument()
    fireEvent.click(button(SHARED.playAgain))
    expect(backLink()).toBeNull()
    expect(pills()[0]).toHaveAttribute('aria-current', 'step')
    expect(screen.queryByRole('button', { name: SHARED.playAgain })).toBeNull()
    expect(stored()).toEqual(before)
    expect(activityStatus(stored(), activity)).toBe('practising')
    // Clearing it for good is still offered in the notebook, even before anything is done again.
    fireEvent.click(button(SHARED.notebook))
    expect(button(SHARED.restart)).toBeInTheDocument()
  })

  function getStationsReadyAndStart() {
    for (const s of STATION_ORDER) {
      const group = (name: string) => within(screen.getByRole('group', { name }))
      fireEvent.click(group(FESTIVAL.station.sourcesLabel).getByRole('button', { name: new RegExp(FESTIVAL.station.source[STATION[s].source]) }))
      fireEvent.click(button(new RegExp(FESTIVAL.station.tryIt)))
      for (const f of STATION[s].out) fireEvent.click(group(FESTIVAL.station.outputsLabel).getByRole('button', { name: tileInfo(f).name }))
      fireEvent.click(button(FESTIVAL.station.check))
      const right = STATION[s].chains.find((c) => c.kind === 'right')!
      fireEvent.click(group(FESTIVAL.station.chainsLabel).getByRole('button', { name: right.forms.map((f) => tileInfo(f).name).join(SHARED.then) }))
      fireEvent.click(button(new RegExp(`^${FESTIVAL.station.next}`)))
    }
    fireEvent.click(button(new RegExp(FESTIVAL.festival.start)))
  }

  test('a whole clean replay earns "Can do alone"', () => {
    keep(ALL_FINISHED)
    visit('#/festival')
    fireEvent.click(button(SHARED.playAgain))
    getStationsReadyAndStart()
    expect(stored().festival).toMatchObject({ completed: true, clean: true })
  })

  test('clearing the festival and doing it cleanly in the same visit earns "Can do alone"', () => {
    keep(ALL_FINISHED)
    visit('#/festival')
    fireEvent.click(button(SHARED.notebook))
    fireEvent.click(button(SHARED.restart))
    fireEvent.click(button(SHARED.restartYes))
    getStationsReadyAndStart()
    expect(stored().festival).toMatchObject({ completed: true, clean: true })
  })
})

// On these three the closed case covers every step, so a step tapped there has to open that step.
test.each(['follow', 'shift', 'chain'] as const)('%s: tapping a step on the closed case opens it to do again', (activity) => {
  keep(ALL_FINISHED)
  visit(`#/${activity}`)
  expect(backLink()).toBeInTheDocument()
  fireEvent.click(pills()[1])
  expect(pills()[1]).toHaveAttribute('aria-current', 'step')
  expect(backLink()).toBeNull()
})

test('every activity is covered by the finished device', () => {
  expect(Object.keys(ALL_FINISHED).sort()).toEqual([...ACTIVITY_KEYS].sort())
})
