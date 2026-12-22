import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RampActivity } from './RampActivity'
import { COPY } from './copy'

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

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const tap = (name: string | RegExp) => userEvent.click(button(name))
const tiles = () => within(screen.getByRole('group', { name: 'Energy tiles' }))
const topSpace = () => button(/^At the top/)
// The last space can hold several tiles, so it is a group: the tiles in it, and a place to add one.
const endSpace = () => screen.getByRole('group', { name: 'Stopped at the flag' })
const endAdd = () => within(endSpace()).getByRole('button', { name: /put it here|another tile/i })
const inEnd = (name: RegExp) => within(endSpace()).getByRole('button', { name })
const tray = (name: RegExp) => tiles().getByRole('button', { name })

/** Explain, with all three starts already tested, so finishing it closes the case. */
async function openExplainTested() {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ramp: { tested: ['low', 'medium', 'high'], completed: false, clean: false } }))
  render(<RampActivity />)
  await tap('4 Explain')
}

async function openExplain(support?: 'reduced') {
  if (support) window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, support }))
  const view = render(<RampActivity />)
  await tap('4 Explain')
  return view
}

/** Chooses a space, then a tile for it. */
async function place(tile: RegExp, space: () => HTMLElement) {
  await userEvent.click(space())
  await userEvent.click(tiles().getByRole('button', { name: tile }))
}

async function tellStory(top: RegExp, end: RegExp) {
  await place(top, topSpace)
  await place(end, endAdd)
  await tap('Check')
}

const STORY_RIGHT = 'That is the story: stored energy at the top, movement on the way down, then warming and a little sound.'

test('opened cold, part 1 shows three panels, six tiles, and Kinetic already placed', async () => {
  await openExplain()
  expect(screen.getByText("Tell the ball's energy story. Fill the two empty spaces.", { selector: '.guide__text' })).toBeInTheDocument()
  expect(topSpace()).toHaveTextContent('Tap a tile to put it here')
  expect(endSpace()).toHaveTextContent('Tap a tile to put it here')
  expect(endSpace()).toHaveTextContent('More than one tile fits here')
  expect(screen.getByTestId('given-tile')).toHaveTextContent('Kineticmovement energy')
  expect(tiles().getAllByRole('button').map((b) => b.textContent)).toEqual([
    'Gravitational potentialstored because of height',
    'Chemicalstored in food, fuel and batteries',
    'Elastic potentialstored when stretched or squashed',
    'Thermaljiggling particles',
    'Soundwhat you hear',
    'Lightwhat you see',
  ])
})

test('the three pictures are described', async () => {
  await openExplain()
  for (const name of [
    'The ball waiting at the top of the ramp',
    'The ball rolling down the ramp',
    'The ball stopped on the rough track at the flag',
  ]) {
    expect(screen.getByRole('img', { name })).toBeInTheDocument()
  }
})

test('stored tiles are rectangles and in-action tiles are pills', async () => {
  await openExplain()
  const shape = (name: RegExp) => tiles().getByRole('button', { name }).getAttribute('data-shape')
  expect([shape(/^Gravitational/), shape(/^Chemical/), shape(/^Elastic/)]).toEqual(['rect', 'rect', 'rect'])
  expect([shape(/^Thermal/), shape(/^Sound/), shape(/^Light/)]).toEqual(['pill', 'pill', 'pill'])
  expect(screen.getByTestId('given-tile')).toHaveAttribute('data-shape', 'pill')
})

test('a tapped tile goes straight into the first empty space', async () => {
  // One tap, no hidden "picked up" state to remember.
  await openExplain()
  await userEvent.click(tiles().getByRole('button', { name: /^Gravitational/ }))
  expect(topSpace()).toHaveTextContent('Gravitational potential')
  expect(tiles().getByRole('button', { name: /^Gravitational/ })).toBeDisabled()
  await userEvent.click(tiles().getByRole('button', { name: /^Sound/ }))
  expect(endSpace()).toHaveTextContent('Sound')
})

