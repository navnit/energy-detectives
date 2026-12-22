import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HUNT } from './copy'
import { EvidenceActivity } from './EvidenceActivity'
import { KITCHEN_PACK } from './packs'

beforeEach(() => window.localStorage.clear())

const tap = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const things = () => within(screen.getByRole('group', { name: 'Things to try' }))
const cards = () => within(screen.getByRole('group', { name: 'What changed?' }))
const stored = () => JSON.parse(window.localStorage.getItem('energy-detectives')!)

const RIGHT_CARD = {
  Football: 'It moved',
  Swing: 'It moved',
  Torch: 'It lit up',
  Bell: 'It made a sound',
  Hands: 'It got warmer',
  'Rubber band': 'It changed shape',
} as const

async function tryThing(name: keyof typeof RIGHT_CARD) {
  await userEvent.click(things().getByRole('button', { name: new RegExp(`^${name}`) }))
  await userEvent.click(cards().getByRole('button', { name: RIGHT_CARD[name] }))
}

async function tryEverything() {
  for (const name of Object.keys(RIGHT_CARD) as (keyof typeof RIGHT_CARD)[]) await tryThing(name)
}

async function findEverything() {
  const spots = within(screen.getByRole('group', { name: 'Things in the playground' }))
  for (const name of ['Roundabout', 'Lamp', 'Radio', 'Hot drink', 'Trampoline']) {
    await userEvent.click(spots.getByRole('button', { name: new RegExp(`^${name}`) }))
  }
}

// Try it ------------------------------------------------------------------------------------

