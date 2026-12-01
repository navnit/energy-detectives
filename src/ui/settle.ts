import { useCallback, useEffect, useRef } from 'react'

/**
 * How long a screen ignores taps just after it changes, in milliseconds.
 * A child's double tap would otherwise press whatever appears under the finger,
 * and skip straight past the thing the first tap was meant to show.
 */
export const settle = { ms: 400 }

/** Returns a check that is true for a moment after `screenKey` changes. */
export function useSettling(screenKey: string): () => boolean {
  const changedAt = useRef(-Infinity)
  useEffect(() => {
    changedAt.current = performance.now()
  }, [screenKey])
  return useCallback(() => performance.now() - changedAt.current < settle.ms, [])
}
