import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { settle } from '../ui/settle'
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

// A second tap that lands just after the screen changes must not press whatever appeared under the finger.
const SETTLE = 250
const pause = () => new Promise((r) => setTimeout(r, SETTLE + 60))

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
  settle.ms = SETTLE
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const tap = async (name: string | RegExp) => {
  await pause()
  await userEvent.click(button(name))
}
const tile = async (name: RegExp) => {
  await pause()
  await userEvent.click(within(screen.getByRole('group', { name: 'Energy tiles' })).getByRole('button', { name }))
}

async function storyReadyToCheck() {
  render(<RampActivity />)
  await tap('4 Explain')
  await tile(/^Gravitational/)
  await tap(/^At the top/)
  await tile(/^Thermal/)
  await tap(/^Stopped at the flag/)
  await pause()
}

test('a double tap on "Look closer" opens the lens at the top and goes no further', async () => {
  render(<RampActivity />)
  await tap('Medium')
  await tap('Let it go')
  await pause()
  await userEvent.dblClick(button('Look closer'))
  expect(button('3 Look closer')).toHaveAttribute('aria-current', 'step')
  expect(button('At the top')).toHaveAttribute('aria-pressed', 'true')
})

test('a double tap on Check shows the story line and waits for Next', async () => {
  await storyReadyToCheck()
  await userEvent.dblClick(button('Check'))
  expect(
    screen.getByText('That is the story: stored energy at the top, movement on the way down, then warming and a little sound.'),
  ).toBeInTheDocument()
  expect(button('Next')).toBeInTheDocument()
})

test('a double tap on the right answer stays on the praise instead of leaving for the library', async () => {
  await storyReadyToCheck()
  await userEvent.click(button('Check'))
  await tap('Next')
  await tap('It had more stored energy at the start.')
  await pause()
  await userEvent.dblClick(button('Check'))
  expect(screen.getByText('Yes. A higher start means more stored energy, so the ball can roll further.')).toBeInTheDocument()
  expect(window.location.hash).not.toBe('#/')
})

test('once the screen has settled the new control works', async () => {
  await storyReadyToCheck()
  await userEvent.click(button('Check'))
  await tap('Next')
  expect(screen.getByText('Why did the ball from High roll further?')).toBeInTheDocument()
})

test('a roll that ends during the settle time is still recorded', async () => {
  // The roll's end is not a tap, so the guard must not swallow it.
  render(<RampActivity />)
  await tap('Medium')
  await tap('Let it go')
  expect(screen.getByText('Medium: stopped short')).toBeInTheDocument()
})

test('a double tap on Next moves one stop along the lens, not two', async () => {
  render(<RampActivity />)
  await tap('Medium')
  await tap('Let it go')
  await tap('Look closer')
  await pause()
  await userEvent.dblClick(button('Next'))
  expect(button('Rolling down')).toHaveAttribute('aria-pressed', 'true')
})
