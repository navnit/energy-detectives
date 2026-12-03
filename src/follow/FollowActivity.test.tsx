import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, THING_LABEL } from './copy'
import { FollowActivity } from './FollowActivity'

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<FollowActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const thing = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: COPY.thingsLabel })).getByRole('button', { name }))

test('watch, then draw the arrow from the rolling marble to the still one', () => {
  show()
  expect(screen.getByRole('button', { name: /^Next case/ })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: COPY.go }))
  // The instruction stays on screen while the guide gives feedback.
  expect(screen.getByText(COPY.drawShort)).toBeInTheDocument()
  thing(THING_LABEL.marbles.a)
  expect(document.querySelector('[data-part=picked]')).not.toBeNull()
  thing(THING_LABEL.marbles.b)
  expect(guide()).toHaveTextContent(COPY.right('marbles'))
  expect(document.querySelector('[data-part=arrow]')).toHaveAttribute('data-colour', '#23914B')
  fireEvent.click(screen.getByRole('button', { name: /^Next case/ }))
  expect(guide()).toHaveTextContent(COPY.intro('kick'))
})

test('an arrow the wrong way round is drawn dashed and marked', () => {
  show()
  fireEvent.click(screen.getByRole('button', { name: COPY.go }))
  thing(THING_LABEL.marbles.b)
  thing(THING_LABEL.marbles.a)
  expect(document.querySelector('[data-part=wrong-arrow]')).not.toBeNull()
  expect(guide()).toHaveTextContent(COPY.hint('marbles'))
})

test('the reversed spoon case wants the arrow from the warm spoon to the cold water', () => {
  show({ ...DEFAULT_SAVED, follow: { solved: ['marbles', 'kick', 'spoon'], completed: false, clean: false } })
  fireEvent.click(screen.getByRole('button', { name: COPY.go }))
  thing(THING_LABEL.spoonBack.b)
  thing(THING_LABEL.spoonBack.a)
  expect(guide()).toHaveTextContent(COPY.right('spoonBack'))
})

test('the last case closes the case', () => {
  const onSave = show({ ...DEFAULT_SAVED, follow: { solved: ['marbles', 'kick', 'spoon', 'spoonBack', 'torch', 'bell'], completed: false, clean: false } })
  fireEvent.click(screen.getByRole('button', { name: COPY.go }))
  thing(THING_LABEL.sun.a)
  thing(THING_LABEL.sun.b)
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ follow: expect.objectContaining({ completed: true }) }))
})
