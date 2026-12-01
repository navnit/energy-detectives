import { act, renderHook } from '@testing-library/react'
import { STARTS, simulateRun } from './model'
import type { StartId } from './model'
import { useRun } from './useRun'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
})
afterEach(() => {
  vi.useRealTimers()
})

const lowMs = simulateRun('low').duration * 1000

test('is idle with no centre until a roll starts', () => {
  const { result } = renderHook(() => useRun('low', false, vi.fn()))
  expect(result.current.centre).toBeNull()
})

test('moves the ball away from its start while rolling', () => {
  const { result } = renderHook(() => useRun('low', true, vi.fn()))
  expect(result.current.centre).toEqual(STARTS.low.centre)
  act(() => vi.advanceTimersByTime(600))
  expect(result.current.centre!.x).toBeGreaterThan(STARTS.low.centre.x + 10)
})

test('calls onEnd once, after the run duration', () => {
  const onEnd = vi.fn()
  renderHook(() => useRun('low', true, onEnd))
  act(() => vi.advanceTimersByTime(lowMs - 200))
  expect(onEnd).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(400))
  expect(onEnd).toHaveBeenCalledTimes(1)
  act(() => vi.advanceTimersByTime(2000))
  expect(onEnd).toHaveBeenCalledTimes(1)
})

test('stops and does not call onEnd when running turns false mid-roll', () => {
  const onEnd = vi.fn()
  const { result, rerender } = renderHook(({ running }) => useRun('low', running, onEnd), {
    initialProps: { running: true },
  })
  act(() => vi.advanceTimersByTime(500))
  rerender({ running: false })
  expect(result.current.centre).toBeNull()
  act(() => vi.advanceTimersByTime(5000))
  expect(onEnd).not.toHaveBeenCalled()
})

test('does not call onEnd after unmount', () => {
  const onEnd = vi.fn()
  const { unmount } = renderHook(() => useRun('low', true, onEnd))
  act(() => vi.advanceTimersByTime(500))
  unmount()
  vi.advanceTimersByTime(5000)
  expect(onEnd).not.toHaveBeenCalled()
})

test('restarts from the start centre when running turns true again', () => {
  const { result, rerender } = renderHook(
    ({ start, running }: { start: StartId; running: boolean }) => useRun(start, running, vi.fn()),
    { initialProps: { start: 'low' as StartId, running: true } },
  )
  act(() => vi.advanceTimersByTime(lowMs + 100))
  rerender({ start: 'low', running: false })
  rerender({ start: 'high', running: true })
  expect(result.current.centre).toEqual(STARTS.high.centre)
})
