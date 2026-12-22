import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { ACTIVITY_STEPS } from './lib/route'

vi.mock('./ramp/useRun', async () => {
  const { useEffect } = await import('react')
  return {
    useRun: (_start: unknown, running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running) onEnd()
      }, [running, onEnd])
      return { centre: null, t: 0, roll: 0 }
    },
  }
})

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

/** Notes the address of every clip the app plays. */
function listenForClips() {
  const played: string[] = []
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    played.push(this.src)
    return Promise.resolve()
  })
  return played
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const follow = async (name: string | RegExp) => userEvent.click(await screen.findByRole('link', { name }))
/** The Ramp Challenge card. It is in Level 3, which a new child's library does not open on. */
const rampCard = async () => {
  await userEvent.click(await screen.findByRole('button', { name: /Unlock Hidden Energy/ }))
  return screen.findByRole('link', { name: /Ramp Challenge/ })
}

async function runMedium() {
  await userEvent.click(await rampCard())
  await tap('Medium')
  await tap('Let it go')
}

async function explainCleanly() {
  await tap('4 Explain')
  const tile = (name: RegExp) =>
    userEvent.click(within(screen.getByRole('group', { name: 'Energy tiles' })).getByRole('button', { name }))
  await tile(/^Gravitational/)
  await tile(/^Thermal/)
  await tap('Check')
  await tap('Next')
  await tap('It had more stored energy at the start.')
  await tap('Check')
}

test('the app opens on the library, and an unknown address shows it too', async () => {
  window.location.hash = '#/nowhere'
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Energy Detectives' })).toBeInTheDocument()
})

test('finishing a run saves the start, and the library then shows "Practising"', async () => {
  render(<App />)
  expect(await rampCard()).toHaveTextContent('Not tried yet')
  await runMedium()
  await follow('Back to the activity library')
  expect(await rampCard()).toHaveTextContent('Practising')
  expect(JSON.parse(window.localStorage.getItem('energy-detectives')!).ramp.tested).toEqual(['medium'])
})

test('finishing Explain with no clue and no wrong Check shows "Can do alone"', async () => {
  // Low and High tested before; Medium now, so the experiment is done when Explain closes the case.
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ramp: { tested: ['low', 'high'], completed: false, clean: false } }))
  render(<App />)
  await runMedium()
  await explainCleanly()
  await follow('Back to the library')
  expect(await rampCard()).toHaveTextContent('Can do alone')
})

test('a wrong Check on the way leaves it at "Practising"', async () => {
  // Low and High tested before; Medium now, so the experiment is done when Explain closes the case.
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ramp: { tested: ['low', 'high'], completed: false, clean: false } }))
  render(<App />)
  await runMedium()
  await tap('4 Explain')
  await tap('Check')
  await userEvent.click(within(screen.getByRole('group', { name: 'Energy tiles' })).getByRole('button', { name: /^Chemical/ }))
  await userEvent.click(within(screen.getByRole('group', { name: 'Energy tiles' })).getByRole('button', { name: /^Thermal/ }))
  await tap('Check')
  // Empty both spaces, the first one last, so the next tile goes there.
  const end = within(screen.getByRole('group', { name: 'Stopped at the flag' }))
  await userEvent.click(end.getByRole('button', { name: /^Thermal/ }))
  await tap(/^At the top/)
  await explainCleanly()
  await follow('Back to the library')
  expect(await rampCard()).toHaveTextContent('Practising')
})

test('reopening the activity shows earlier tries in "Your tries"', async () => {
  render(<App />)
  await runMedium()
  await follow('Back to the activity library')
  await userEvent.click(await rampCard())
  await tap('2 Test')
  expect(screen.getByText('Medium: stopped short')).toBeInTheDocument()
})

test('progress still shows in the library when the browser refuses to store anything', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  render(<App />)
  await runMedium()
  await follow('Back to the activity library')
  expect(await rampCard()).toHaveTextContent('Practising')
})

