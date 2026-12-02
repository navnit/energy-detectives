import { act, renderHook } from '@testing-library/react'
import { START_X, markX, ROBOT_W, walkDuration } from './model'
import { useWalk } from './useWalk'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('the robot walks from the start to its line, and onEnd is called once', () => {
  const onEnd = vi.fn()
  const { result } = renderHook(() => useWalk(2, true, onEnd))
  act(() => vi.advanceTimersByTime(50))
  expect(result.current).toBeGreaterThanOrEqual(START_X)
  act(() => vi.advanceTimersByTime((walkDuration(2) + 0.2) * 1000))
  expect(result.current).toBeCloseTo(markX(2) - ROBOT_W)
  act(() => vi.advanceTimersByTime(1000))
  expect(onEnd).toHaveBeenCalledTimes(1)
})
