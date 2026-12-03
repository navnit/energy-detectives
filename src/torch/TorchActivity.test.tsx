import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, GUESS_LABEL, OFF_LABEL } from './copy'
import { TorchActivity } from './TorchActivity'

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<TorchActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const battery = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: COPY.shine.batteriesLabel })).getByRole('button', { name: new RegExp(`^${name}`) }))
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const step = (name: RegExp) => within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name })

test('the medium battery goes in, the guess is asked, and switching on makes it shine', () => {
  show()
  battery('Medium')
  expect(guide()).toHaveTextContent(COPY.shine.predict)
  expect(screen.getByRole('button', { name: COPY.shine.switchOn })).toBeDisabled()
  tap(GUESS_LABEL.yes)
  tap(COPY.shine.switchOn)
  expect(guide()).toHaveTextContent(COPY.shine.works('yes'))
  expect(document.querySelector('[data-part=beam]')).not.toBeNull()
  // The switch button stays where it is and now says the opposite.
  tap(COPY.shine.switchOff)
  expect(guide()).toHaveTextContent(COPY.shine.off)
})

test('the big battery will not go in, and the tiny one does not light the bulb', () => {
  show()
  battery('Big')
  expect(guide()).toHaveTextContent(COPY.shine.tooBig)
  battery('Tiny')
  tap(GUESS_LABEL.yes)
  tap(COPY.shine.switchOn)
  expect(guide()).toHaveTextContent(COPY.shine.tooShort('yes'))
  expect(document.querySelector('[data-part=beam]')).toBeNull()
})

test('the lens shows three blocks at each moment once the torch has shone', () => {
  show({ ...DEFAULT_SAVED, torch: { tried: ['medium'], completed: false, clean: false } })
  fireEvent.click(step(/Look closer/))
  expect(screen.getByTestId('blocks-off').querySelectorAll('[data-block=stored]')).toHaveLength(3)
  tap('Along the wire')
  expect(screen.getByTestId('blocks-wire').querySelectorAll('[data-block=action]')).toHaveLength(3)
  tap('At the bulb')
  expect(screen.getByTestId('blocks-bulb').querySelectorAll('[data-block=action]')).toHaveLength(3)
})

test('Explain: the chain, then the switched-off question, closes the case', () => {
  const onSave = show({ ...DEFAULT_SAVED, torch: { ...DEFAULT_SAVED.torch, tried: ['big', 'medium', 'tiny'] } })
  fireEvent.click(step(/Explain/))
  const tiles = () => within(screen.getByRole('group', { name: COPY.explain.tilesLabel }))
  fireEvent.click(tiles().getByRole('button', { name: /^Electrical/ }))
  fireEvent.click(tiles().getByRole('button', { name: /^Chemical/ }))
  fireEvent.click(tiles().getByRole('button', { name: /^Light/ }))
  tap('Check')
  expect(guide()).toHaveTextContent(COPY.explain.hint('battery', 'electrical'))
  // Tapping a filled space takes its tile out and aims the next tile there. Chemical is in the
  // wire's space, so it comes out of there first.
  fireEvent.click(screen.getByRole('button', { name: /In the battery/ }))
  fireEvent.click(screen.getByRole('button', { name: /Along the wire/ }))
  fireEvent.click(screen.getByRole('button', { name: /In the battery/ }))
  fireEvent.click(tiles().getByRole('button', { name: /^Chemical/ }))
  fireEvent.click(screen.getByRole('button', { name: /Along the wire/ }))
  fireEvent.click(tiles().getByRole('button', { name: /^Electrical/ }))
  tap('Check')
  expect(guide()).toHaveTextContent(COPY.explain.chainRight)
  tap(/^Next/)
  fireEvent.click(screen.getByRole('button', { name: OFF_LABEL.storing }))
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.explain.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ torch: expect.objectContaining({ completed: true, clean: false }) }))
})
