import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { RampActivity } from './RampActivity'

vi.mock('./useRun', async () => {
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

function stubSpeech() {
  const spoken: string[] = []
  const synth = {
    speak: vi.fn((u: { text: string }) => spoken.push(u.text)),
    cancel: vi.fn(),
    getVoices: () => [{ name: 'Test voice' }],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string
      rate = 1
      lang = ''
      constructor(text: string) {
        this.text = text
      }
    },
  )
  return { synth, spoken }
}

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const PREDICT = 'Where should the ball start so it rolls all the way to the flag?'

test('"Hear this again" and "Skip talking" are hidden when speech is unavailable', () => {
  render(<RampActivity demo />)
  expect(screen.queryByRole('button', { name: 'Hear this again' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Skip talking' })).not.toBeInTheDocument()
})

test('with full support a new guide line is spoken', async () => {
  const { spoken } = stubSpeech()
  render(<RampActivity />)
  expect(spoken).toEqual([PREDICT])
  await tap('Medium')
  await tap('Let it go')
  expect(spoken.at(-1)).toBe('The ball stopped before the flag. Try another start and see what changes.')
})

test('with read-aloud set to "when asked", nothing is spoken until "Hear this again" is tapped', async () => {
  const { spoken } = stubSpeech()
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, readAloud: 'ask' }))
  render(<RampActivity />)
  await tap('Medium')
  expect(spoken).toEqual([])
  await tap('Hear this again')
  expect(spoken).toEqual([PREDICT])
})

test('leaving the activity stops the voice', () => {
  const { synth } = stubSpeech()
  const { unmount } = render(<RampActivity />)
  synth.cancel.mockClear()
  unmount()
  expect(synth.cancel).toHaveBeenCalled()
})

test('"Skip talking" stops the voice', async () => {
  const { synth } = stubSpeech()
  render(<RampActivity demo />)
  synth.cancel.mockClear()
  await tap('Skip talking')
  expect(synth.cancel).toHaveBeenCalledTimes(1)
})

test('the teacher bar says nothing is saved and holds its controls in order', () => {
  stubSpeech()
  render(<RampActivity demo />)
  const bar = within(screen.getByRole('region', { name: 'Demo mode' }))
  expect(bar.getByText('nothing is saved')).toBeInTheDocument()
  const controls = [...bar.getAllByRole('button'), ...bar.getAllByRole('link')].map((c) => c.textContent)
  expect(controls).toEqual(['Full', 'Reduced', 'Release hold', 'Reset', 'Skip talking', 'Exit'])
})

test('normal play has no teacher bar', () => {
  render(<RampActivity />)
  expect(screen.queryByRole('region', { name: 'Demo mode' })).not.toBeInTheDocument()
})

test('demo mode opens on hold: "Let it go" is disabled and reads "on hold"', async () => {
  render(<RampActivity demo />)
  expect(screen.getByText('Which start will get the ball to the flag?')).toBeInTheDocument()
  expect(screen.getByText('Talk to your partner, then hands up.')).toBeInTheDocument()
  await tap('Medium')
  const letGo = screen.getByRole('button', { name: /Let it go/ })
  expect(letGo).toBeDisabled()
  expect(letGo).toHaveTextContent('on hold')
})

test('"Release hold" enables "Let it go" and the toggle then reads "Hold at Predict"', async () => {
  render(<RampActivity demo />)
  await tap('Medium')
  await tap('Release hold')
  expect(screen.getByRole('button', { name: 'Hold at Predict' })).toBeInTheDocument()
  expect(screen.getByText(PREDICT)).toBeInTheDocument()
  const letGo = screen.getByRole('button', { name: 'Let it go' })
  expect(letGo).toBeEnabled()
  await userEvent.click(letGo)
  expect(screen.getByText('Medium: stopped short')).toBeInTheDocument()
})

test('demo mode ignores saved tries and saves nothing', async () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({ v: 1, support: 'reduced', ramp: { tested: ['high'], completed: true, clean: true } }),
  )
  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  window.location.hash = '#/ramp/demo'
  render(<App />)
  await tap('2 Test')
  expect(screen.getByText('High: not tried')).toBeInTheDocument()
  await tap('1 Predict')
  await tap('Release hold')
  await tap('Medium')
  await tap('Let it go')
  expect(screen.getByText('Medium: stopped short')).toBeInTheDocument()
  expect(setItem).not.toHaveBeenCalled()
  expect(within(screen.getByRole('region', { name: 'Demo mode' })).getByRole('button', { name: 'Full' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('Reset clears tries and returns to Predict, still in demo mode', async () => {
  render(<RampActivity demo />)
  await tap('Release hold')
  await tap('Medium')
  await tap('Let it go')
  await tap('Reset')
  expect(screen.getByRole('button', { name: '1 Predict' })).toHaveAttribute('aria-current', 'step')
  expect(screen.getByRole('region', { name: 'Demo mode' })).toBeInTheDocument()
  await tap('2 Test')
  expect(screen.getByText('Medium: not tried')).toBeInTheDocument()
})

test('the Support switch in the teacher bar changes the tiles straight away', async () => {
  render(<RampActivity demo />)
  await tap('4 Explain')
  expect(screen.getByText('stored because of height')).toBeInTheDocument()
  await tap('Reduced')
  expect(screen.queryByText('stored because of height')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reduced' })).toHaveAttribute('aria-pressed', 'true')
})

test('Exit returns to the library', async () => {
  window.location.hash = '#/ramp/demo'
  render(<App />)
  await userEvent.click(await screen.findByRole('link', { name: 'Exit' }))
  expect(await screen.findByRole('heading', { name: 'Energy Detectives' })).toBeInTheDocument()
})

test('reduced support alone does not switch the voice off', () => {
  // Reading aloud is its own setting, so a child can have fewer clues and still be read to.
  const { spoken } = stubSpeech()
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, support: 'reduced' }))
  render(<RampActivity />)
  expect(spoken).toEqual([PREDICT])
})

test('while a line is being read the speaker button stops it, then offers to read it again', async () => {
  const { setClips } = await import('../lib/speech')
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause')
  setClips({ [PREDICT]: 'q.m4a' }, './voice/x/')
  render(<RampActivity />)
  await userEvent.click(await screen.findByRole('button', { name: 'Stop talking' }))
  expect(pause).toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Hear this again' })).toBeInTheDocument()
  await tap('Hear this again')
  expect(screen.getByRole('button', { name: 'Stop talking' })).toBeInTheDocument()
})
