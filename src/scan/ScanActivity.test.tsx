import { fireEvent, render, screen, within } from '@testing-library/react'

import { DEFAULT_SAVED } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { COPY, THING_LINE } from './copy'
import { ScanActivity } from './ScanActivity'

beforeEach(() => window.localStorage.clear())

function show(saved: Saved = DEFAULT_SAVED) {
  const onSave = vi.fn()
  render(<ScanActivity saved={saved} onSave={onSave} />)
  return onSave
}

const guide = () => document.querySelector('.activity__guide') as HTMLElement
const thing = (name: string) => within(screen.getByRole('group', { name: COPY.scan.thingsLabel })).getByRole('button', { name: new RegExp(`^${name}`) })
const tiles = () => within(screen.getByRole('group', { name: COPY.name.tilesLabel }))
const tile = (name: string) => tiles().getByRole('button', { name: new RegExp(`^${name}`) })
const step = (name: RegExp) => within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name })

test('scanning a thing names its energy on the picture, beside the thing', () => {
  // The name is shown where the child is looking, not only said by the guide.
  show()
  fireEvent.click(thing('Lamp'))
  expect(guide()).toHaveTextContent(THING_LINE.lamp)
  const card = screen.getByTestId('scan-card')
  expect(card).toHaveTextContent('Light')
  expect(card).toHaveTextContent('It lights up.')
})

test('the battery is shown as stored chemical energy, as a rectangle', () => {
  show()
  fireEvent.click(thing('Battery'))
  const card = screen.getByTestId('scan-card')
  expect(card).toHaveTextContent('Chemical')
  expect(card.querySelector('.tile')).toHaveAttribute('data-shape', 'rect')
})

test('the warm water zooms in to jiggling particles, and the jiggle can be started again', () => {
  show()
  fireEvent.click(thing('Warm water'))
  expect(screen.getByTestId('water-zoom')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: COPY.scan.jiggleAgain })).toBeInTheDocument()
  fireEvent.click(thing('Lamp'))
  expect(screen.queryByTestId('water-zoom')).not.toBeInTheDocument()
})

test('after all seven things, Next takes the child to Name it', () => {
  show()
  expect(screen.queryByRole('button', { name: /^Next/ })).not.toBeInTheDocument()
  for (const name of ['Lamp', 'Speaker', 'Warm water', 'Charger', 'Apple', 'Battery', 'Toy car']) fireEvent.click(thing(name))
  expect(screen.getByText(COPY.scan.met(6))).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /^Next/ }))
  expect(guide()).toHaveTextContent(COPY.name.question('football'))
})

test('Name it: a wrong tile is marked on the tile, the right one lets the child move on', () => {
  show()
  fireEvent.click(step(/Name it/))
  const next = screen.getByRole('button', { name: COPY.name.nextPicture })
  // The button is there from the start, so it never appears under a finger.
  expect(next).toBeDisabled()
  fireEvent.click(tile('Sound'))
  // The mark sits on the tile itself, where the child's eyes are.
  expect(tile('Sound').closest('.tray__slot')).toHaveTextContent(COPY.name.notThis)
  expect(guide()).toHaveTextContent(COPY.name.hint('football'))
  fireEvent.click(tile('Kinetic'))
  expect(guide()).toHaveTextContent(COPY.name.right('football'))
  expect(next).toBeEnabled()
  fireEvent.click(next)
  expect(guide()).toHaveTextContent(COPY.name.question('torch'))
  expect(screen.getByText(COPY.name.picture(2))).toBeInTheDocument()
})

const ALL_NAMED = ['football', 'torch', 'bell', 'soup', 'circuit', 'sandwich'] as const

