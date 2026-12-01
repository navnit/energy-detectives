import '@testing-library/jest-dom/vitest'
import { settle } from './ui/settle'

// Tests tap as fast as they can. The pause that guards against double taps has its own tests.
beforeEach(() => {
  settle.ms = 0
})
