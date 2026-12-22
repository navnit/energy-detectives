import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { ACTIVITY_KEYS, DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { Library } from './Library'

const savedWith = (ramp: Partial<Saved['ramp']>): Saved => ({ ...DEFAULT_SAVED, ramp: { ...DEFAULT_SAVED.ramp, ...ramp } })

const VOICES = [
  { id: 'hazel', label: 'Hazel', about: 'A warm British woman.' },
  { id: 'bramble', label: 'Bramble', about: 'A kindly storyteller.' },
]
const onVoiceChange = vi.fn()
const onReset = vi.fn()

function show(saved: Saved = DEFAULT_SAVED, voices = VOICES) {
  const onSettingsChange = vi.fn()
  onVoiceChange.mockClear()
  onReset.mockClear()
  render(
    <Library
      saved={saved}
      onSettingsChange={onSettingsChange}
      voices={voices}
      voice="hazel"
      onVoiceChange={onVoiceChange}
      onReset={onReset}
    />,
  )
  return onSettingsChange
}

afterEach(() => vi.useRealTimers())

const level = (name: RegExp) => screen.getByRole('button', { name })

test('the library lists eight levels: the built ones can be opened, the others are marked as coming soon', () => {
  show()
  expect(screen.getByRole('heading', { level: 1, name: 'Energy Detectives' })).toBeInTheDocument()
  const levels = within(screen.getByRole('list', { name: 'Levels' })).getAllByRole('listitem')
  expect(levels.map((li) => li.textContent)).toEqual([
    '1Find the Evidence',
    '2Scan the Town',
    '3Unlock Hidden Energy',
    '4Follow the Energy',
    '5Energy Shapeshifter',
    '6Connect the Energy Chain',
    '7The Missing Energy Mystery',
    '8Power the Town',
  ])
  expect(within(screen.getByRole('list', { name: 'Levels' })).getAllByRole('button')).toHaveLength(8)
  // Every level has an activity now, so the library no longer promises more.
  expect(screen.queryByText('More levels are coming soon.')).toBeNull()
})

test('a new child starts at Level 1, with Evidence Hunt to try next', () => {
  show()
  expect(level(/Find the Evidence/)).toHaveAttribute('aria-current', 'true')
  expect(screen.getByText('Level 1 · Playground')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Find the Evidence' })).toBeInTheDocument()
  expect(screen.getByText('Discover what energy can do.')).toBeInTheDocument()
  const card = screen.getByRole('link', { name: /Evidence Hunt/ })
  expect(card).toHaveAttribute('href', '#/evidence')
  expect(card).toHaveTextContent('Try this next')
  expect(card).toHaveTextContent('Not tried yet')
  // Level 1 has a second hunt in a new setting. Only the first is marked to try next.
  const second = screen.getByRole('link', { name: /Kitchen Clues/ })
  expect(second).toHaveAttribute('href', '#/kitchen')
  expect(second).toHaveTextContent('Spot the same five clues at home.')
  expect(second).not.toHaveTextContent('Try this next')
  expect(screen.queryByRole('list', { name: 'Coming soon' })).not.toBeInTheDocument()
})

test('choosing Level 3 shows its activity and what is still to come there', async () => {
  show()
  fireEvent.click(level(/Unlock Hidden Energy/))
  expect(level(/Unlock Hidden Energy/)).toHaveAttribute('aria-current', 'true')
  expect(screen.getByText('Level 3 · Science laboratory')).toBeInTheDocument()
  const open = within(screen.getByRole('list', { name: 'Activities' })).getAllByRole('link')
  // Sorting waiting from happening comes first: the Ramp's lens uses those words.
  expect(open.map((a) => a.getAttribute('href'))).toEqual(['#/sort', '#/ramp', '#/launcher', '#/windup', '#/torch', '#/fuel'])
  expect(open[1]).toHaveTextContent('Pick where the ball starts. Will it reach the flag?')
  // Every Level 3 activity is built, so nothing is listed as coming soon.
  expect(screen.queryByRole('list', { name: 'Coming soon' })).not.toBeInTheDocument()
})

test('nothing in the library looks tappable unless it opens something', () => {
  // Dead ends cost attention: only built levels, their activities and the grown-ups button can be pressed.
  show()
  // The two Level 1 hunts, and the credits.
  expect(screen.getAllByRole('link')).toHaveLength(3)
  expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
    'Grown-ups· press and hold',
    '1Find the Evidence',
    '2Scan the Town',
    '3Unlock Hidden Energy',
    '4Follow the Energy',
    '5Energy Shapeshifter',
    '6Connect the Energy Chain',
    '7The Missing Energy Mystery',
    '8Power the Town',
  ])
})