test('it opens on "Try it" with six things to tap and no cards yet', () => {
  render(<EvidenceActivity />)
  expect(screen.getByRole('heading', { name: 'Evidence Hunt' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '1 Try it' })).toHaveAttribute('aria-current', 'step')
  expect(screen.getByText('Tap something in the playground and see what happens.')).toBeInTheDocument()
  expect(things().getAllByRole('button').map((b) => b.textContent)).toEqual([
    'Swing',
    'Football',
    'Bell',
    'Torch',
    'Rubber band',
    'Hands',
  ])
  expect(screen.queryByRole('group', { name: 'What changed?' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
})

test('tapping a thing shows what it does and offers the five cards', async () => {
  render(<EvidenceActivity />)
  await userEvent.click(things().getByRole('button', { name: 'Bell' }))
  expect(things().getByRole('button', { name: 'Bell' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByText('What changed? Pick a card.', { selector: '.guide__text' })).toBeInTheDocument()
  expect(cards().getAllByRole('button').map((b) => b.textContent)).toEqual([
    'It moved',
    'It lit up',
    'It made a sound',
    'It got warmer',
    'It changed shape',
  ])
})

test('the right card marks the thing as found, counts the evidence and puts the cards away', async () => {
  render(<EvidenceActivity />)
  await tryThing('Bell')
  expect(screen.getByText('Yes. The bell made a sound. Sound is evidence of energy.')).toBeInTheDocument()
  expect(things().getByRole('button', { name: /^Bell/ })).toHaveAccessibleName('Bell, found')
  expect(screen.getByText('Evidence found: 1 of 5 kinds')).toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'What changed?' })).not.toBeInTheDocument()
  expect(stored().evidence.tried).toEqual(['bell'])
})

test('what a thing does is drawn in plain ink until its evidence is found, then in colour', async () => {
  // Otherwise the cards could be matched to the picture by colour alone.
  const { container } = render(<EvidenceActivity />)
  await userEvent.click(things().getByRole('button', { name: 'Torch' }))
  expect(container.querySelector('[data-thing="torch"]')).toHaveAttribute('data-state', 'acting')
  await userEvent.click(cards().getByRole('button', { name: 'It lit up' }))
  expect(container.querySelector('[data-thing="torch"]')).toHaveAttribute('data-state', 'found')
  expect(container.querySelector('[data-thing="bell"]')).toHaveAttribute('data-state', 'idle')
})

test('a wrong card is marked where it is and can be tried again', async () => {
  render(<EvidenceActivity />)
  await userEvent.click(things().getByRole('button', { name: 'Torch' }))
  await userEvent.click(cards().getByRole('button', { name: 'It made a sound' }))
  expect(cards().getByRole('button', { name: /^It made a sound/ })).toHaveTextContent('Not this one')
  expect(screen.getByText('Look again. Tap it once more and watch what it does.')).toBeInTheDocument()
  await userEvent.click(cards().getByRole('button', { name: 'It lit up' }))
  expect(screen.getByText('Yes. The torch lit up. Light is evidence of energy.')).toBeInTheDocument()
})

test('Next appears only when all six things are done, and leads to "Find it"', async () => {
  render(<EvidenceActivity />)
  await tryThing('Bell')
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  await tryThing('Swing')
  await tryThing('Football')
  await tryThing('Torch')
  await tryThing('Hands')
  await tryThing('Rubber band')
  expect(screen.getByText('Evidence found: 5 of 5 kinds')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Next' })).toHaveClass('chunky--primary')
  await tap('Next')
  expect(screen.getByRole('button', { name: '2 Find it' })).toHaveAttribute('aria-current', 'step')
})

// Find it -----------------------------------------------------------------------------------

test('"Find it" can be opened cold and asks for something moving among eight things', async () => {
  render(<EvidenceActivity />)
  await tap('2 Find it')
  expect(screen.getByText('Find something that is moving.')).toBeInTheDocument()
  const spots = within(screen.getByRole('group', { name: 'Things in the playground' }))
  expect(spots.getAllByRole('button')).toHaveLength(8)
})

test('finding the right thing marks it and asks for the next kind', async () => {
  const { container } = render(<EvidenceActivity />)
  await tap('2 Find it')
  await tap(/^Roundabout/)
  expect(screen.getByText('Well spotted. Find something that is giving out light.')).toBeInTheDocument()
  expect(container.querySelector('[data-spot="roundabout"]')).toHaveAttribute('data-state', 'found')
  expect(screen.getByText('Found: 1 of 5 kinds')).toBeInTheDocument()
  expect(stored().evidence.spotted).toEqual(['movement'])
})

test('a thing at rest is marked "Not this one" and is not said to have no energy', async () => {
  render(<EvidenceActivity />)
  await tap('2 Find it')
  await tap(/^Bicycle/)
  expect(screen.getByText('Nothing is happening there right now. That does not mean it has no energy.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Bicycle/ })).toHaveTextContent('Not this one')
  await tap(/^Roundabout/)
  expect(screen.queryByText('Not this one')).not.toBeInTheDocument()
})

test('after all five kinds are found, Next leads to "Say it"', async () => {
  render(<EvidenceActivity />)
  await tap('2 Find it')
  expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  await findEverything()
  expect(screen.getByText('Well spotted. You found all five kinds. Tap Next.')).toBeInTheDocument()
  await tap('Next')
  expect(screen.getByRole('button', { name: '3 Say it' })).toHaveAttribute('aria-current', 'step')
})

// Say it ------------------------------------------------------------------------------------

test('"Say it" asks the question with three answers, and Check waits for a choice', async () => {
  render(<EvidenceActivity />)
  await tap('3 Say it')
  expect(screen.getAllByText('How can you tell that energy is there?')).toHaveLength(2)
  const answers = within(screen.getByRole('group', { name: 'Choose an answer' })).getAllByRole('button')
  expect(answers).toHaveLength(3)
  expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled()
})

test('a wrong answer is marked and answered; the right one closes the case', async () => {
  // Every kind of clue already found: answering closes the case only once the hunt is done.
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, evidence: { tried: [], spotted: ['movement', 'light', 'sound', 'warming', 'shape'], completed: false, clean: false } }))
  render(<EvidenceActivity />)
  await tap('3 Say it')
  await tap('By how big the thing is.')
  await tap('Check')
  expect(screen.getByRole('button', { name: /^By how big the thing is\./ })).toHaveTextContent('Not this one')
  await tap(/^By what it does/)
  await tap('Check')
  const done = screen.getByTestId('done')
  expect(done).toHaveTextContent('Case closed')
  expect(done).toHaveTextContent('You found out: energy makes things move, work or change.')
  expect(screen.getByRole('link', { name: 'Back to the library' })).toHaveAttribute('href', '#/')
  expect(stored().evidence).toMatchObject({ completed: true, clean: false })
})

test('doing the whole hunt with no mistakes and no clue is saved as done alone', async () => {
  render(<EvidenceActivity />)
  await tryEverything()
  await tap('Next')
  await findEverything()
  await tap('Next')
  await tap(/^By what it does/)
  await tap('Check')
  expect(stored().evidence).toEqual({
    tried: ['football', 'swing', 'torch', 'bell', 'hands', 'band'],
    spotted: ['movement', 'light', 'sound', 'warming', 'shape'],
    completed: true,
    clean: true,
  })
})

test('with full support a clue is always offered; with reduced support only after a wrong answer', async () => {
  const { unmount } = render(<EvidenceActivity />)
  await tap('3 Say it')
  await tap('A clue')
  expect(screen.getByText('Think about the torch and the bell. They did not move away.')).toBeInTheDocument()
  unmount()
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, support: 'reduced' }))
  render(<EvidenceActivity />)
  await tap('3 Say it')
  expect(screen.queryByRole('button', { name: 'A clue' })).not.toBeInTheDocument()
  await tap('By how big the thing is.')
  await tap('Check')
  expect(screen.getByRole('button', { name: 'A clue' })).toBeInTheDocument()
})