test('tapping a filled space empties it, and the next tile goes back there', async () => {
  await openExplain()
  await userEvent.click(tiles().getByRole('button', { name: /^Chemical/ }))
  await userEvent.click(tiles().getByRole('button', { name: /^Thermal/ }))
  await userEvent.click(topSpace())
  expect(topSpace()).toHaveTextContent('Tap a tile to put it here')
  expect(tiles().getByRole('button', { name: /^Chemical/ })).toBeEnabled()
  await userEvent.click(tiles().getByRole('button', { name: /^Gravitational/ }))
  expect(topSpace()).toHaveTextContent('Gravitational potential')
  expect(endSpace()).toHaveTextContent('Thermal')
})

test('tapping an empty space first chooses where the next tile goes', async () => {
  await openExplain()
  await userEvent.click(endAdd())
  await userEvent.click(tiles().getByRole('button', { name: /^Sound/ }))
  expect(endSpace()).toHaveTextContent('Sound')
  expect(topSpace()).toHaveTextContent('Tap a tile to put it here')
})

test('after a wrong Check, a tapped tile replaces the one that was marked', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Light/)
  await userEvent.click(tiles().getByRole('button', { name: /^Thermal/ }))
  expect(endSpace()).toHaveTextContent('Thermal')
  expect(topSpace()).toHaveTextContent('Gravitational potential')
})

test('tiles can be placed with the keyboard alone', async () => {
  await openExplain()
  endAdd().focus()
  await userEvent.keyboard('{Enter}')
  tiles().getByRole('button', { name: /^Sound/ }).focus()
  await userEvent.keyboard('{Enter}')
  expect(endSpace()).toHaveTextContent('Sound')
})

test('Check with Gravitational potential and Thermal shows the story line and a Next button', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Thermal/)
  expect(screen.getByText(STORY_RIGHT)).toBeInTheDocument()
  expect(button('Next')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Check' })).not.toBeInTheDocument()
})

test('Check with Gravitational potential and Sound is also right', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Sound/)
  expect(screen.getByText(STORY_RIGHT)).toBeInTheDocument()
})

test('Check with Chemical on top shows the height hint and keeps the tiles in place', async () => {
  await openExplain()
  await tellStory(/^Chemical/, /^Thermal/)
  expect(
    screen.getByText('That energy is stored, but not because of height. What made energy wait in the ball at the top?'),
  ).toBeInTheDocument()
  expect(topSpace()).toHaveTextContent('Chemical')
  expect(endSpace()).toHaveTextContent('Thermal')
  expect(button('Check')).toBeInTheDocument()
})

test('Check with an empty space asks for both', async () => {
  await openExplain()
  await tap('Check')
  expect(screen.getByText('Fill both empty spaces first.')).toBeInTheDocument()
})

test('Next shows "Why did the ball from High roll further?" with three answers and two pictures', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  expect(screen.getByText('Why did the ball from High roll further?', { selector: '.guide__text' })).toBeInTheDocument()
  const answers = within(screen.getByRole('group', { name: 'Choose an answer' })).getAllByRole('button')
  expect(answers.map((b) => b.textContent)).toEqual([
    'It had more stored energy at the start.',
    'The ball was heavier.',
    'The track was smoother.',
  ])
  expect(screen.getByRole('img', { name: 'The ball from the Medium start stopped before the flag' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'The ball from the High start reached the flag' })).toBeInTheDocument()
  expect(screen.getByText(/^Not sure\?/)).toHaveTextContent(
    'Not sure? Test Medium and High first, then tap 3 Look closer to see them in the lens.',
  )
  expect(button('Check')).toBeDisabled()
})

test('a wrong answer in part 2 gets its own hint', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  await tap('The ball was heavier.')
  await tap('Check')
  expect(screen.getByText('It was the same ball both times. What was different about the start?')).toBeInTheDocument()
})

