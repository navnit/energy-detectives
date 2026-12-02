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

test('a shortcut or a modifier key on its own does not count as using the keyboard', () => {
  // Taking a screenshot (Cmd+Shift+4) must not draw a ring round the guide's words.
  const root = document.documentElement
  const stop = trackInputMode()
  fireEvent.keyDown(document, { key: 'Meta', metaKey: true })
  fireEvent.keyDown(document, { key: 'Shift', shiftKey: true })
  fireEvent.keyDown(document, { key: '4', metaKey: true, shiftKey: true })
  fireEvent.keyDown(document, { key: 'c', ctrlKey: true })
  expect(root.dataset.input).toBeUndefined()
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
  expect(root.dataset.input).toBe('keys')
  stop()
  delete root.dataset.input
})