test('choosing a voice in the grown-ups panel plays a sample in that voice and remembers it', () => {
  vi.useFakeTimers()
  const played = listenForClips()
  render(<App />)
  fireEvent.pointerDown(screen.getByRole('button', { name: /^Grown-ups/ }))
  act(() => vi.advanceTimersByTime(1500))
  const voices = within(screen.getByRole('group', { name: 'Voice' }))
  expect(voices.getAllByRole('button').map((b) => b.textContent)).toEqual(['Hazel', 'Bramble', 'Meera'])
  expect(voices.getByRole('button', { name: 'Hazel' })).toHaveAttribute('aria-pressed', 'true')

  fireEvent.click(voices.getByRole('button', { name: 'Bramble' }))
  expect(voices.getByRole('button', { name: 'Bramble' })).toHaveAttribute('aria-pressed', 'true')
  expect(played).toHaveLength(1)
  expect(played[0]).toMatch(/\/voice\/bramble\/[0-9a-f]+\.m4a$/)
  expect(JSON.parse(window.localStorage.getItem('energy-detectives')!).voice).toBe('bramble')
})

test('the guide speaks in the chosen voice', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, support: 'full', voice: 'meera' }))
  window.location.hash = '#/ramp'
  const played = listenForClips()
  render(<App />)
  // The first line starts by itself, so the speaker button is offering to stop it.
  await screen.findByRole('button', { name: 'Stop talking' })
  expect(played[0]).toMatch(/\/voice\/meera\//)
})

test('with no voice chosen, or one that no longer exists, the guide uses the usual voice', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, support: 'full', voice: 'ghost' }))
  window.location.hash = '#/ramp'
  const played = listenForClips()
  render(<App />)
  // The first line starts by itself, so the speaker button is offering to stop it.
  await screen.findByRole('button', { name: 'Stop talking' })
  expect(played[0]).toMatch(/\/voice\/hazel\//)
})

test('clearing for a new student resets the library and the notebook but keeps the settings', async () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({
      v: 1,
      support: 'reduced',
      voice: 'bramble',
      motion: 'calm',
      ramp: { tested: ['medium', 'high'], completed: true, clean: true },
    }),
  )
  vi.useFakeTimers()
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /Unlock Hidden Energy/ }))
  expect(screen.getByRole('link', { name: /Ramp Challenge/ })).toHaveTextContent('Can do alone')
  fireEvent.pointerDown(screen.getByRole('button', { name: /^Grown-ups/ }))
  act(() => vi.advanceTimersByTime(1500))
  fireEvent.click(screen.getByRole('button', { name: 'Clear tries and notebook' }))
  fireEvent.click(screen.getByRole('button', { name: 'Clear them' }))
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  vi.useRealTimers()

  expect(screen.getByRole('link', { name: /Ramp Challenge/ })).toHaveTextContent('Not tried yet')
  const stored = JSON.parse(window.localStorage.getItem('energy-detectives')!)
  expect(stored.ramp).toEqual({ tested: [], completed: false, clean: false })
  expect(stored).toMatchObject({ support: 'reduced', voice: 'bramble', motion: 'calm' })

  // The next student opens a notebook with nothing in it.
  await userEvent.click(await rampCard())
  await tap('Notebook')
  const notebook = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  expect(notebook.getByText('Medium: not tried')).toBeInTheDocument()
  expect(notebook.queryByText('A higher start means more stored energy.')).not.toBeInTheDocument()
})

test('Evidence Hunt opens from Level 1, saves what is found, and the library shows it on return', async () => {
  render(<App />)
  await follow(/Evidence Hunt/)
  await userEvent.click(within(screen.getByRole('group', { name: 'Things to try' })).getByRole('button', { name: 'Bell' }))
  await tap('It made a sound')
  await follow('Back to the activity library')
  const card = await screen.findByRole('link', { name: /Evidence Hunt/ })
  expect(card).toHaveTextContent('Practising')
  expect(screen.getByRole('button', { name: /Find the Evidence/ })).toHaveAttribute('aria-current', 'true')
})

test('coming back from the Ramp Challenge opens the library on Level 3, where it lives', async () => {
  render(<App />)
  await userEvent.click(await rampCard())
  await follow('Back to the activity library')
  expect(await screen.findByRole('button', { name: /Unlock Hidden Energy/ })).toHaveAttribute('aria-current', 'true')
})

