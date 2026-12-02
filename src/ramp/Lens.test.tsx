import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

beforeEach(() => window.localStorage.clear())

const tap = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function testStart(name: 'Low' | 'Medium' | 'High') {
  await tap('1 Predict')
  await tap(name)
  await tap('Let it go')
}

async function lensAfter(...starts: ('Low' | 'Medium' | 'High')[]) {
  const view = render(<RampActivity />)
  for (const start of starts) await testStart(start)
  await tap('3 Look closer')
  return view
}

const MOMENTS = ['At the top', 'Rolling down', 'On the rough track', 'Stopped']

test('with nothing tested, all three starts read "test it to see" and no blocks are drawn', async () => {
  await lensAfter()
  for (const start of ['Low', 'Medium', 'High']) {
    expect(screen.getByText(`${start}: test it to see`)).toBeInTheDocument()
  }
  expect(screen.queryByTestId(/^blocks-/)).not.toBeInTheDocument()
  expect(screen.queryByTestId(/^glow-/)).not.toBeInTheDocument()
})

test('with nothing tested, the other three moments are disabled and the guide says what to do', async () => {
  await lensAfter()
  expect(screen.getByText('Choose a start in step 1 and let the ball go. Then look closer.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'At the top' })).toBeEnabled()
  for (const moment of MOMENTS.slice(1)) {
    expect(screen.getByRole('button', { name: moment })).toBeDisabled()
  }
})

test('with Medium and High tested, the top moment shows 2 and 3 blocks and "Low: test it to see"', async () => {
  await lensAfter('Medium', 'High')
  expect(screen.getByTestId('blocks-medium').children).toHaveLength(2)
  expect(screen.getByTestId('blocks-high').children).toHaveLength(3)
  expect(screen.queryByTestId('blocks-low')).not.toBeInTheDocument()
  expect(screen.getByText('Low: test it to see')).toBeInTheDocument()
  expect(screen.getByText('Stored energy, waiting')).toBeInTheDocument()
  expect(screen.getByText('More blocks mean more is waiting.')).toBeInTheDocument()
})

test('testing only Low reveals nothing about the other two starts', async () => {
  await lensAfter('Low')
  expect(screen.getByTestId('blocks-low').children).toHaveLength(1)
  expect(screen.queryByTestId('blocks-medium')).not.toBeInTheDocument()
  expect(screen.queryByTestId('blocks-high')).not.toBeInTheDocument()
  expect(screen.queryByTestId('glow-high')).not.toBeInTheDocument()
})

test('the lens never shows the words gravitational, kinetic or thermal', async () => {
  const { container } = await lensAfter('Medium', 'High')
  for (const moment of MOMENTS) {
    await tap(moment)
    expect(container.textContent).not.toMatch(/gravitational|kinetic|thermal/i)
  }
})

test.each([
  [
    'At the top',
    ['Stored energy, waiting'],
    'The glow is energy waiting in the ball. Compare your starts, then follow the roll.',
  ],
  [
    'Rolling down',
    ['Stored energy', 'less is waiting now', 'Moving', 'faster and faster'],
    'As the ball rolls down, the waiting energy turns into moving.',
  ],
  [
    'On the rough track',
    [
      'Stored energy',
      'was waiting here at the start',
      'Moving',
      'the ball rolls along',
      'Warming',
      'track and ball, just a little',
      'Zoomed in: a model of the tiny particles',
      'Warm track',
      'jiggling faster',
      'Cool track',
      'still jiggling, more slowly',
    ],
    'The rough track rubs on the ball. The rubbing slows the ball and warms the track.',
  ],
  [
    'Stopped',
    ['Stopped', 'the ball is not moving now', 'Warmer', 'track, ball and air, just a little', 'Cool track', 'still jiggling, more slowly'],
    'The ball stopped when all its moving energy had turned into warming and sound. The energy has not vanished.',
  ],
])('the %s moment shows its labels and guide line', async (moment, labels, guide) => {
  const { container } = await lensAfter('Medium')
  await tap(moment)
  expect(screen.getByRole('button', { name: moment })).toHaveAttribute('aria-pressed', 'true')
  const svgText = [...container.querySelectorAll('svg.lab text')].map((t) => t.textContent)
  for (const label of labels) expect(svgText).toContain(label)
  expect(screen.getByText(guide)).toBeInTheDocument()
})

test('both particle views jiggle on the track and stopped moments, and are absent before', async () => {
  await lensAfter('Medium')
  expect(screen.queryByTestId('particles-warm')).not.toBeInTheDocument()
  await tap('Rolling down')
  expect(screen.queryByTestId('particles-warm')).not.toBeInTheDocument()
  for (const moment of ['On the rough track', 'Stopped']) {
    await tap(moment)
    const warm = screen.getByTestId('particles-warm').querySelectorAll('circle.jig-fast')
    const cool = screen.getByTestId('particles-cool').querySelectorAll('circle.jig-slow')
    expect(warm.length).toBeGreaterThanOrEqual(5)
    expect(cool.length).toBe(warm.length)
  }
})

test('the chip "Lens on: this view is a model" is shown on every moment', async () => {
  await lensAfter('High')
  for (const moment of MOMENTS) {
    await tap(moment)
    expect(screen.getByText('Lens on: this view is a model')).toBeInTheDocument()
  }
})

test('the stopped scene is described without saying that nothing is moving', async () => {
  // The particles in the picture are still jiggling, so only the ball has stopped.
  await lensAfter('Medium')
  await tap('Stopped')
  const scene = screen.getByRole('img', { name: /has stopped on the rough track/ })
  expect(scene.getAttribute('aria-label')).not.toMatch(/nothing is moving/i)
})

test('the lens replays the most recent try', async () => {
  await lensAfter('Medium', 'High')
  await tap('Stopped')
  expect(screen.getByRole('img', { name: /from the High start/ })).toBeInTheDocument()
})

test('"Tell the energy story" goes to Explain', async () => {
  await lensAfter('Medium')
  await tap('Tell the energy story')
  expect(screen.getByRole('button', { name: '4 Explain' })).toHaveAttribute('aria-current', 'step')
})

test('every control in the lens has an accessible name', async () => {
  await lensAfter('Medium')
  ;[...screen.getAllByRole('button'), ...screen.getAllByRole('link')].forEach((c) => expect(c).toHaveAccessibleName())
})

test('the lens says why the ball slows and stops: the rough track rubs on it', async () => {
  // Without this a child can finish thinking the ball simply ran out of energy.
  await lensAfter('Medium')
  await tap('On the rough track')
  expect(screen.getByText(/The rubbing slows the ball and warms the track\./)).toBeInTheDocument()
  await tap('Stopped')
  const stopped = screen.getByText(/^The ball stopped when/)
  expect(stopped).toHaveTextContent('all its moving energy had turned into warming and sound')
  expect(stopped).toHaveTextContent('The energy has not vanished.')
})