test('choosing "It had more stored energy at the start." and Check shows "Back to the library"', async () => {
  await openExplainTested()
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  await tap('It had more stored energy at the start.')
  await tap('Check')
  expect(screen.getByText('Yes. A higher start means more stored energy, so the ball can roll further.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to the library' })).toHaveAttribute('href', '#/')
})

test('with full support the clue button is always shown and captions are visible', async () => {
  await openExplain()
  expect(screen.getByText('stored because of height')).toBeInTheDocument()
  await tap('A clue')
  expect(screen.getByText('The ball was high up on the ramp.')).toBeInTheDocument()
})

test('with reduced support captions are hidden and the clue button appears only after a wrong Check', async () => {
  await openExplain('reduced')
  expect(screen.queryByText('stored because of height')).not.toBeInTheDocument()
  expect(screen.queryByText('movement energy')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'A clue' })).not.toBeInTheDocument()
  await tellStory(/^Chemical/, /^Thermal/)
  expect(button('A clue')).toBeInTheDocument()
})

test('the Notebook lists tries, and shows the story only once the activity is complete', async () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ramp: { tested: ['low', 'high'], completed: false, clean: false } }))
  render(<RampActivity />)
  await tap('Medium')
  await tap('Let it go')
  await tap('Notebook')
  const notebook = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  expect(notebook.getByText('Medium: stopped short')).toBeInTheDocument()
  expect(notebook.queryByText(/At the top: gravitational potential/)).not.toBeInTheDocument()
  await userEvent.click(notebook.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await tap('4 Explain')
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  await tap('It had more stored energy at the start.')
  await tap('Check')
  await tap('Notebook')
  const after = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  expect(
    after.getByText(
      'At the top: gravitational potential, stored. Rolling down: kinetic, in action. At the end: thermal and sound, in action.',
    ),
  ).toBeInTheDocument()
  expect(after.getByText('A higher start means more stored energy.')).toBeInTheDocument()
})

test('every control in Explain has an accessible name', async () => {
  await openExplain()
  ;[...screen.getAllByRole('button'), ...screen.getAllByRole('link')].forEach((c) => expect(c).toHaveAccessibleName())
})

test('once Medium and High are both tested, the part 2 hint points back at the lens', async () => {
  render(<RampActivity />)
  for (const start of ['Medium', 'High']) {
    await tap('1 Predict')
    await tap(start)
    await tap('Let it go')
  }
  await tap('4 Explain')
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  expect(screen.getByText(/^Not sure\?/)).toHaveTextContent('Not sure? Tap 3 Look closer to see the lens again.')
})

test('a wrong tile is marked in its own space, and the right one is left alone', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Light/)
  expect(endSpace()).toHaveTextContent('Not this one')
  expect(topSpace()).not.toHaveTextContent('Try another tile')
  await userEvent.click(inEnd(/^Light/))
  expect(endSpace()).not.toHaveTextContent('Not this one')
})

test('when the story is right, each space shows a tick', async () => {
  await openExplain()
  expect(screen.queryAllByTestId('right-mark')).toHaveLength(0)
  await tellStory(/^Gravitational/, /^Thermal/)
  expect(screen.getAllByTestId('right-mark')).toHaveLength(3)
})

test('a wrong answer in part 2 is marked on the answer itself', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  await tap('The track was smoother.')
  await tap('Check')
  expect(button(/^The track was smoother\./)).toHaveTextContent('Not this one')
  await tap('The ball was heavier.')
  expect(screen.queryByText('Not this one')).not.toBeInTheDocument()
})

test('finishing shows a clear ending that says what was found', async () => {
  await openExplainTested()
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  expect(screen.queryByText('Case closed')).not.toBeInTheDocument()
  await tap('It had more stored energy at the start.')
  await tap('Check')
  const done = screen.getByTestId('done')
  expect(done).toHaveTextContent('Case closed')
  expect(done).toHaveTextContent('You found out: a higher start means more stored energy.')
})

