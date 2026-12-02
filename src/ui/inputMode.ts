/**
 * Notes on the page whether it is being used from the keyboard or with a pointer (mouse, finger, pen),
 * as `data-input="keys"` or `data-input="pointer"` on the root element.
 *
 * Focus moves to the guide's line on every new screen, so keyboard and screen-reader users land
 * on what changed. A ring there helps someone using the keyboard; to a child tapping, it looks
 * like a box to type into. The styles draw that ring only while the keyboard is in use.
 */
const NAVIGATION_KEYS = new Set([
  'Tab',
  'Enter',
  ' ',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
])

export function trackInputMode(root: HTMLElement = document.documentElement): () => void {
  const keys = (event: KeyboardEvent) => {
    // Only keys that move around or press a control. A shortcut, such as the one for taking a
    // screenshot, or a modifier key on its own, is not someone finding their way by keyboard.
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (!NAVIGATION_KEYS.has(event.key)) return
    root.dataset.input = 'keys'
  }
  const pointer = () => {
    root.dataset.input = 'pointer'
  }
  document.addEventListener('keydown', keys, true)
  document.addEventListener('pointerdown', pointer, true)
  return () => {
    document.removeEventListener('keydown', keys, true)
    document.removeEventListener('pointerdown', pointer, true)
  }
}
