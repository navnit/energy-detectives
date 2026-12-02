import { fireEvent } from '@testing-library/react'
import { trackInputMode } from './inputMode'

// Focus moves to the guide's line on every new screen. Its ring helps someone using the keyboard
// see where they are, but to a child using a mouse or a finger it looks like a box to type in.

test('a key press marks the page as used from the keyboard, and a pointer press clears that', () => {
  const root = document.documentElement
  const stop = trackInputMode()
  expect(root.dataset.input).toBeUndefined()
  fireEvent.keyDown(document, { key: 'Tab' })
  expect(root.dataset.input).toBe('keys')
  fireEvent.pointerDown(document)
  expect(root.dataset.input).toBe('pointer')
  stop()
  fireEvent.keyDown(document, { key: 'Tab' })
  expect(root.dataset.input).toBe('pointer')
  delete root.dataset.input
})