test('Find them all: electrical goes in; three come out; then the TV; then the case is closed', () => {
  const onSave = show({ ...DEFAULT_SAVED, scan: { scanned: [], named: [...ALL_NAMED], solved: [], completed: false, clean: false } })
  fireEvent.click(step(/Find them all/))
  const check = () => fireEvent.click(screen.getByRole('button', { name: 'Check' }))
  for (const name of ['Electrical', 'Kinetic', 'Sound', 'Thermal']) fireEvent.click(tile(name))
  expect(within(screen.getByRole('group', { name: COPY.all.comesOut })).getAllByRole('button')).toHaveLength(3)
  check()
  expect(guide()).toHaveTextContent(COPY.all.right('fan'))
  fireEvent.click(screen.getByRole('button', { name: /^Next/ }))
  expect(guide()).toHaveTextContent(COPY.all.ask('tv'))
  for (const name of ['Electrical', 'Light', 'Sound', 'Thermal']) fireEvent.click(tile(name))
  check()
  expect(screen.getByTestId('done')).toHaveTextContent(COPY.all.doneTitle)
  expect(screen.getByRole('link', { name: COPY.all.backToLibrary })).toHaveAttribute('href', '#/')
  expect(onSave).toHaveBeenLastCalledWith(
    expect.objectContaining({ scan: { scanned: [], named: [...ALL_NAMED], solved: ['fan', 'tv'], completed: true, clean: true } }),
  )
})

test('a wrong Check marks the tile to change on its space, and a clue appears', () => {
  show({ ...DEFAULT_SAVED, support: 'reduced' })
  fireEvent.click(step(/Find them all/))
  expect(screen.queryByRole('button', { name: /clue/i })).not.toBeInTheDocument()
  for (const name of ['Electrical', 'Kinetic', 'Light']) fireEvent.click(tile(name))
  fireEvent.click(screen.getByRole('button', { name: 'Check' }))
  const out = within(screen.getByRole('group', { name: COPY.all.comesOut }))
  expect(out.getByRole('button', { name: /Light/ })).toHaveTextContent(COPY.all.notThis)
  expect(screen.getByRole('button', { name: /clue/i })).toBeInTheDocument()
})

test('progress is saved as things are scanned, and a returning child is welcomed back', () => {
  const onSave = show()
  fireEvent.click(thing('Apple'))
  expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ scan: expect.objectContaining({ scanned: ['apple'] }) }))
})

test('a returning child sees what they found, and is welcomed back', () => {
  show({ ...DEFAULT_SAVED, scan: { scanned: ['lamp', 'apple'], named: [], solved: [], completed: false, clean: false } })
  expect(guide()).toHaveTextContent(COPY.scan.welcomeBack)
  expect(screen.getByText(COPY.scan.met(2))).toBeInTheDocument()
})

test('with both things right but pictures still to name, the case stays open and Name it is offered', () => {
  // Chemical energy never comes out of a fan or a TV, so the pictures are needed to meet every form.
  show({ ...DEFAULT_SAVED, scan: { scanned: [], named: [], solved: ['fan'], completed: false, clean: false } })
  fireEvent.click(step(/Find them all/))
  for (const name of ['Electrical', 'Light', 'Sound', 'Thermal']) fireEvent.click(tile(name))
  fireEvent.click(screen.getByRole('button', { name: 'Check' }))
  expect(screen.queryByTestId('done')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /^Name it/ }))
  expect(guide()).toHaveTextContent(COPY.name.question('football'))
})

test('coming back after closing the case shows the answer in the spaces', () => {
  show({ ...DEFAULT_SAVED, scan: { scanned: [], named: [...ALL_NAMED], solved: ['fan', 'tv'], completed: true, clean: true } })
  fireEvent.click(step(/Find them all/))
  expect(guide()).toHaveTextContent(COPY.all.welcomeBackDone)
  expect(screen.getByRole('button', { name: /Goes in/ })).toHaveTextContent('Electrical')
  expect(within(screen.getByRole('group', { name: COPY.all.comesOut })).getAllByRole('button')).toHaveLength(3)
  expect(screen.getByTestId('done')).toBeInTheDocument()
})
