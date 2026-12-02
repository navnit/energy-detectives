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

const MOMENTS = ['At the top', 'Rolling down', 'On the rough track', 'Zoom in', 'Stopped']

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
    'The glow is energy waiting in the ball. Follow the roll to see where it goes.',
  ],
  [
    'Rolling down',
    ['Stored energy', 'less now: the ball is lower', 'Moving', 'faster and faster'],
    'As the ball rolls lower, some stored energy turns into moving. Count the blocks: the same number as at the top.',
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
    ],
    'The rough track rubs on the ball. The rubbing slows the ball and warms the track.',
  ],
  [
    'Zoom in',
    ['Zoomed in: a model of the tiny particles', 'Warm track', 'jiggling faster', 'Cool track', 'still jiggling, more slowly'],
    'Zoom in. Everything is made of tiny particles that jiggle. On the warm track they jiggle faster.',
  ],
  [
    'Stopped',
    ['Stopped', 'the ball is not moving now', 'Warmer', 'track, ball and air, just a little'],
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

test('the particles have a stop of their own, and nothing jiggles on any other stop', async () => {
  // Jiggling in the corner of the eye pulls attention away from the line being read.
  const { container } = await lensAfter('Medium')
  for (const moment of MOMENTS.filter((m) => m !== 'Zoom in')) {
    await tap(moment)
    expect(screen.queryByTestId('particles-warm')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.jig-fast, .jig-slow')).toHaveLength(0)
  }
  await tap('Zoom in')
  const warm = screen.getByTestId('particles-warm').querySelectorAll('circle.jig-fast')
  const cool = screen.getByTestId('particles-cool').querySelectorAll('circle.jig-slow')
  expect(warm.length).toBeGreaterThanOrEqual(5)
  expect(cool.length).toBe(warm.length)
})

test('no stop of the lens shows more than ten labels in the picture', async () => {
  const { container } = await lensAfter('Medium', 'High')
  for (const moment of MOMENTS) {
    await tap(moment)
    expect(container.querySelectorAll('svg.lab text').length, moment).toBeLessThanOrEqual(10)
  }
})

test('one main button walks through the stops in order, and only the last offers the story', async () => {
  // The biggest button must lead through the science, not past it.
  await lensAfter('Medium')
  expect(screen.getByText('1 of 5: At the top')).toBeInTheDocument()
  for (const [i, moment] of MOMENTS.slice(1).entries()) {
    expect(screen.queryByRole('button', { name: 'Tell the energy story' })).not.toBeInTheDocument()
    await tap('Next')
    expect(screen.getByRole('button', { name: moment })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(`${i + 2} of 5: ${moment}`)).toBeInTheDocument()
  }
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Tell the energy story' })).toHaveClass('chunky--primary')
})

test('with nothing tested, the main button sends the child to choose a start', async () => {
  await lensAfter()
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  await tap('Choose a start')
  expect(screen.getByRole('button', { name: '1 Predict' })).toHaveAttribute('aria-current', 'step')
})

test('the jiggle can be watched again', async () => {
  // It stops by itself after a few seconds, so there is a way to see it once more.
  await lensAfter('Medium')
  expect(screen.queryByRole('button', { name: 'Watch them jiggle again' })).not.toBeInTheDocument()
  await tap('Zoom in')
  const before = screen.getByTestId('particles-warm')
  await tap('Watch them jiggle again')
  expect(screen.getByTestId('particles-warm')).not.toBe(before)
})

test('with calm movement nothing in the lens is set to move, and there is no replay button', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, motion: 'calm' }))
  const { container } = await lensAfter('Medium')
  expect(container.querySelector('.activity')).toHaveClass('activity--calm')
  await tap('Zoom in')
  expect(screen.getByTestId('particles-warm')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Watch them jiggle again' })).not.toBeInTheDocument()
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
  await tap('Stopped')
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

test.each([
  // [start, stored blocks left, moving blocks]: one block's worth of height turns into moving.
  ['High', 2, 1],
  ['Medium', 1, 1],
] as const)('rolling down from %s, the blocks are shared between stored and moving, and none go missing', async (start, left, moving) => {
    // The child counted the blocks at the top. Here they can count the same number, some now moving.
    await lensAfter(start)
    await tap('Rolling down')
    const stored = screen.getByTestId('down-stored')
    expect(stored.querySelectorAll('[data-block="stored"]')).toHaveLength(left)
    expect(stored.querySelectorAll('[data-block="gone"]')).toHaveLength(moving)
    expect(screen.getByTestId('down-moving').querySelectorAll('[data-block="moving"]')).toHaveLength(moving)
  },
)

test('rolling down from Low, its one block is shown half stored and half moving', async () => {
  await lensAfter('Low')
  await tap('Rolling down')
  expect(screen.getByTestId('down-stored').querySelectorAll('[data-block="stored"][data-half]')).toHaveLength(1)
  expect(screen.getByTestId('down-moving').querySelectorAll('[data-block="moving"][data-half]')).toHaveLength(1)
})

// The same blocks are carried along the track to the stop, so none ever go missing ------------

const count = (testId: string, block: string) =>
  screen.getByTestId(testId).querySelectorAll(`[data-block="${block}"]`).length

test.each([
  ['High', 3],
  ['Medium', 2],
] as const)('on the rough track from %s, one block of moving has turned into warming', async (start, blocks) => {
  await lensAfter(start)
  await tap('On the rough track')
  expect(count('track-moving', 'moving')).toBe(blocks - 1)
  expect(count('track-moving', 'gone')).toBe(1)
  expect(count('track-warming', 'warming')).toBe(1)
})

test.each([
  ['High', 3],
  ['Medium', 2],
] as const)('stopped after %s, every block is warming and none is missing', async (start, blocks) => {
  await lensAfter(start)
  await tap('Stopped')
  expect(count('stopped-moving', 'moving')).toBe(0)
  expect(count('stopped-moving', 'gone')).toBe(blocks)
  expect(count('stopped-warming', 'warming')).toBe(blocks)
})

test('from Low, its one block is half moving and half warming on the track, and all warming at the stop', async () => {
  await lensAfter('Low')
  await tap('On the rough track')
  expect(screen.getByTestId('track-moving').querySelectorAll('[data-block="moving"][data-half]')).toHaveLength(1)
  expect(screen.getByTestId('track-warming').querySelectorAll('[data-block="warming"][data-half]')).toHaveLength(1)
  await tap('Stopped')
  expect(count('stopped-warming', 'warming')).toBe(1)
})
