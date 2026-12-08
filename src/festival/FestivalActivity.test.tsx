import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { tileInfo } from '../ui/tiles'
import { COPY, FINDINGS, STATION_NAME } from './copy'
import { STATION, STATION_ORDER } from './model'
import type { Station } from './model'
import { FestivalActivity } from './FestivalActivity'

// A run finishes at once in tests, so we check what the child sees and what is saved.
vi.mock('../ui/useClock', async () => {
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

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED, startStep?: string) {
  const onSave = vi.fn()
  render(<FestivalActivity saved={saved} onSave={onSave} startStep={startStep} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const sources = () => within(screen.getByRole('group', { name: COPY.station.sourcesLabel }))
const outputs = () => within(screen.getByRole('group', { name: COPY.station.outputsLabel }))
const chains = () => within(screen.getByRole('group', { name: COPY.station.chainsLabel }))

function getReady(s: Station) {
  fireEvent.click(sources().getByRole('button', { name: new RegExp(COPY.station.source[STATION[s].source]) }))
  tap(new RegExp(COPY.station.tryIt))
  for (const f of STATION[s].out) fireEvent.click(outputs().getByRole('button', { name: tileInfo(f).name }))
  tap(COPY.station.check)
  const right = STATION[s].chains.find((c) => c.kind === 'right')!
  fireEvent.click(chains().getByRole('button', { name: right.forms.map((f) => tileInfo(f).name).join(', then ') }))
}

// The questions come one at a time, each only after what it asks about has been seen.
test('a station asks for a source, then what comes out once it has run, then its chain', () => {
  show()
  expect(guide()).toHaveTextContent(COPY.station.ask('lights'))
  expect(screen.queryByRole('group', { name: COPY.station.outputsLabel })).toBeNull()
  fireEvent.click(sources().getByRole('button', { name: /Wall socket/ }))
  tap(new RegExp(COPY.station.tryIt))
  // Feedback is where the answer is, as well as in the guide's line.
  expect(guide()).toHaveTextContent(COPY.station.wrongSource('lights', 'socket'))
  expect(screen.getByText(COPY.station.notThis)).toBeInTheDocument()
  fireEvent.click(sources().getByRole('button', { name: /Battery pack/ }))
  tap(new RegExp(COPY.station.tryIt))
  expect(guide()).toHaveTextContent(COPY.station.runs('lights'))
  expect(screen.queryByRole('group', { name: COPY.station.chainsLabel })).toBeNull()
  fireEvent.click(outputs().getByRole('button', { name: 'Light' }))
  tap(COPY.station.check)
  expect(guide()).toHaveTextContent(COPY.station.missing('lights', 'thermal'))
  fireEvent.click(outputs().getByRole('button', { name: 'Thermal' }))
  tap(COPY.station.check)
  expect(guide()).toHaveTextContent(COPY.station.outRight('lights'))
  expect(chains().getAllByRole('button')).toHaveLength(3)
})

// The whole festival plays once everything is ready, and the title comes with what was found out.
test('three ready stations start the festival, and the title shows every finding', () => {
  const onSave = show()
  for (const s of STATION_ORDER) {
    getReady(s)
    tap(new RegExp(`^${COPY.station.next}`))
  }
  expect(guide()).toHaveTextContent(COPY.festival.startAsk)
  tap(new RegExp(COPY.festival.start))
  const award = screen.getByRole('dialog', { name: COPY.award.title })
  for (const f of FINDINGS) expect(within(award).getByText(f.finding)).toBeInTheDocument()
  expect(guide()).toHaveTextContent(COPY.doneLine)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ festival: { ready: STATION_ORDER, completed: true, clean: true } }))
})

// The festival step never locks: with stations left, it offers the next one to get ready.
test('opened on the festival with nothing ready, it sends the child to the first station', () => {
  show(DEFAULT_SAVED, 'festival')
  expect(guide()).toHaveTextContent(COPY.festival.notReady)
  expect(screen.queryByRole('button', { name: new RegExp(COPY.festival.start) })).toBeNull()
  tap(new RegExp(COPY.festival.goTo('lights')))
  expect(guide()).toHaveTextContent(COPY.station.ask('lights'))
})

// Each station on the green opens its own step.
test('tapping a station on the green opens it', () => {
  show(DEFAULT_SAVED, 'festival')
  tap(new RegExp(`^${STATION_NAME.ride}`))
  expect(guide()).toHaveTextContent(COPY.station.ask('ride'))
})
