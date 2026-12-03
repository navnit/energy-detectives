import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, PREDICTION } from './copy'
import { CARD_ORDER, CARD_PILE } from './model'
import { SortActivity } from './SortActivity'

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<SortActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const thing = (name: string) => within(screen.getByRole('group', { name: COPY.release.thingsLabel })).getByRole('button', { name: new RegExp(`^${name}`) })
const step = (name: RegExp) => within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name })

test('a still thing asks for a prediction before it can be let go', () => {
  // Predicting first is the point: the child commits to an idea, then sees what happens.
  show()
  fireEvent.click(thing('Ball up high'))
  expect(guide()).toHaveTextContent(COPY.release.ask('ball'))
  const letGo = screen.getByRole('button', { name: COPY.release.go('ball') })
  expect(letGo).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: PREDICTION.ball.could }))
  expect(letGo).toBeEnabled()
  fireEvent.click(letGo)
  expect(guide()).toHaveTextContent(COPY.release.released('ball', 'could'))
  // Its stored energy is named where it happened.
  expect(screen.getByTestId('stored-card')).toHaveTextContent('Gravitational potential')
})

test('after all four, Next leads to the sort, and the guide has explained potential', () => {
  show()
  for (const [name, id] of [['Ball up high', 'ball'], ['Stretched band', 'band'], ['Battery', 'battery'], ['Banana', 'banana']] as const) {
    fireEvent.click(thing(name))
    fireEvent.click(screen.getByRole('button', { name: PREDICTION[id].could }))
    fireEvent.click(screen.getByRole('button', { name: COPY.release.go(id) }))
  }
  expect(guide()).toHaveTextContent(COPY.release.allDone)
  fireEvent.click(screen.getByRole('button', { name: /^Next/ }))
  expect(guide()).toHaveTextContent(COPY.sort.intro)
})

test('sorting: a wrong pile is marked on that button, the right one lets the child deal the next card', () => {
  show()
  fireEvent.click(step(/Sort them/))
  const answers = within(screen.getByRole('group', { name: COPY.sort.answersLabel }))
  const next = screen.getByRole('button', { name: COPY.sort.nextCard })
  expect(next).toBeDisabled()
  fireEvent.click(answers.getByRole('button', { name: /^Happening now/ }))
  expect(answers.getByRole('button', { name: /^Happening now/ })).toHaveTextContent(COPY.sort.notThis)
  fireEvent.click(answers.getByRole('button', { name: /^Waiting/ }))
  expect(guide()).toHaveTextContent(COPY.sort.right('raised-ball'))
  expect(screen.getByText(COPY.sort.pileCount('waiting', 1))).toBeInTheDocument()
  fireEvent.click(next)
  expect(screen.getByText(COPY.sort.card(2))).toBeInTheDocument()
})

test('the warm cup shows its jiggling particles on the card', () => {
  show({ ...DEFAULT_SAVED, sort: { released: [], sorted: CARD_ORDER.slice(0, 5), completed: false, clean: false } })
  fireEvent.click(step(/Sort them/))
  expect(screen.getByTestId('particles-fast')).toBeInTheDocument()
})

test('sorting every card closes the case and saves it as done alone', () => {
  const onSave = show({ ...DEFAULT_SAVED, sort: { released: ['ball', 'band', 'battery', 'banana'], sorted: [], completed: false, clean: false } })
  fireEvent.click(step(/Sort them/))
  const answers = () => within(screen.getByRole('group', { name: COPY.sort.answersLabel }))
  for (const [i, card] of CARD_ORDER.entries()) {
    if (i > 0) fireEvent.click(screen.getByRole('button', { name: COPY.sort.nextCard }))
    fireEvent.click(answers().getByRole('button', { name: CARD_PILE[card] === 'waiting' ? /^Waiting/ : /^Happening now/ }))
  }
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.sort.doneTitle)
  expect(screen.getByRole('link', { name: COPY.sort.backToLibrary })).toHaveAttribute('href', '#/')
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ sort: expect.objectContaining({ completed: true, clean: true }) }))
})

test('letting the band go does not replay the ball', () => {
  show()
  const go = (name: string, id: 'ball' | 'band') => {
    fireEvent.click(thing(name))
    fireEvent.click(screen.getByRole('button', { name: PREDICTION[id].could }))
    fireEvent.click(screen.getByRole('button', { name: COPY.release.go(id) }))
  }
  go('Ball up high', 'ball')
  const ball = document.querySelector('[data-stored=ball]')
  go('Stretched band', 'band')
  // A remounted drawing would be a new node, and its animation would play again.
  expect(document.querySelector('[data-stored=ball]')).toBe(ball)
})

test('Next is on screen from the start, so no button moves when the last thing is let go', () => {
  show()
  expect(screen.getByRole('button', { name: /^Next/ })).toBeDisabled()
})

test('a returning child sees things already let go at rest, not moving', () => {
  show({ ...DEFAULT_SAVED, sort: { released: ['ball'], sorted: [], completed: false, clean: false } })
  expect(document.querySelector('[data-stored=ball] .go-from')).toBeNull()
})

// Every card has jiggling particles, so each card must say which energy it is asking about.
// Otherwise a child who reasons about the banana's particles, as the cold drink teaches, is marked wrong.
test('each card says which energy to sort: the banana asks about its food energy', () => {
  show({ ...DEFAULT_SAVED, sort: { released: [], sorted: CARD_ORDER.slice(0, 4), completed: false, clean: false } })
  fireEvent.click(step(/Sort them/))
  expect(screen.getByText(COPY.sort.focus('banana'))).toBeInTheDocument()
  fireEvent.click(within(screen.getByRole('group', { name: COPY.sort.answersLabel })).getByRole('button', { name: /^Happening now/ }))
  expect(guide()).toHaveTextContent(COPY.sort.wrong('banana'))
  expect(COPY.sort.wrong('banana')).toMatch(/body/)
})