// More than one tile in the last space ------------------------------------------------------

test('the last space takes more than one tile, and warming with sound is right', async () => {
  // The ball's moving energy went into warming and into sound, so a child can show both.
  await openExplain()
  await userEvent.click(tray(/^Gravitational/))
  await userEvent.click(tray(/^Thermal/))
  expect(endAdd()).toHaveTextContent('Another tile can go here')
  await userEvent.click(tray(/^Sound/))
  expect(inEnd(/^Thermal/)).toBeInTheDocument()
  expect(inEnd(/^Sound/)).toBeInTheDocument()
  await tap('Check')
  expect(screen.getByText(STORY_RIGHT)).toBeInTheDocument()
})

test('tapping a tile in the last space takes it out, and focus stays nearby', async () => {
  await openExplain()
  await userEvent.click(tray(/^Gravitational/))
  await userEvent.click(tray(/^Thermal/))
  await userEvent.click(tray(/^Sound/))
  await userEvent.click(inEnd(/^Thermal/))
  expect(within(endSpace()).queryByRole('button', { name: /^Thermal/ })).not.toBeInTheDocument()
  expect(tray(/^Thermal/)).toBeEnabled()
  expect(endSpace()).toContainElement(document.activeElement as HTMLElement)
})

test('the last space holds three tiles, then says how to make room', async () => {
  // Without a limit the tiles would push the pictures off the screen.
  await openExplain()
  for (const name of [/^Gravitational/, /^Thermal/, /^Sound/, /^Light/]) await userEvent.click(tray(name))
  expect(endSpace()).toHaveTextContent('Full. Tap a tile to take it out.')
  expect(within(endSpace()).queryByRole('button', { name: /another tile/i })).not.toBeInTheDocument()
  expect(tray(/^Chemical/)).toBeDisabled()
  await userEvent.click(inEnd(/^Light/))
  expect(tray(/^Chemical/)).toBeEnabled()
})

test('one wrong tile among right ones is marked on that tile, and the next tile takes its place', async () => {
  await openExplain()
  for (const name of [/^Gravitational/, /^Thermal/, /^Light/]) await userEvent.click(tray(name))
  await tap('Check')
  expect(screen.getByText('Nothing lit up. Think about what the lens showed on the rough track.')).toBeInTheDocument()
  expect(inEnd(/^Light/)).toHaveTextContent('Not this one')
  expect(inEnd(/^Thermal/)).not.toHaveTextContent('Not this one')
  await userEvent.click(tray(/^Sound/))
  expect(
    within(endSpace())
      .getAllByRole('button')
      .map((b) => b.textContent?.replace(/\(.*\)/, '')),
  ).toEqual(['Thermaljiggling particles', 'Soundwhat you hear', 'Another tile can go here'])
})

test('the small pictures leave out the lamp', async () => {
  // Cut off at the top of a small picture, it looked like a smudge.
  const { container } = render(<RampActivity />)
  expect(container.querySelectorAll('[data-part="lamp"]')).toHaveLength(1)
  await tap('4 Explain')
  expect(container.querySelectorAll('[data-part="lamp"]')).toHaveLength(0)
})

test('finishing Explain before every start is tested says what is left, and offers the Test step', async () => {
  await openExplain()
  await tellStory(/^Gravitational/, /^Thermal/)
  await tap('Next')
  await tap('It had more stored energy at the start.')
  await tap('Check')
  expect(screen.queryByText('Case closed')).not.toBeInTheDocument()
  expect(screen.getByText(COPY.why.nearly)).toBeInTheDocument()
  await tap(COPY.why.goTry)
  expect(screen.getByRole('list', { name: 'Steps' }).querySelector('[aria-current=step]')).toHaveTextContent('1 Predict')
})
