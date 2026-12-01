import { act, render, screen } from '@testing-library/react'
import { Stage, fitScale } from './Stage'

test('fitScale fills a 4:3 window exactly', () => {
  expect(fitScale(1024, 768)).toBe(1)
})

test('fitScale is limited by height on a wide window', () => {
  expect(fitScale(1920, 1080)).toBeCloseTo(1080 / 768)
})

test('fitScale is limited by width on a tall window', () => {
  expect(fitScale(800, 1200)).toBeCloseTo(800 / 1024)
})

test('fitScale shrinks for a short laptop window', () => {
  expect(fitScale(1366, 650)).toBeCloseTo(650 / 768)
})

test('fitScale never returns zero or a negative number', () => {
  expect(fitScale(0, 0)).toBeGreaterThan(0)
})

function setWindow(w: number, h: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: w })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: h })
}

test('Stage rescales when the window is resized', () => {
  setWindow(1024, 768)
  render(<Stage>hello</Stage>)
  const stage = screen.getByTestId('stage')
  expect(stage.style.transform).toContain('scale(1)')
  act(() => {
    setWindow(512, 384)
    window.dispatchEvent(new Event('resize'))
  })
  expect(stage.style.transform).toContain('scale(0.5)')
})

test('Stage stays centred in a wide window', () => {
  setWindow(1920, 1080)
  render(<Stage>hello</Stage>)
  const stage = screen.getByTestId('stage')
  const scale = 1080 / 768
  expect(parseFloat(stage.style.left)).toBeCloseTo((1920 - 1024 * scale) / 2)
  expect(parseFloat(stage.style.top)).toBeCloseTo(0)
})

test('Stage shares its scale so pop-ups drawn above it can match', () => {
  setWindow(512, 384)
  render(<Stage>hello</Stage>)
  expect(screen.getByTestId('stage').style.getPropertyValue('--stage-scale')).toBe('0.5')
})
