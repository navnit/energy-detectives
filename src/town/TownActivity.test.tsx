import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, JOB_NAME } from './copy'
import { chainOptions } from './model'
import type { ChainKey } from './model'
import { TownActivity } from './TownActivity'

// Trying a working pair finishes at once in tests so we verify what the child sees and saves.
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

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<TownActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const sources = () => within(screen.getByRole('group', { name: COPY.fix.sourcesLabel }))
const devices = () => within(screen.getByRole('group', { name: COPY.fix.devicesLabel }))
const chains = () => within(screen.getByRole('group', { name: COPY.fix.chainQuestion }))

test('the town map opens each job, gives immediate feedback on a wrong pair, and fixes a working pair', () => {
  const onSave = show()
  expect(guide()).toHaveTextContent(COPY.town.intro)
  tap(new RegExp(`^${JOB_NAME.torch}`))
  expect(guide()).toHaveTextContent(COPY.fix.ask('torch'))
  // Try a wrong device first: feedback appears right away without stalling.
  fireEvent.click(sources().getByRole('button', { name: COPY.fix.source.battery }))
  fireEvent.click(devices().getByRole('button', { name: COPY.fix.device.fan }))
  tap(COPY.fix.tryIt)
  expect(guide()).toHaveTextContent(COPY.fix.wrongDevice('fan'))
  expect(screen.getByText(COPY.fix.notThis)).toBeInTheDocument()
  // Switch to the torch: it works and asks for the energy chain.
  fireEvent.click(devices().getByRole('button', { name: COPY.fix.device.torch }))
  tap(COPY.fix.tryIt)
  expect(guide()).toHaveTextContent(COPY.fix.works('torch'))
  const rightIndex = chainOptions('torch:battery').findIndex((o) => o.right)
  fireEvent.click(chains().getAllByRole('button')[rightIndex])
  expect(guide()).toHaveTextContent(COPY.fix.chainRight('torch:battery'))
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ town: expect.objectContaining({ fixed: ['torch:battery'] }) }))
})

test('an alternative scientifically valid source works and uses its own chain', () => {
  const onSave = show()
  tap(new RegExp(`^${JOB_NAME.sign}`))
  fireEvent.click(sources().getByRole('button', { name: COPY.fix.source.battery }))
  fireEvent.click(devices().getByRole('button', { name: COPY.fix.device.lamp }))
  tap(COPY.fix.tryIt)
  expect(guide()).toHaveTextContent(COPY.fix.works('sign'))
  const rightIndex = chainOptions('sign:battery').findIndex((o) => o.right)
  fireEvent.click(chains().getAllByRole('button')[rightIndex])
  expect(guide()).toHaveTextContent(COPY.fix.chainRight('sign:battery'))
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ town: expect.objectContaining({ fixed: ['sign:battery'] }) }))
})

test('returning after closing Spark Town welcomes the child back as done without overwriting clean', () => {
  const fixed: ChainKey[] = ['sign:solar', 'torch:battery', 'bell:socket', 'pump:wind', 'cart:spring', 'cool:socket', 'village:tank']
  const onSave = show({ ...DEFAULT_SAVED, town: { fixed, completed: true, clean: false } })
  expect(guide()).toHaveTextContent(COPY.welcomeBackDone)
  expect(screen.getByRole('link', { name: COPY.backToLibrary })).toBeInTheDocument()
  // Returning to a completed activity with clean: false must not silently mark it clean: true.
  expect(onSave).not.toHaveBeenCalled()
})
