import { act, renderHook } from '@testing-library/react'
import { LAUNCH_X, SPRING_LENGTH, SPRING_REST, WALL_X, launchDuration, stopX } from './model'
import { PUSH, useLaunch } from './useLaunch'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const advance = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000))

test('the spring pushes the car off, the car rolls to its stop, and onEnd is called once', () => {
  const onEnd = vi.fn()
  const { result } = renderHook(() => useLaunch('more', true, onEnd))
  advance(0.05)
  // Still springing back: the car rides on the spring's end.
  expect(result.current.carX).toBeGreaterThanOrEqual(WALL_X + SPRING_LENGTH.more)
  expect(result.current.carX).toBeLessThanOrEqual(LAUNCH_X)
  advance(PUSH)
  expect(result.current.spring).toBe(SPRING_REST)
  expect(result.current.carX).toBeGreaterThanOrEqual(LAUNCH_X)
  advance(launchDuration('more') + 0.1)
  expect(result.current.carX).toBeCloseTo(stopX('more'))
  advance(1)
  expect(onEnd).toHaveBeenCalledTimes(1)
})

test('nothing moves when not running', () => {
  const { result } = renderHook(() => useLaunch('lot', false, vi.fn()))
  expect(result.current.carX).toBeNull()
})
