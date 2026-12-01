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

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))

test('when the pressed button disappears, focus moves to the guide line instead of being lost', async () => {
  render(<RampActivity />)
  await tap('Medium')
  await tap('Let it go')
  expect(document.activeElement).not.toBe(document.body)
  expect(document.activeElement).toHaveTextContent('The ball stopped before the flag. Try another start and see what changes.')
})

test('opening another step moves focus to its guide line, so it is read out', async () => {
  render(<RampActivity />)
  await tap('4 Explain')
  expect(document.activeElement).toHaveTextContent("Tell the ball's energy story. Fill the two empty spaces.")
  await tap('3 Look closer')
  expect(document.activeElement).toHaveTextContent('Choose a start in step 1 and let the ball go. Then look closer.')
})

test('moving to part 2 of Explain moves focus to the new question', async () => {
  render(<RampActivity />)
  await tap('4 Explain')
  const tile = (name: RegExp) =>
    userEvent.click(within(screen.getByRole('group', { name: 'Energy tiles' })).getByRole('button', { name }))
  await tile(/^Gravitational/)
  await tap(/^At the top/)
  await tile(/^Sound/)
  await tap(/^Stopped at the flag/)
  await tap('Check')
  await tap('Next')
  expect(document.activeElement).toHaveTextContent('Why did the ball from High roll further?')
})

test('a control that stays on screen keeps the focus', async () => {
  render(<RampActivity />)
  await tap('Medium')
  expect(screen.getByRole('button', { name: 'Medium' })).toHaveFocus()
})

test('the notebook still shows what was found when the activity is opened again later', async () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({ v: 1, support: 'full', ramp: { tested: ['medium', 'high'], completed: true, clean: true } }),
  )
  window.location.hash = '#/ramp'
  render(<App />)
  expect(await screen.findByRole('button', { name: '4 Explain' })).toHaveClass('pill--done')
  await tap('Notebook')
  const notebook = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  expect(notebook.getByText('A higher start means more stored energy.')).toBeInTheDocument()
  expect(notebook.getByText('High: reached the flag')).toBeInTheDocument()
})
