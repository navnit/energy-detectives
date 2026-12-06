import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY } from './copy'
import { CarActivity } from './CarActivity'

// A roll ends at once, so tests are about what the child sees after it, not the animation.
vi.mock('../ui/useClock', async () => {
  const { useEffect } = await import('react')
  return {
    useClock: (_seconds: number, running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running) onEnd()
      }, [running, onEnd])
      return 0
    },
  }
})

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<CarActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const answer = (question: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: question })).getByRole('button', { name: new RegExp(`^${name}$`) }))

test('the clues wait until the car has been pushed, then each one found is listed', () => {
  show()
  expect(screen.getByRole('button', { name: 'Check wheels' })).toBeDisabled()
  tap('Push')
  expect(guide()).toHaveTextContent(COPY.roll.afterRoll)
  tap('Listen')
  expect(guide()).toHaveTextContent(COPY.roll.clue('sound'))
  // The clue is written on the scene too, not only said by the guide.
  expect(screen.getByText(/Sound: a quiet rumble/)).toBeInTheDocument()
})

test('counting the tokens: a wrong count gets a hint at the answer, then the right counts', () => {
  const onSave = show()
  tap(/^Tokens/)
  tap('Push')
  answer(COPY.explain.question('moving'), '10')
  expect(screen.getByText(COPY.explain.notThis)).toBeInTheDocument()
  answer(COPY.explain.question('moving'), '0')
  answer(COPY.explain.question('total'), '10')
  expect(guide()).toHaveTextContent(COPY.explain.right('total'))
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ car: expect.objectContaining({ counted: true }) }))
})

// The why question names the answer (the carpet), so it must not be on screen before the cars are pushed.
test('two floors: no question gives the result away before the push', () => {
  show({ ...DEFAULT_SAVED, car: { ...DEFAULT_SAVED.car, found: ['wheels', 'floor', 'sound'], rolled: true, counted: true } })
  expect(screen.getByRole('button', { name: 'Push both' })).toBeDisabled()
  // Every token split must say on screen that it is a model, not a measurement.
  expect(screen.getByText(COPY.tokens.model)).toBeInTheDocument()
  expect(screen.queryByText(COPY.explain.question('why'))).toBeNull()
  expect(screen.queryByText(COPY.explain.question('stopped'))).toBeNull()
  tap('Carpet')
  tap('Push both')
  expect(guide()).toHaveTextContent(COPY.floors.bothStopped)
  expect(screen.queryByText(COPY.explain.question('why'))).toBeNull()
  answer(COPY.explain.question('stopped'), 'Carpet')
  answer(COPY.explain.question('why'), 'The carpet rubs more')
  expect(guide()).toHaveTextContent(COPY.explain.right('why'))
})

test('explaining it all, with the tokens counted, closes the case', () => {
  const onSave = show({ ...DEFAULT_SAVED, car: { ...DEFAULT_SAVED.car, found: ['wheels', 'floor', 'sound'], rolled: true, counted: true, floors: true } })
  fireEvent.click(screen.getByRole('button', { name: /^Kinetic/ }))
  tap(/^Next/)
  tap('Into warming and sound')
  tap(/^Next/)
  tap('No. It went into warming and sound.')
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.explain.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ car: expect.objectContaining({ completed: true, clean: true }) }))
})

test('explaining it all without counting the tokens sends the child to count them', () => {
  show({ ...DEFAULT_SAVED, car: { ...DEFAULT_SAVED.car, found: ['wheels', 'floor', 'sound'], rolled: true, floors: true } })
  tap('4 Explain')
  fireEvent.click(screen.getByRole('button', { name: /^Kinetic/ }))
  tap(/^Next/)
  tap('Into warming and sound')
  tap(/^Next/)
  tap('No. It went into warming and sound.')
  expect(screen.queryByTestId('done')).toBeNull()
  expect(screen.getByText(COPY.explain.nearly)).toBeInTheDocument()
  tap(/^Count tokens/)
  expect(guide()).toHaveTextContent(COPY.tokens.ask)
})
