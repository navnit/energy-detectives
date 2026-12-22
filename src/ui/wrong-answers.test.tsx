import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { CarActivity } from '../car/CarActivity'
import { ChainActivity } from '../chain/ChainActivity'
import { COPY as CHAIN } from '../chain/copy'
import { HUNT } from '../evidence/copy'
import { EvidenceActivity } from '../evidence/EvidenceActivity'
import { FestivalActivity } from '../festival/FestivalActivity'
import { FuelActivity } from '../fuel/FuelActivity'
import { COPY as FUEL } from '../fuel/copy'
import { LauncherActivity } from '../launcher/LauncherActivity'
import type { Saved } from '../lib/storage'
import { COPY as RAMP } from '../ramp/copy'
import { RampActivity } from '../ramp/RampActivity'
import { COPY as SCAN } from '../scan/copy'
import { ScanActivity } from '../scan/ScanActivity'
import { COPY as SHIFT } from '../shift/copy'
import { ShiftActivity } from '../shift/ShiftActivity'
import { COPY as SORT } from '../sort/copy'
import { SortActivity } from '../sort/SortActivity'
import { TokensActivity } from '../tokens/TokensActivity'
import { TorchActivity } from '../torch/TorchActivity'
import { COPY as TORCH } from '../torch/copy'
import { WindupActivity } from '../windup/WindupActivity'
import { SHARED } from './shared-copy'

beforeEach(() => window.localStorage.clear())

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const tile = (name: RegExp) => fireEvent.click(within(screen.getByRole('group', { name: 'Energy tiles' })).getByRole('button', { name }))
const guide = () => document.querySelector('.guide__text')!.textContent

/** Each screen that keeps its question only in tiles or cards: the question, and a wrong answer to it. */
const ASKED: [string, ReactElement, string, () => void][] = [
  ['a chain to build', <ChainActivity startStep="build" />, CHAIN.ask('lamp'), () => (tile(/^Light/), tile(/^Electrical/), tap('Check'))],
  ['a missing link', <ChainActivity startStep="gap" />, CHAIN.ask('torchGap'), () => tile(/^Kinetic/)],
  ['a chain to fix', <ChainActivity startStep="fix" />, CHAIN.ask('torchFix'), () => tap('Check')],
  ['a branch', <ChainActivity startStep="branch" />, CHAIN.ask('mixer'), () => (tile(/^Light/), tile(/^Sound/), tile(/^Kinetic/), tap('Check'))],
  ['the torch chain', <TorchActivity startStep="explain" />, TORCH.explain.chainAsk, () => (tile(/^Light/), tile(/^Electrical/), tile(/^Sound/), tap('Check'))],
  ['the snack chain', <FuelActivity startStep="explain" />, FUEL.explain.chainAsk, () => (tile(/^Light/), tile(/^Kinetic/), tap('Check'))],
  ['a machine to pick', <ShiftActivity startStep="machine" />, SHIFT.jobAsk('light'), () => tap(/Heater/)],
  ['what goes in and comes out', <ScanActivity startStep="all" />, SCAN.all.question, () => (tile(/^Light/), tile(/^Kinetic/), tap('Check'))],
  ['a card to sort', <SortActivity startStep="sort" />, SORT.sort.question, () => tap('Happening now')],
  ['the evidence cards', <EvidenceActivity startStep="try" />, HUNT.try.ask, () => (tap('Swing'), tap('It lit up'))],
  ["the ball's story", <RampActivity startStep="explain" />, RAMP.story.guide, () => (tile(/^Chemical/), tile(/^Thermal/), tap('Check'))],
]

test.each(ASKED)('after a wrong answer the question is still on screen: %s', (_, activity, question, answerWrongly) => {
  // The guide's line changes to a hint. A child who has lost the question cannot try again.
  render(activity)
  answerWrongly()
  expect(guide()).not.toBe(question)
  expect(screen.getByText(question)).toBeInTheDocument()
})

test('why the higher start rolled further: the question stays after a wrong answer', () => {
  render(<RampActivity startStep="explain" />)
  tile(/^Gravitational/)
  tile(/^Thermal/)
  tap('Check')
  tap('Next')
  tap('The ball was heavier.')
  tap('Check')
  expect(guide()).toBe(RAMP.why.heavier)
  expect(screen.getByText(RAMP.why.guide)).toBeInTheDocument()
})

test.each<[string, ReactElement, RegExp]>([
  ['a tile, The Stopped Car', <CarActivity startStep="explain" />, /^Kinetic/],
  ['a sentence, Ten Tokens', <TokensActivity startStep="explain" />, /^Into sound and warming/],
  ['a tile, Elastic Launcher', <LauncherActivity startStep="explain" />, /^Elastic/],
  ['a tile, Wind-up Toy', <WindupActivity startStep="explain" />, /^Elastic/],
  ['a tile, naming a picture', <ScanActivity startStep="name" />, /^Kinetic/],
])('the right answer is marked as chosen, so it does not fade back with the others: %s', (_, activity, right) => {
  render(activity)
  tap(right)
  expect(screen.getByRole('button', { name: right })).toHaveAttribute('aria-pressed', 'true')
})

test('the right one in Shapeshifter Workshop does not fade back either', () => {
  render(<ShiftActivity startStep="main" />)
  tap(/^Kinetic/)
  expect(screen.getByRole('button', { name: /^Kinetic/ })).toHaveAttribute('aria-pressed', 'true')
})

const seen = (part: object) => ({ v: 1, ...part }) as unknown as Saved
test.each<[string, ReactElement]>([
  ['Elastic Launcher', <LauncherActivity startStep="lens" saved={seen({ launcher: { tried: ['lot'], completed: false, clean: false } })} onSave={() => {}} />],
  ['Wind-up Toy', <WindupActivity startStep="lens" saved={seen({ windup: { tried: [3], completed: false, clean: false } })} onSave={() => {}} />],
  ['Battery and Torch', <TorchActivity startStep="lens" saved={seen({ torch: { tried: ['medium'], completed: false, clean: false } })} onSave={() => {}} />],
  ['Fuel for the Detective', <FuelActivity startStep="lens" saved={seen({ fuel: { tried: ['apple'], completed: false, clean: false } })} onSave={() => {}} />],
])('the lens says its counted blocks are a model: %s', (_, activity) => {
  render(activity)
  expect(screen.getByText(SHARED.lensModel)).toBeInTheDocument()
})

test('the lens claims no model before there is anything to show', () => {
  render(<TorchActivity startStep="lens" />)
  expect(screen.queryByText(SHARED.lensModel)).not.toBeInTheDocument()
})

test('once the roundabout has run, its picture still shows it turning, not only its sound and warmth', () => {
  // The guide says "The roundabout is turning. What comes out of it?", and movement is the main answer.
  vi.useFakeTimers()
  render(<FestivalActivity startStep="ride" />)
  tap('Your push')
  tap('Try it')
  act(() => void vi.advanceTimersByTime(8000))
  vi.useRealTimers()
  expect(screen.getByText(/The roundabout is turning/)).toBeInTheDocument()
  expect(document.querySelector('[data-part=moving]')).toBeInTheDocument()
})
