import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog } from './Dialog'

afterEach(() => vi.restoreAllMocks())

function open(onClose = vi.fn()) {
  render(
    <Dialog title="Detective notebook" closeLabel="Close" onClose={onClose}>
      <p>Inside</p>
    </Dialog>,
  )
  return onClose
}

test('opening a dialog puts focus on its title, not on the Close button', () => {
  // A key still held down from opening the dialog must not land on Close and shut it again.
  open()
  expect(screen.getByRole('heading', { name: 'Detective notebook' })).toHaveFocus()
})

test('Close shuts the dialog through the dialog itself, so the browser can hand focus back', async () => {
  const close = vi.fn()
  HTMLDialogElement.prototype.close = close
  const onClose = open()
  await userEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(close).toHaveBeenCalledTimes(1)
  expect(onClose).toHaveBeenCalled()
})
