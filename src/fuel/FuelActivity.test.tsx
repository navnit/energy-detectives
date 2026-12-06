import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { AFTER_LABEL, COPY } from './copy'
import { FuelActivity } from './FuelActivity'

// A run ends at once, so tests need not wait for the detective.
vi.mock('./useDash', async () => {
  const { useEffect } = await import('react')
  return {
    useDash: (running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running) onEnd()
      }, [running, onEnd])
      return null
    },
  }
})

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<FuelActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const snack = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: COPY.fuel.snacksLabel })).getByRole('button', { name: new RegExp(`^${name}`) }))
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const step = (name: RegExp) => within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name })

test('a snack, then Run: the detective gets to the tree, warm', () => {
  show()
  expect(screen.getByRole('button', { name: COPY.fuel.run })).toBeDisabled()
  snack('Sandwich')
  expect(guide()).toHaveTextContent(COPY.fuel.ate('sandwich'))
  tap(COPY.fuel.run)
  expect(guide()).toHaveTextContent(COPY.fuel.ran('sandwich'))
  expect(document.querySelector('[data-part=warm]')).not.toBeNull()
  expect(document.querySelector('[data-part=crumbs]')).not.toBeNull()
})

test('eating a snack without running does not reveal results in Look closer', () => {
  show()
  snack('Apple')
  fireEvent.click(step(/Look closer/))
  expect(guide()).toHaveTextContent(COPY.lens.notRun)
  expect(screen.queryByTestId('blocks-food')).not.toBeInTheDocument()
})

test('the lens shows three blocks at each moment', () => {
  show({ ...DEFAULT_SAVED, fuel: { tried: ['banana'], completed: false, clean: false } })
  fireEvent.click(step(/Look closer/))
  expect(screen.getByTestId('blocks-food').querySelectorAll('[data-block]')).toHaveLength(3)
  tap('Running')
  expect(screen.getByTestId('blocks-running').querySelectorAll('[data-block]')).toHaveLength(3)
  tap('At the tree')
  expect(screen.getByTestId('blocks-tree').querySelectorAll('[data-block]')).toHaveLength(3)
})

test('Explain: the chain, then where the energy is now, closes the case', () => {
  const onSave = show({ ...DEFAULT_SAVED, fuel: { ...DEFAULT_SAVED.fuel, tried: ['apple'] } })
  fireEvent.click(step(/Explain/))
  const tiles = () => within(screen.getByRole('group', { name: COPY.explain.tilesLabel }))
  fireEvent.click(tiles().getByRole('button', { name: /^Chemical/ }))
  fireEvent.click(tiles().getByRole('button', { name: /^Kinetic/ }))
  tap('Check')
  expect(guide()).toHaveTextContent(COPY.explain.missing('thermal'))
  fireEvent.click(tiles().getByRole('button', { name: /^Thermal/ }))
  tap('Check')
  expect(guide()).toHaveTextContent(COPY.explain.chainRight)
  tap(/^Next/)
  tap(AFTER_LABEL.became)
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.explain.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ fuel: expect.objectContaining({ completed: true, clean: false }) }))
})
