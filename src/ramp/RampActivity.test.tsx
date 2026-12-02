import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RampActivity } from './RampActivity'

// The roll itself is covered in useRun.test.ts. Here it ends at once unless a test holds it.
const roll = vi.hoisted(() => ({ endsAtOnce: true }))
vi.mock('./useRun', async () => {
  const { useEffect } = await import('react')
  return {
    useRun: (_start: unknown, running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running && roll.endsAtOnce) onEnd()
      }, [running, onEnd])
      return { centre: null, t: 0, roll: 0 }
    },
  }
})

beforeEach(() => {
  roll.endsAtOnce = true
  window.localStorage.clear()
})

const tap = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))

async function testStart(name: 'Low' | 'Medium' | 'High') {
  await tap(name)
  await tap('Let it go')
}

test('Predict shows the question and three starts', () => {
  render(<RampActivity />)
  expect(screen.getByText('Where should the ball start so it rolls all the way to the flag?')).toBeInTheDocument()
  const starts = within(screen.getByRole('group', { name: 'Choose a start' })).getAllByRole('button')
  expect(starts.map((b) => b.textContent)).toEqual(['Low', 'Medium', 'High'])
  expect(screen.getByRole('button', { name: '1 Predict' })).toHaveAttribute('aria-current', 'step')
})

test('"Let it go" is disabled until a start is chosen', async () => {
  render(<RampActivity />)
  expect(screen.getByRole('button', { name: 'Let it go' })).toBeDisabled()
  await tap('Medium')
  expect(screen.getByRole('button', { name: 'Medium' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Let it go' })).toBeEnabled()
})

test('choosing Medium and letting go shows the Test screen with Medium: stopped short', async () => {
  render(<RampActivity />)
  await testStart('Medium')
  expect(screen.getByRole('button', { name: '2 Test' })).toHaveAttribute('aria-current', 'step')
  const tries = within(screen.getByRole('list', { name: 'Your tries' }))
  expect(tries.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'Low: not tried',
    'Medium: stopped short',
    'High: not tried',
  ])
  expect(screen.getByText('The ball stopped before the flag. Try another start and see what changes.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try another start' })).toHaveClass('chunky--primary')
})

/** The buttons in the bottom bar, left to right. */
const bottomBar = () =>
  [...document.querySelectorAll('.activity__bottom button')].map((b) => ({
    name: b.textContent,
    main: b.classList.contains('chunky--primary'),
  }))

test('after Medium then High, "Try another start" is still the highlighted button and the guide names the start that is left', async () => {
  render(<RampActivity />)
  await testStart('Medium')
  await tap('Try another start')
  await testStart('High')
  expect(screen.getByText('Same ball, same track. High rolled further than Medium. Now try Low.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try another start' })).toHaveClass('chunky--primary')
  expect(screen.getByRole('button', { name: 'Look closer' })).not.toHaveClass('chunky--primary')
  expect(screen.getByText('High reached the flag')).toBeInTheDocument()
})

test('the Test buttons never change places, however many starts have been tried', async () => {
  // A button that moves gets pressed by habit when the child meant the other one.
  render(<RampActivity />)
  const order = ['Watch again', 'Try another start', 'Look closer']
  await testStart('Medium')
  expect(bottomBar().map((b) => b.name)).toEqual(order)
  await tap('Try another start')
  await testStart('High')
  expect(bottomBar().map((b) => b.name)).toEqual(order)
  await tap('Try another start')
  await testStart('Low')
  expect(bottomBar().map((b) => b.name)).toEqual(order)
})

test('"Look closer" becomes the highlighted button only once all three starts are tried', async () => {
  render(<RampActivity />)
  const main = () => bottomBar().filter((b) => b.main).map((b) => b.name)
  await testStart('Medium')
  expect(main()).toEqual(['Try another start'])
  await tap('Try another start')
  await testStart('High')
  expect(main()).toEqual(['Try another start'])
  await tap('Try another start')
  await testStart('Low')
  expect(main()).toEqual(['Look closer'])
  expect(screen.getByText('Same ball, same track. High rolled further than Low. Look closer to find out why.')).toBeInTheDocument()
})

test('"Look closer" can still be opened before every start is tried: nothing is locked', async () => {
  render(<RampActivity />)
  await testStart('Medium')
  await tap('Look closer')
  expect(screen.getByRole('button', { name: '3 Look closer' })).toHaveAttribute('aria-current', 'step')
})

test('a marker labelled "Medium stopped here" stays after the High run', async () => {
  render(<RampActivity />)
  await testStart('Medium')
  expect(screen.queryByText('Medium stopped here')).not.toBeInTheDocument()
  await tap('Try another start')
  expect(screen.getByText('Medium stopped here')).toBeInTheDocument()
  await testStart('High')
  expect(screen.getByText('Medium stopped here')).toBeInTheDocument()
})