test('"New student" clears Evidence Hunt as well', () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({ v: 1, evidence: { tried: ['bell'], spotted: ['movement'], completed: false, clean: false } }),
  )
  vi.useFakeTimers()
  render(<App />)
  fireEvent.pointerDown(screen.getByRole('button', { name: /^Grown-ups/ }))
  act(() => vi.advanceTimersByTime(1500))
  fireEvent.click(screen.getByRole('button', { name: 'Clear tries and notebook' }))
  fireEvent.click(screen.getByRole('button', { name: 'Clear them' }))
  expect(JSON.parse(window.localStorage.getItem('energy-detectives')!).evidence).toEqual({ tried: [], spotted: [], completed: false, clean: false })
})

test('Kitchen Clues opens from Level 1 and comes back to it', async () => {
  render(<App />)
  await follow(/Kitchen Clues/)
  expect(await screen.findByRole('heading', { name: 'Kitchen Clues' })).toBeInTheDocument()
  await userEvent.click(within(screen.getByRole('group', { name: 'Things to try' })).getByRole('button', { name: 'Timer' }))
  await tap('It made a sound')
  await follow('Back to the activity library')
  expect(await screen.findByRole('link', { name: /Kitchen Clues/ })).toHaveTextContent('Practising')
  expect(screen.getByRole('link', { name: /Evidence Hunt/ })).toHaveTextContent('Not tried yet')
})

// A teacher plans a lesson around one part of an activity, so every step has its own address.
const STEP_LINKS = Object.entries(ACTIVITY_STEPS).flatMap(([activity, steps]) => steps.map((step, i) => [activity, step, i, steps.length] as const))

test.each(STEP_LINKS)('#/%s/%s opens the activity on that step', async (activity, step, index, count) => {
  window.location.hash = `#/${activity}/${step}`
  render(<App />)
  const steps = within(await screen.findByRole('list', { name: 'Steps' })).getAllByRole('button')
  expect(steps).toHaveLength(count)
  expect(steps[index]).toHaveAttribute('aria-current', 'step')
})

test('a step link opens on that step’s question, not "Welcome back", for a child who has been before', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, chain: { done: ['lamp'], completed: false, clean: false } }))
  window.location.hash = '#/chain/fix'
  render(<App />)
  expect(await screen.findByText('This chain is in the wrong order. Tap two tiles to swap them, then check.', { selector: '.guide__text' })).toBeInTheDocument()
})

test('following another step link while in the activity opens that step', async () => {
  window.location.hash = '#/chain/gap'
  render(<App />)
  await screen.findByText('One link is missing. Which energy goes in the gap?', { selector: '.guide__text' })
  act(() => {
    window.location.hash = '#/chain/branch'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  expect(await screen.findByText('The mixer gives out three things at once. Fill all three branches, then check.', { selector: '.guide__text' })).toBeInTheDocument()
})

test('the lessons page lists every step of every activity as a link, and is reached from the grown-ups panel', async () => {
  vi.useFakeTimers()
  render(<App />)
  fireEvent.pointerDown(screen.getByRole('button', { name: /^Grown-ups/ }))
  act(() => vi.advanceTimersByTime(1500))
  expect(screen.getByRole('link', { name: 'Open lesson links' })).toHaveAttribute('href', '#/lessons')
  vi.useRealTimers()
  act(() => {
    window.location.hash = '#/lessons'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  const chain = await screen.findByRole('list', { name: 'Chain Builder' })
  expect(within(chain).getByRole('link', { name: '3 Fix it' })).toHaveAttribute('href', '#/chain/fix')
  expect(screen.getAllByRole('link', { name: /^\d / })).toHaveLength(STEP_LINKS.length)
})

test('the credits page names the maker, the fonts and the voices, with a way back', async () => {
  window.location.hash = '#/credits'
  render(<App />)
  expect(await screen.findByText('Energy Detectives was made by Navnit.')).toBeInTheDocument()
  expect(screen.getByText(/Baloo 2, by the Baloo 2 Project Authors/)).toBeInTheDocument()
  expect(screen.getByText(/Atkinson Hyperlegible, by the Braille Institute/)).toBeInTheDocument()
  expect(screen.getByText(/Qwen3-TTS/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to the activity library' })).toHaveAttribute('href', '#/')
})