test('the library can open on the level the child just came from', () => {
  const onSettingsChange = vi.fn()
  render(<Library saved={DEFAULT_SAVED} onSettingsChange={onSettingsChange} level={3} />)
  expect(level(/Unlock Hidden Energy/)).toHaveAttribute('aria-current', 'true')
})

test('only one activity is marked "Try this next": the first one not finished', () => {
  const done = { tried: ['bell'], spotted: ['light' as const], completed: true, clean: true }
  show({ ...DEFAULT_SAVED, evidence: done })
  // With the first hunt done, the second is the one to try next.
  expect(screen.getByRole('link', { name: /Kitchen Clues/ })).toHaveTextContent('Try this next')
  expect(screen.getByRole('link', { name: /Evidence Hunt/ })).not.toHaveTextContent('Try this next')
})

// A finished case is still "Practising" after one slip. Sending the child back to it would hide everything after it.
test('an activity finished with a slip does not hold on to "Try this next"', () => {
  const slipped = { tried: ['bell'], spotted: ['light' as const], completed: true, clean: false }
  show({ ...DEFAULT_SAVED, evidence: slipped })
  expect(screen.getByRole('link', { name: /Evidence Hunt/ })).toHaveTextContent('Practising')
  expect(screen.getByRole('link', { name: /Evidence Hunt/ })).not.toHaveTextContent('Try this next')
  expect(screen.getByRole('link', { name: /Kitchen Clues/ })).toHaveTextContent('Try this next')
})

test('once every activity is finished, "Try this next" points at the first still being practised', () => {
  const saved = structuredClone(DEFAULT_SAVED)
  for (const key of ACTIVITY_KEYS) Object.assign(saved[key], { completed: true, clean: key !== 'kitchen' })
  saved.evidence.tried = ['bell']
  saved.kitchen.tried = ['pan']
  show(saved)
  expect(screen.getByRole('link', { name: /Kitchen Clues/ })).toHaveTextContent('Try this next')
})

test('with all of Level 1 done alone, the library opens on Level 2 and points at Scan the Town', () => {
  const done = { tried: ['bell'], spotted: ['light' as const], completed: true, clean: true }
  show({ ...DEFAULT_SAVED, evidence: done, kitchen: { ...done, tried: ['pan'] } })
  expect(level(/Scan the Town/)).toHaveAttribute('aria-current', 'true')
  expect(screen.getByText('Level 2 · Home')).toBeInTheDocument()
  expect(screen.getByText('Discover the different forms of energy.')).toBeInTheDocument()
  const card = screen.getByRole('link', { name: /Scan the Town/ })
  expect(card).toHaveAttribute('href', '#/scan')
  expect(card).toHaveTextContent('Try this next')
  expect(screen.queryByRole('list', { name: 'Coming soon' })).not.toBeInTheDocument()
  fireEvent.click(level(/Find the Evidence/))
  expect(screen.getByRole('link', { name: /Evidence Hunt/ })).toHaveTextContent('Can do alone')
  expect(screen.getByRole('link', { name: /Evidence Hunt/ })).not.toHaveTextContent('Try this next')
})

test.each([
  [{ tested: [] }, 'Not tried yet'],
  [{ tested: ['low'] }, 'Practising'],
  [{ tested: ['low', 'high'], completed: true, clean: true }, 'Can do alone'],
] as [Partial<Saved['ramp']>, string][])('Ramp Challenge progress %j reads %s', (ramp, label) => {
  show(savedWith(ramp))
  fireEvent.click(level(/Unlock Hidden Energy/))
  expect(screen.getByRole('link', { name: /Ramp Challenge/ })).toHaveTextContent(label)
})

test('Ramp Challenge is not marked "Try this next" while Level 1 is still to do', () => {
  show()
  fireEvent.click(level(/Unlock Hidden Energy/))
  expect(screen.queryByText('Try this next')).not.toBeInTheDocument()
})

const grownUps = () => screen.getByRole('button', { name: 'Grown-ups: press and hold to open teacher and support settings' })

test('a short press on Grown-ups does nothing; a 1.5 s hold opens the panel', () => {
  vi.useFakeTimers()
  show()
  fireEvent.pointerDown(grownUps())
  act(() => vi.advanceTimersByTime(600))
  fireEvent.pointerUp(grownUps())
  act(() => vi.advanceTimersByTime(2000))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  fireEvent.pointerDown(grownUps())
  act(() => vi.advanceTimersByTime(1400))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  act(() => vi.advanceTimersByTime(100))
  expect(screen.getByRole('dialog', { name: 'Grown-ups' })).toBeInTheDocument()
})

