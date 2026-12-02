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
  await tile(/^Sound/)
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

const notebookNow = () => within(screen.getByRole('dialog', { name: 'Detective notebook' }))
const stored = () => JSON.parse(window.localStorage.getItem('energy-detectives')!)

test('the notebook offers to start the activity again only when there is something to clear', async () => {
  render(<RampActivity />)
  await tap('Notebook')
  expect(notebookNow().queryByRole('button', { name: 'Start this activity again' })).not.toBeInTheDocument()
  await userEvent.click(notebookNow().getByRole('button', { name: 'Close' }))
  await tap('Medium')
  await tap('Let it go')
  await tap('Notebook')
  expect(notebookNow().getByRole('button', { name: 'Start this activity again' })).toBeInTheDocument()
})

test('starting again asks first, and "Keep them" changes nothing', async () => {
  render(<RampActivity />)
  await tap('Medium')
  await tap('Let it go')
  await tap('Notebook')
  await userEvent.click(notebookNow().getByRole('button', { name: 'Start this activity again' }))
  expect(notebookNow().getByText('Clear the tries and the notebook for Ramp Challenge? This cannot be undone.')).toBeInTheDocument()
  await userEvent.click(notebookNow().getByRole('button', { name: 'Keep them' }))
  expect(notebookNow().getByText('Medium: stopped short')).toBeInTheDocument()
  expect(stored().ramp.tested).toEqual(['medium'])
})

test('starting again clears this activity, keeps the settings and goes back to Predict', async () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({
      v: 1,
      support: 'reduced',
      voice: 'meera',
      ramp: { tested: ['medium', 'high'], completed: true, clean: true },
    }),
  )
  window.location.hash = '#/ramp'
  render(<App />)
  await tap('2 Test')
  await tap('Notebook')
  expect(notebookNow().getByText('A higher start means more stored energy.')).toBeInTheDocument()
  await userEvent.click(notebookNow().getByRole('button', { name: 'Start this activity again' }))
  await userEvent.click(notebookNow().getByRole('button', { name: 'Clear them' }))

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '1 Predict' })).toHaveAttribute('aria-current', 'step')
  expect(document.activeElement).toHaveTextContent('Where should the ball start so it rolls all the way to the flag?')
  expect(screen.getByRole('button', { name: '4 Explain' })).not.toHaveClass('pill--done')
  expect(stored().ramp).toEqual({ tested: [], completed: false, clean: false })
  expect(stored()).toMatchObject({ support: 'reduced', voice: 'meera' })

  await tap('Notebook')
  expect(notebookNow().getByText('Medium: not tried')).toBeInTheDocument()
  expect(notebookNow().queryByText('A higher start means more stored energy.')).not.toBeInTheDocument()
  await userEvent.click(notebookNow().getByRole('button', { name: 'Close' }))

  // And the library agrees.
  await userEvent.click(screen.getByRole('link', { name: 'Back to the activity library' }))
  expect(await screen.findByRole('link', { name: /Ramp Challenge/ })).toHaveTextContent('Not tried yet')
})

test('a try made after starting again is saved as a fresh start', async () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({ v: 1, ramp: { tested: ['high'], completed: true, clean: true } }),
  )
  render(<RampActivity />)
  await tap('Notebook')
  await userEvent.click(notebookNow().getByRole('button', { name: 'Start this activity again' }))
  await userEvent.click(notebookNow().getByRole('button', { name: 'Clear them' }))
  await tap('Low')
  await tap('Let it go')
  expect(stored().ramp).toEqual({ tested: ['low'], completed: false, clean: false })
})

test('the teacher demo has no "start again" in the notebook: it has Reset and saves nothing', async () => {
  render(<RampActivity demo />)
  await tap('Release hold')
  await tap('Medium')
  await tap('Let it go')
  await tap('Notebook')
  expect(notebookNow().queryByRole('button', { name: 'Start this activity again' })).not.toBeInTheDocument()
})

test('starting again from Predict itself still leaves focus on the question, not nowhere', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ramp: { tested: ['high'], completed: false, clean: false } }))
  render(<RampActivity />)
  await tap('Notebook')
  await userEvent.click(notebookNow().getByRole('button', { name: 'Start this activity again' }))
  await userEvent.click(notebookNow().getByRole('button', { name: 'Clear them' }))
  expect(document.activeElement).toHaveTextContent('Where should the ball start so it rolls all the way to the flag?')
})

test('the guide sits in the same place on every step: straight under the header', async () => {
  // Instructions that move about have to be found again each time.
  const { container } = render(<RampActivity />)
  const place = () => {
    const row = container.querySelector('.activity__guide')
    expect(row, 'guide row').not.toBeNull()
    expect(row!.previousElementSibling).toBe(container.querySelector('.activity__header'))
    expect(row!.querySelector('.guide__text')).not.toBeNull()
    expect(container.querySelectorAll('.guide')).toHaveLength(1)
  }
  place()
  for (const step of ['2 Test', '3 Look closer', '4 Explain']) {
    await tap(step)
    place()
  }
})

test('the guide row is the same element from step to step, so its announcements keep working', async () => {
  const { container } = render(<RampActivity />)
  const words = container.querySelector('.guide__words')
  await tap('4 Explain')
  expect(container.querySelector('.guide__words')).toBe(words)
  await tap('3 Look closer')
  expect(container.querySelector('.guide__words')).toBe(words)
})