// Notebook, memory, movement ------------------------------------------------------------------

test('the notebook lists the five kinds of evidence and where each was found', async () => {
  render(<EvidenceActivity />)
  await tryThing('Bell')
  await tryThing('Swing')
  await tap('Notebook')
  const notebook = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  expect(notebook.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'Movement: swing',
    'Light: not found yet',
    'Sound: bell',
    'Warming: not found yet',
    'Change of shape: not found yet',
  ])
  expect(notebook.queryByText(/We spot it by what it does/)).not.toBeInTheDocument()
})

test('starting again from the notebook clears the hunt and goes back to "Try it"', async () => {
  render(<EvidenceActivity />)
  await tryThing('Bell')
  await tap('2 Find it')
  await tap('Notebook')
  const notebook = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  await userEvent.click(notebook.getByRole('button', { name: 'Start this activity again' }))
  await userEvent.click(notebook.getByRole('button', { name: 'Clear them' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '1 Try it' })).toHaveAttribute('aria-current', 'step')
  expect(things().getByRole('button', { name: 'Bell' })).toHaveAccessibleName('Bell')
  expect(stored().evidence).toEqual({ tried: [], spotted: [], completed: false, clean: false })
})

test('a child who comes back finds their evidence kept and is welcomed back', () => {
  window.localStorage.setItem(
    'energy-detectives',
    JSON.stringify({ v: 1, evidence: { tried: ['bell', 'torch'], spotted: [], completed: false, clean: false } }),
  )
  render(<EvidenceActivity />)
  expect(screen.getByText('Welcome back, detective. Carry on hunting for evidence.')).toBeInTheDocument()
  expect(things().getByRole('button', { name: /^Bell/ })).toHaveAccessibleName('Bell, found')
  expect(screen.getByText('Evidence found: 2 of 5 kinds')).toBeInTheDocument()
})

test('calm movement is passed on to the pictures', () => {
  window.localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, motion: 'calm' }))
  const { container } = render(<EvidenceActivity />)
  expect(container.querySelector('.activity')).toHaveClass('activity--calm')
})

