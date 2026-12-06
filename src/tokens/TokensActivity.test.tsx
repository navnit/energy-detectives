import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY } from './copy'
import { TokensActivity } from './TokensActivity'

// Playing ends at once, so tests are about what the child sees after it, not the animation.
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
  render(<TokensActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const answer = (question: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: question })).getByRole('button', { name: new RegExp(`^${name}$`) }))

test('a guess first, then Watch shows where the swing’s tokens went, and Next moves to the bell', () => {
  show()
  expect(screen.getByRole('button', { name: 'Watch' })).toBeDisabled()
  tap('Sound')
  tap('Warming')
  tap('Watch')
  expect(guide()).toHaveTextContent(COPY.slow.result('swing'))
  // Nothing asks which box got most: the guess is about where the tokens go, which the child can reason out.
  expect(COPY.slow.result('swing')).not.toMatch(/most/i)
  // After watching, the boxes hold all ten: nine in Warming and one in Sound.
  expect(document.querySelector('[data-box="thermal"]')).toHaveAttribute('data-count', '9')
  expect(document.querySelector('[data-box="sound"]')).toHaveAttribute('data-count', '1')
  tap(/^Next/)
  expect(guide()).toHaveTextContent(COPY.slow.ask('bell'))
})

test('the fan: counting, choosing what we want, and checking all ten', () => {
  const onSave = show({ ...DEFAULT_SAVED, tokens: { ...DEFAULT_SAVED.tokens, watched: ['swing', 'bell', 'ball'] } })
  tap('Switch on')
  answer(COPY.explain.question('air'), '10')
  expect(screen.getByText(COPY.explain.notThis)).toBeInTheDocument()
  answer(COPY.explain.question('air'), '7')
  answer(COPY.explain.question('want'), 'Moving air')
  answer(COPY.explain.question('all'), '10')
  expect(guide()).toHaveTextContent(COPY.explain.right('all'))
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ tokens: expect.objectContaining({ fan: true }) }))
})

test('two fans: fan A sends more to moving air and is better for cooling', () => {
  show({ ...DEFAULT_SAVED, tokens: { ...DEFAULT_SAVED.tokens, watched: ['swing', 'bell', 'ball'], fan: true } })
  // Every token split is labelled as a model on screen.
  expect(screen.getByText(COPY.model)).toBeInTheDocument()
  tap('Switch both on')
  answer(COPY.explain.question('more'), 'Fan A')
  answer(COPY.explain.question('cool'), 'Fan A')
  expect(guide()).toHaveTextContent(COPY.explain.right('cool'))
})

test('with every step done, explaining closes the case', () => {
  const onSave = show({ ...DEFAULT_SAVED, tokens: { ...DEFAULT_SAVED.tokens, watched: ['swing', 'bell', 'ball'], fan: true, fans: true } })
  tap('Into sound and warming')
  tap(/^Next/)
  tap('10')
  tap(/^Next/)
  tap('It slows down and warms the room a tiny bit')
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.explain.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ tokens: expect.objectContaining({ completed: true }) }))
})

test('explaining with a step left says which, and offers to go there', () => {
  show({ ...DEFAULT_SAVED, tokens: { ...DEFAULT_SAVED.tokens, watched: ['swing', 'bell', 'ball'], fan: true } })
  tap('4 Explain')
  tap('Into sound and warming')
  tap(/^Next/)
  tap('10')
  tap(/^Next/)
  tap('It slows down and warms the room a tiny bit')
  expect(screen.getByText(COPY.explain.nearly('fans'))).toBeInTheDocument()
  tap(/^Two fans/)
  expect(guide()).toHaveTextContent(COPY.fans.ask)
})
