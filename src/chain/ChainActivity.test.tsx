import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY } from './copy'
import { ChainActivity } from './ChainActivity'

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<ChainActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const tile = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: COPY.tilesLabel })).getByRole('button', { name: new RegExp(`^${name}`) }))
const space = (n: number) => fireEvent.click(within(screen.getByRole('group', { name: COPY.chainLabel })).getByRole('button', { name: new RegExp(`^${COPY.space(n)}`) }))

test('build the lamp chain: wrong order is marked, then right', () => {
  show()
  tile('Light')
  tile('Electrical')
  fireEvent.click(screen.getByRole('button', { name: COPY.check }))
  expect(guide()).toHaveTextContent(COPY.hint.start)
  // Tapping a filled space takes its tile out and aims the next tile there.
  space(2)
  space(1)
  tile('Electrical')
  tile('Light')
  fireEvent.click(screen.getByRole('button', { name: COPY.check }))
  expect(guide()).toHaveTextContent(COPY.right('lamp'))
})

test('fix it: tap two tiles to swap them', () => {
  show({ ...DEFAULT_SAVED, chain: { done: ['lamp', 'fall', 'torch', 'drum', 'torchGap', 'drumGap', 'solarGap'], completed: false, clean: false } })
  space(1)
  expect(within(screen.getByRole('group', { name: COPY.chainLabel })).getByRole('button', { name: new RegExp(`^${COPY.space(1)}`) })).toHaveAttribute('aria-pressed', 'true')
  space(2)
  space(2)
  space(3)
  fireEvent.click(screen.getByRole('button', { name: COPY.check }))
  expect(guide()).toHaveTextContent(COPY.right('torchFix'))
})

test('the branch closes the case', () => {
  const done = ['lamp', 'fall', 'torch', 'drum', 'torchGap', 'drumGap', 'solarGap', 'torchFix', 'windFix']
  const onSave = show({ ...DEFAULT_SAVED, chain: { done: done as never, completed: false, clean: false } })
  tile('Sound')
  tile('Thermal')
  tile('Kinetic')
  fireEvent.click(screen.getByRole('button', { name: COPY.check }))
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ chain: expect.objectContaining({ completed: true }) }))
})