test('focus moves to the guide line when the step changes, and every control has a name', async () => {
  render(<EvidenceActivity />)
  await tap('2 Find it')
  expect(document.activeElement).toHaveTextContent('Find something that is moving.')
  ;[...screen.getAllByRole('button'), ...screen.getAllByRole('link')].forEach((c) => expect(c).toHaveAccessibleName())
  await tap('3 Say it')
  ;[...screen.getAllByRole('button'), ...screen.getAllByRole('link')].forEach((c) => expect(c).toHaveAccessibleName())
})

test('what the child is looking for stays on screen after a miss', async () => {
  // The guide's line changes to feedback, so the goal must not disappear with it.
  render(<EvidenceActivity />)
  await tap('2 Find it')
  expect(screen.getByText('Looking for: something moving')).toBeInTheDocument()
  await tap(/^Bicycle/)
  expect(screen.getByText('Looking for: something moving')).toBeInTheDocument()
  await tap(/^Roundabout/)
  expect(screen.getByText('Looking for: something giving out light')).toBeInTheDocument()
})

// The second hunt runs on the same screen with the kitchen's things ---------------------------

test('Kitchen Clues shows its own six things and saves under its own name', async () => {
  render(<EvidenceActivity pack={KITCHEN_PACK} />)
  expect(screen.getByRole('heading', { name: 'Kitchen Clues' })).toBeInTheDocument()
  expect(screen.getByText('Tap something in the kitchen and see what happens.')).toBeInTheDocument()
  expect(things().getAllByRole('button').map((b) => b.textContent)).toEqual(['Fridge', 'Tap', 'Whisk', 'Timer', 'Pan', 'Sponge'])
  await userEvent.click(things().getByRole('button', { name: 'Fridge' }))
  await userEvent.click(cards().getByRole('button', { name: 'It lit up' }))
  expect(screen.getByText('Yes. The fridge lit up inside. Light is evidence of energy.')).toBeInTheDocument()
  expect(stored().kitchen.tried).toEqual(['fridge'])
  expect(stored().evidence.tried).toEqual([])
})

test('Kitchen Clues has eight things to search and its own closing question', async () => {
  render(<EvidenceActivity pack={KITCHEN_PACK} />)
  await tap('2 Find it')
  const spots = within(screen.getByRole('group', { name: 'Things in the room' }))
  expect(spots.getAllByRole('button').map((b) => b.textContent)).toEqual([
    'Fan',
    'Chair',
    'Broom',
    'Fairy lights',
    'Alarm clock',
    'Toaster',
    'Dough',
    'Fruit bowl',
  ])
  await tap(/^Broom/)
  expect(screen.getByText('Nothing is happening there right now. That does not mean it has no energy.')).toBeInTheDocument()
  await tap('3 Say it')
  // The question is on screen beside its answers, not only in the guide's line.
  expect(screen.getAllByText('The fridge light is on, but nothing in the fridge is moving. Is that evidence of energy?')).toHaveLength(2)
  await tap('Yes. Light is evidence of energy.')
  await tap('Check')
  // Answered, but the clues have not all been found: the case stays open and says what is left.
  expect(screen.queryByTestId('done')).toBeNull()
  expect(screen.getByText(HUNT.say.nearly)).toBeInTheDocument()
})

test('the kitchen notebook asks before clearing Kitchen Clues, by name', async () => {
  render(<EvidenceActivity pack={KITCHEN_PACK} />)
  await userEvent.click(things().getByRole('button', { name: 'Pan' }))
  await userEvent.click(cards().getByRole('button', { name: 'It got warmer' }))
  await tap('Notebook')
  const notebook = within(screen.getByRole('dialog', { name: 'Detective notebook' }))
  expect(notebook.getByText('Warming: pan')).toBeInTheDocument()
  await userEvent.click(notebook.getByRole('button', { name: 'Start this activity again' }))
  expect(notebook.getByText('Clear the tries and the notebook for Kitchen Clues? This cannot be undone.')).toBeInTheDocument()
})
