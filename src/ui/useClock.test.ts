import { act, renderHook } from '@testing-library/react'
import { useClock } from './useClock'

test('a roll counts the seconds up and ends once, after its time', () => {
  vi.useFakeTimers()
  const onEnd = vi.fn()
  const { result } = renderHook(() => useClock(2, true, onEnd))
  act(() => vi.advanceTimersByTime(1000))
  expect(result.current).toBeGreaterThan(0.8)
  expect(result.current).toBeLessThan(1.2)
  act(() => vi.advanceTimersByTime(1500))
  expect(onEnd).toHaveBeenCalledTimes(1)
  vi.useRealTimers()
})

test('nothing plays while not running', () => {
  const onEnd = vi.fn()
  const { result } = renderHook(() => useClock(2, false, onEnd))
  expect(result.current).toBe(0)
  expect(onEnd).not.toHaveBeenCalled()
})