test('while the ball rolls the guide says to watch and no test buttons are offered', async () => {
  roll.endsAtOnce = false
  render(<RampActivity />)
  await testStart('Medium')
  expect(screen.getByText('Watch the ball.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Watch again' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Let it go' })).not.toBeInTheDocument()
})

test('tapping the Predict pill mid-roll returns to Predict and records no try', async () => {
  roll.endsAtOnce = false
  render(<RampActivity />)
  await testStart('Medium')
  await tap('1 Predict')
  expect(screen.getByRole('button', { name: 'Let it go' })).toBeInTheDocument()
  await tap('2 Test')
  expect(screen.getByText('Medium: not tried')).toBeInTheDocument()
  expect(screen.getByText('Choose a start in step 1, then let the ball go.')).toBeInTheDocument()
})

test('Test opened cold offers a way to choose a start', async () => {
  render(<RampActivity />)
  await tap('2 Test')
  await tap('Choose a start')
  expect(screen.getByRole('button', { name: '1 Predict' })).toHaveAttribute('aria-current', 'step')
})

test('every button and link on Predict and Test has an accessible name', async () => {
  render(<RampActivity />)
  const controls = () => [...screen.getAllByRole('button'), ...screen.getAllByRole('link')]
  controls().forEach((c) => expect(c).toHaveAccessibleName())
  await testStart('Medium')
  controls().forEach((c) => expect(c).toHaveAccessibleName())
})

test('the scene is described for people who cannot see it', async () => {
  render(<RampActivity />)
  expect(screen.getByRole('img', { name: /three starting spots marked High, Medium and Low\. No start is chosen yet\./ })).toBeInTheDocument()
  await testStart('Medium')
  expect(
    screen.getByRole('img', { name: /The ball started on Medium, rolled down the ramp and along the rough track, and stopped before the flag\./ }),
  ).toBeInTheDocument()
})

test('tapping a start spot on the ramp itself chooses that start', async () => {
  // The dashed circles look like something to tap, so they are.
  const { container } = render(<RampActivity />)
  const spot = container.querySelector<HTMLElement>('[data-spot="high"]')!
  await userEvent.click(spot)
  expect(screen.getByRole('button', { name: 'High' })).toHaveAttribute('aria-pressed', 'true')
  // They are a shortcut for fingers: the named buttons below serve keyboards and screen readers.
  expect(spot).toHaveAttribute('aria-hidden', 'true')
  expect(spot).toHaveAttribute('tabindex', '-1')
})

test('the start spots can only be tapped on Predict', async () => {
  const { container } = render(<RampActivity />)
  expect(container.querySelectorAll('[data-spot]')).toHaveLength(3)
  await tap('2 Test')
  expect(container.querySelectorAll('[data-spot]')).toHaveLength(0)
})

// When every start has been tried, Predict must offer what the guide suggests -----------------

test('before every start is tried, Predict has no "Look closer" button', async () => {
  render(<RampActivity />)
  await testStart('Medium')
  await tap('Try another start')
  expect(screen.queryByRole('button', { name: 'Look closer' })).not.toBeInTheDocument()
})

test('once every start is tried, Predict offers "Look closer" as the main button, at the right', async () => {
  // The guide says to look closer, so the button for it must be where the next action always is.
  render(<RampActivity />)
  for (const start of ['Medium', 'High', 'Low'] as const) {
    await testStart(start)
    await tap('Try another start')
  }
  expect(bottomBar().map((b) => b.name)).toEqual(['Low', 'Medium', 'High', 'Let it go', 'Look closer'])
  expect(bottomBar().filter((b) => b.main).map((b) => b.name)).toEqual(['Look closer'])
  // Choosing a start moves the highlight to "Let it go"; nothing changes place.
  await tap('High')
  expect(bottomBar().map((b) => b.name)).toEqual(['Low', 'Medium', 'High', 'Let it go', 'Look closer'])
  expect(bottomBar().filter((b) => b.main).map((b) => b.name)).toEqual(['Let it go'])
  await tap('Look closer')
  expect(screen.getByRole('button', { name: '3 Look closer' })).toHaveAttribute('aria-current', 'step')
})

test('coming back after trying every start, the guide says to look closer and the button is there', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ramp: { tested: ['low', 'medium', 'high'] } }))
  render(<RampActivity />)
  expect(
    screen.getByText('Welcome back, detective. You have tried every start. Look closer to see why they differ.'),
  ).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Look closer' })).toHaveClass('chunky--primary')
})
