import { fireEvent, render, screen, within } from '@testing-library/react'
import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ANSWER_LABEL, COPY } from './copy'
import { LauncherActivity } from './LauncherActivity'

// A launch ends at once, so tests need not wait for the car to roll.
vi.mock('./useLaunch', async () => {
  const { useEffect } = await import('react')
  return {
    PUSH: 0.2,
    useLaunch: (squash: unknown, running: boolean, onEnd: () => void) => {
      useEffect(() => {
        if (running && squash) onEnd()
      }, [squash, running, onEnd])
      return { carX: null, spring: 120 }
    },
  }
})

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<LauncherActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const choose = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: COPY.launch.chooseLabel })).getByRole('button', { name: new RegExp(`^${name}`) }))
const letGo = () => fireEvent.click(screen.getByRole('button', { name: COPY.launch.letGo }))
const step = (name: RegExp) => within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name })

test('choosing a squash and letting go launches the car, and the result is said and kept', () => {
  show()
  expect(screen.getByRole('button', { name: COPY.launch.letGo })).toBeDisabled()
  choose('A little')
  letGo()
  expect(guide()).toHaveTextContent(COPY.launch.result('short'))
  expect(screen.getByText('A little: too short')).toBeInTheDocument()
})

test('Let it go and Look closer are both on screen from the start, so neither moves', () => {
  show()
  expect(screen.getByRole('button', { name: COPY.launch.lookCloser })).toBeInTheDocument()
})

test('the lens counts the same blocks at each moment of the launch', () => {
  show()
  choose('A lot')
  letGo()
  fireEvent.click(screen.getByRole('button', { name: COPY.launch.lookCloser }))
  expect(screen.getByTestId('blocks-squashed').querySelectorAll('[data-block=stored]')).toHaveLength(3)
  fireEvent.click(screen.getByRole('button', { name: 'Moving' }))
  expect(screen.getByTestId('blocks-moving').querySelectorAll('[data-block=action]')).toHaveLength(3)
  fireEvent.click(screen.getByRole('button', { name: 'Stopped' }))
  expect(screen.getByTestId('blocks-stopped').querySelectorAll('[data-block=action]')).toHaveLength(3)
  expect(guide()).toHaveTextContent(COPY.lens.line('stopped'))
})

test('the lens lets a child switch between tested squashes to count blocks for each', () => {
  show({ ...DEFAULT_SAVED, launcher: { tried: ['little', 'lot'], completed: false, clean: false } })
  fireEvent.click(step(/Look closer/))
  expect(screen.getByTestId('blocks-squashed').querySelectorAll('[data-block=stored]')).toHaveLength(3)
  const switcher = within(screen.getByRole('group', { name: COPY.launch.chooseLabel }))
  expect(switcher.getByRole('button', { name: 'More' })).toBeDisabled()
  fireEvent.click(switcher.getByRole('button', { name: 'A little' }))
  expect(screen.getByTestId('blocks-squashed').querySelectorAll('[data-block=stored]')).toHaveLength(1)
})

test('before any launch, the lens asks for one and has no blocks', () => {
  show()
  fireEvent.click(step(/Look closer/))
  expect(guide()).toHaveTextContent(COPY.lens.noLaunch)
  expect(screen.queryByTestId('blocks-squashed')).not.toBeInTheDocument()
})

test('Explain: three questions, a wrong answer marked where it is, then the case closes', () => {
  const onSave = show({ ...DEFAULT_SAVED, launcher: { ...DEFAULT_SAVED.launcher, tried: ['little', 'more', 'lot'] } })
  fireEvent.click(step(/Explain/))
  const answers = () => within(screen.getByRole('group', { name: COPY.explain.answersLabel }))
  fireEvent.click(answers().getByRole('button', { name: /^Chemical/ }))
  expect(answers().getByRole('button', { name: /^Chemical/ }).closest('.tray__slot')).toHaveTextContent(COPY.explain.notThis)
  fireEvent.click(answers().getByRole('button', { name: /^Elastic potential/ }))
  fireEvent.click(screen.getByRole('button', { name: /^Next question/ }))
  fireEvent.click(answers().getByRole('button', { name: ANSWER_LABEL.warming }))
  fireEvent.click(screen.getByRole('button', { name: /^Next question/ }))
  fireEvent.click(answers().getByRole('button', { name: ANSWER_LABEL.more }))
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.explain.doneTitle)
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ launcher: expect.objectContaining({ completed: true, clean: false }) }))
})
