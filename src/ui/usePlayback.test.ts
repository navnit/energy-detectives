import { renderHook } from '@testing-library/react'
import { along, usePlayback } from './usePlayback'

test('along walks straight pieces in order and reports the distance travelled', () => {
  const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]
  expect(along(path, 0)).toEqual({ x: 0, y: 0, distance: 0 })
  expect(along(path, 0.25)).toEqual({ x: 5, y: 0, distance: 5 })
  expect(along(path, 0.75)).toEqual({ x: 10, y: 5, distance: 15 })
  expect(along(path, 1)).toEqual({ x: 10, y: 10, distance: 20 })
})

// Starting a playback must not flash its end pose for a frame first (the ball at the bottom, then
// back at the top): the very first render after Go is already the start.
test('starting to play never shows the end pose first', () => {
  const seen: number[] = []
  const { rerender } = renderHook(
    ({ play }) => {
      const p = usePlayback(play, 0, 1)
      seen.push(p)
      return p
    },
    { initialProps: { play: false } },
  )
  seen.length = 0
  rerender({ play: true })
  expect(seen[0]).toBe(0)
})