test('sliding off the button cancels the hold', () => {
  vi.useFakeTimers()
  show()
  fireEvent.pointerDown(grownUps())
  act(() => vi.advanceTimersByTime(1000))
  fireEvent.pointerLeave(grownUps())
  act(() => vi.advanceTimersByTime(1000))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('holding Enter for 1.5 s opens the panel too', () => {
  vi.useFakeTimers()
  show()
  fireEvent.keyDown(grownUps(), { key: 'Enter' })
  fireEvent.keyDown(grownUps(), { key: 'Enter', repeat: true })
  act(() => vi.advanceTimersByTime(1500))
  expect(screen.getByRole('dialog', { name: 'Grown-ups' })).toBeInTheDocument()
})

function openPanel(saved?: Saved, voices = VOICES) {
  vi.useFakeTimers()
  const onSettingsChange = show(saved, voices)
  fireEvent.pointerDown(grownUps())
  act(() => vi.advanceTimersByTime(1500))
  return { panel: within(screen.getByRole('dialog', { name: 'Grown-ups' })), onSettingsChange }
}

test('the panel shows the current support setting and reports a change', () => {
  const { panel, onSettingsChange } = openPanel()
  expect(panel.getByRole('button', { name: 'Full' })).toHaveAttribute('aria-pressed', 'true')
  expect(panel.getByRole('button', { name: 'Reduced' })).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(panel.getByRole('button', { name: 'Reduced' }))
  expect(onSettingsChange).toHaveBeenCalledWith({ support: 'reduced' })
})

test('the panel links to the teacher demo and can be closed', () => {
  const { panel } = openPanel()
  expect(panel.getByRole('link', { name: 'Start teacher demo' })).toHaveAttribute('href', '#/ramp/demo')
  fireEvent.click(panel.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('every control in the library has an accessible name', () => {
  show()
  ;[...screen.getAllByRole('button'), ...screen.getAllByRole('link')].forEach((c) => expect(c).toHaveAccessibleName())
})

test('the panel offers each voice, marks the one in use and says what it is like', () => {
  const { panel } = openPanel()
  const voices = within(panel.getByRole('group', { name: 'Voice' }))
  expect(voices.getAllByRole('button').map((b) => b.textContent)).toEqual(['Hazel', 'Bramble'])
  expect(voices.getByRole('button', { name: 'Hazel' })).toHaveAttribute('aria-pressed', 'true')
  expect(voices.getByRole('button', { name: 'Bramble' })).toHaveAttribute('aria-pressed', 'false')
  expect(panel.getByText('A warm British woman.')).toBeInTheDocument()
})

test('choosing a voice reports it', () => {
  const { panel } = openPanel()
  fireEvent.click(panel.getByRole('button', { name: 'Bramble' }))
  expect(onVoiceChange).toHaveBeenCalledWith('bramble')
})

test('with only one voice there is nothing to choose', () => {
  const { panel } = openPanel(undefined, VOICES.slice(0, 1))
  expect(panel.queryByRole('group', { name: 'Voice' })).not.toBeInTheDocument()
})

test('the panel has its own switches for reading aloud and for movement', () => {
  const { panel, onSettingsChange } = openPanel()
  const read = within(panel.getByRole('group', { name: 'Read aloud' }))
  expect(read.getByRole('button', { name: 'Every line' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(read.getByRole('button', { name: 'When asked' }))
  expect(onSettingsChange).toHaveBeenCalledWith({ readAloud: 'ask' })
  const move = within(panel.getByRole('group', { name: 'Movement' }))
  expect(move.getByRole('button', { name: 'On' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(move.getByRole('button', { name: 'Calm' }))
  expect(onSettingsChange).toHaveBeenCalledWith({ motion: 'calm' })
})

test('the panel shows the saved read-aloud and movement choices', () => {
  const { panel } = openPanel({ ...DEFAULT_SAVED, readAloud: 'ask', motion: 'calm' })
  expect(panel.getByRole('button', { name: 'When asked' })).toHaveAttribute('aria-pressed', 'true')
  expect(panel.getByRole('button', { name: 'Calm' })).toHaveAttribute('aria-pressed', 'true')
})

test('clearing for a new student asks first, and does nothing until the answer is yes', () => {
  const { panel } = openPanel(savedWith({ tested: ['low'] }))
  fireEvent.click(panel.getByRole('button', { name: 'Clear tries and notebook' }))
  expect(panel.getByText('Clear the tries and the notebook? This cannot be undone.')).toBeInTheDocument()
  expect(onReset).not.toHaveBeenCalled()
  fireEvent.click(panel.getByRole('button', { name: 'Keep them' }))
  expect(onReset).not.toHaveBeenCalled()
  expect(panel.getByRole('button', { name: 'Clear tries and notebook' })).toBeInTheDocument()
  expect(panel.queryByText('Clear the tries and the notebook? This cannot be undone.')).not.toBeInTheDocument()
})

test('saying yes clears once and says so', () => {
  const { panel } = openPanel(savedWith({ tested: ['low'] }))
  fireEvent.click(panel.getByRole('button', { name: 'Clear tries and notebook' }))
  fireEvent.click(panel.getByRole('button', { name: 'Clear them' }))
  expect(onReset).toHaveBeenCalledTimes(1)
  expect(panel.getByText('Cleared. Ready for a new student.')).toBeInTheDocument()
  expect(panel.queryByRole('button', { name: 'Clear them' })).not.toBeInTheDocument()
})

test('with Levels 1 and 2 done alone, the library opens on Level 3 and points at Waiting or Happening?', () => {
  const done = { tried: ['bell'], spotted: ['light' as const], completed: true, clean: true }
  const scan = { scanned: ['lamp' as const], named: [], solved: [], completed: true, clean: true }
  show({ ...DEFAULT_SAVED, evidence: done, kitchen: { ...done, tried: ['pan'] }, scan })
  expect(level(/Unlock Hidden Energy/)).toHaveAttribute('aria-current', 'true')
  expect(screen.getByRole('link', { name: /Waiting or Happening/ })).toHaveTextContent('Try this next')
  expect(screen.getByRole('link', { name: /Ramp Challenge/ })).not.toHaveTextContent('Try this next')
})

test('with Levels 1 to 3 done alone, the library opens on Level 4 and points at Where Did It Go?', () => {
  const done = { tried: ['bell'], spotted: ['light' as const], completed: true, clean: true }
  const alone = { completed: true, clean: true }
  show({
    ...DEFAULT_SAVED,
    evidence: done,
    kitchen: { ...done, tried: ['pan'] },
    scan: { scanned: ['lamp' as const], named: [], solved: [], ...alone },
    sort: { released: ['ball' as const], sorted: [], ...alone },
    ramp: { tested: ['high' as const], ...alone },
    launcher: { tried: ['more' as const], ...alone },
    windup: { tried: [2 as const], ...alone },
    torch: { tried: ['medium' as const], ...alone },
    fuel: { tried: ['apple' as const], ...alone },
  })
  expect(level(/Follow the Energy/)).toHaveAttribute('aria-current', 'true')
  expect(screen.getByText('Level 4 · Experiment room')).toBeInTheDocument()
  const card = screen.getByRole('link', { name: /Where Did It Go/ })
  expect(card).toHaveAttribute('href', '#/follow')
  expect(card).toHaveTextContent('Try this next')
})

test('Level 5 opens on the Shapeshifter Workshop', () => {
  show()
  fireEvent.click(level(/Energy Shapeshifter/))
  expect(screen.getByText('Level 5 · Invention workshop')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Shapeshifter Workshop/ })).toHaveAttribute('href', '#/shift')
})

test('Level 6 opens on Chain Builder', () => {
  show()
  fireEvent.click(level(/Connect the Energy Chain/))
  expect(screen.getByText('Level 6 · Music room')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Chain Builder/ })).toHaveAttribute('href', '#/chain')
})

test('Level 7 opens on The Stopped Car', () => {
  show()
  fireEvent.click(level(/The Missing Energy Mystery/))
  expect(screen.getByText('Level 7 · Detective lab')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /The Stopped Car/ })).toHaveAttribute('href', '#/car')
  expect(screen.getByRole('link', { name: /Ten Tokens/ })).toHaveAttribute('href', '#/tokens')
})

test('Level 8 opens on Spark Town', () => {
  show()
  fireEvent.click(level(/Power the Town/))
  expect(screen.getByText('Level 8 · Spark Town')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Spark Town/ })).toHaveAttribute('href', '#/town')
})

// The fonts' licence asks for credit, and the maker is named: the credits are one tap from the library.
test('the library links to the credits, which name the maker, the fonts and the voices', () => {
  show()
  expect(screen.getByRole('link', { name: 'Credits' })).toHaveAttribute('href', '#/credits')
})
