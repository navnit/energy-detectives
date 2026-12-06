import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, KIND_LABEL } from './copy'
import { ShiftActivity } from './ShiftActivity'

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<ShiftActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const machine = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: COPY.machinesLabel })).getByRole('button', { name: new RegExp(`^${name}`) }))

test('a wrong machine runs and says what it makes; the right one fills the gap', () => {
  show()
  expect(screen.getByRole('button', { name: /^Next/ })).toBeDisabled()
  machine('Heater')
  // Picking it switches it on, so the child sees what it really makes.
  expect(document.querySelector('[data-machine=heater]')).toHaveAttribute('data-running', 'true')
  expect(guide()).toHaveTextContent(COPY.machineDoes('heater', 'light'))
  machine('Lamp')
  expect(guide()).toHaveTextContent(COPY.jobRight('light'))
  expect(screen.getByRole('button', { name: /^Next/ })).toBeEnabled()
})

test('the wanted output: an unwanted one is acknowledged, then the right one', () => {
  show({ ...DEFAULT_SAVED, shift: { done: ['machine:light', 'machine:move', 'machine:sound', 'machine:warm', 'machine:charge'], completed: false, clean: false } })
  const answers = () => within(screen.getByRole('group', { name: COPY.answersLabel }))
  fireEvent.click(answers().getByRole('button', { name: /^Sound/ }))
  expect(guide()).toHaveTextContent(COPY.wantNot('sound'))
  fireEvent.click(answers().getByRole('button', { name: /^Kinetic/ }))
  expect(guide()).toHaveTextContent(COPY.wantRight('fan'))
})

test('on the solar-panel job, a wrong fan or lamp does not run without electricity', () => {
  show({ ...DEFAULT_SAVED, shift: { done: ['machine:light', 'machine:move', 'machine:sound', 'machine:warm'], completed: false, clean: false } })
  machine('Fan')
  expect(document.querySelector('[data-machine=fan]')).toHaveAttribute('data-running', 'false')
  expect(guide()).toHaveTextContent(COPY.machineDoes('fan', 'charge'))
})

test('the last round closes the case', () => {
  const done = ['machine:light', 'machine:move', 'machine:sound', 'machine:warm', 'machine:charge', 'main:fan', 'main:lamp', 'main:speaker', 'which:spoon', 'which:fall', 'which:kick']
  const onSave = show({ ...DEFAULT_SAVED, shift: { done: done as never, completed: false, clean: false } })
  fireEvent.click(screen.getByRole('button', { name: KIND_LABEL.both }))
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ shift: expect.objectContaining({ completed: true }) }))
})
