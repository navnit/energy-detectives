import '@testing-library/jest-dom/vitest'
import { setClips } from './lib/speech'
import { settle } from './ui/settle'

// jsdom has an audio element but cannot play it. Tests that care spy on these.
HTMLMediaElement.prototype.play = () => Promise.resolve()
HTMLMediaElement.prototype.pause = () => {}

// Tests tap as fast as they can. The pause that guards against double taps has its own tests.
beforeEach(() => {
  settle.ms = 0
  setClips({}, '')
})
