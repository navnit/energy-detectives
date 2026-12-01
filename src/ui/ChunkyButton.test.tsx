import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChunkyButton } from './ChunkyButton'

test('renders a button by default', () => {
  render(<ChunkyButton>Let it go</ChunkyButton>)
  expect(screen.getByRole('button', { name: 'Let it go' })).toBeInTheDocument()
})

test('renders a link when href is given', () => {
  render(<ChunkyButton href="#/ramp">Ramp Challenge</ChunkyButton>)
  expect(screen.getByRole('link', { name: 'Ramp Challenge' })).toHaveAttribute('href', '#/ramp')
})

test('calls onClick when pressed', async () => {
  const onClick = vi.fn()
  render(<ChunkyButton onClick={onClick}>Check</ChunkyButton>)
  await userEvent.click(screen.getByRole('button', { name: 'Check' }))
  expect(onClick).toHaveBeenCalledTimes(1)
})

test('a disabled button does not call onClick', async () => {
  const onClick = vi.fn()
  render(<ChunkyButton disabled onClick={onClick}>Check</ChunkyButton>)
  await userEvent.click(screen.getByRole('button', { name: 'Check' }))
  expect(onClick).not.toHaveBeenCalled()
})
