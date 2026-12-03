import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, GUESS_LABEL, SOURCE_LABEL } from './copy'
import { WindupActivity } from './WindupActivity'

// A go ends at once, so tests need not wait for the robot to walk.
vi.mock('./useWalk', async () => {
  const { useEffect } = await import('react')
  return {
    useWalk: (turns: unknown, running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running && turns) onEnd()
      }, [turns, running, onEnd])
      return null
    },
  }
})

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<WindupActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const step = (name: RegExp) => within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name })

test('wind, guess once, let go: the guess is answered, and the key unwinds', () => {
  show()
  tap(COPY.wind.turnKey)
  tap(COPY.wind.turnKey)
  expect(screen.getByText(COPY.wind.turnsNow(2))).toBeInTheDocument()
  expect(screen.getByRole('button', { name: COPY.wind.letGo })).toBeDisabled()
  tap(GUESS_LABEL.still)
  tap(COPY.wind.letGo)
  expect(guide()).toHaveTextContent(COPY.wind.first('still'))
  expect(screen.getByText(COPY.wind.turnsNow(0))).toBeInTheDocument()
  expect(screen.getByText('2 turns: middle line')).toBeInTheDocument()
  // No second guess is asked.
  tap(COPY.wind.turnKey)
  expect(screen.queryByRole('group', { name: COPY.wind.guessLabel })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: COPY.wind.letGo })).toBeEnabled()
})

test('the lens shows the same blocks at each moment of the last go', () => {
  show({ ...DEFAULT_SAVED, windup: { tried: [3], completed: false, clean: false } })
  fireEvent.click(step(/Look closer/))
  expect(screen.getByTestId('blocks-wound').querySelectorAll('[data-block=stored]')).toHaveLength(3)
  tap('Walking')
  expect(screen.getByTestId('blocks-walking').querySelectorAll('[data-block=action]')).toHaveLength(3)
})

test('Explain: the walking question takes several tiles and marks what is missing', () => {
  const onSave = show({ ...DEFAULT_SAVED, windup: { ...DEFAULT_SAVED.windup, tried: [1, 2, 3] } })
  fireEvent.click(step(/Explain/))
  const answers = () => within(screen.getByRole('group', { name: COPY.explain.answersLabel }))
  fireEvent.click(answers().getByRole('button', { name: /^Elastic potential/ }))
  tap(/^Next question/)
  fireEvent.click(answers().getByRole('button', { name: /^Kinetic/ }))
  expect(answers().getByRole('button', { name: /^Kinetic/ })).toHaveAttribute('aria-pressed', 'true')
  tap('Check')
  expect(guide()).toHaveTextContent(COPY.explain.missing('sound'))
  expect(screen.getByText(COPY.explain.missingMark)).toBeInTheDocument()
  fireEvent.click(answers().getByRole('button', { name: /^Sound/ }))
  tap('Check')
  expect(guide()).toHaveTextContent(COPY.explain.right('walking'))
  tap(/^Next question/)
  fireEvent.click(answers().getByRole('button', { name: SOURCE_LABEL.you }))
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.explain.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ windup: expect.objectContaining({ completed: true, clean: false }) }))
})
