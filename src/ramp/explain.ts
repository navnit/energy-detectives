import { COPY, TILE } from './copy'
import type { RampState, TileId, WhyId } from './state'

export interface Feedback {
  right: boolean
  text: string
}

export interface StoryFeedback extends Feedback {
  /** The space holding the tile to change, so it can be marked. Null when nothing is wrong yet. */
  slot: 'top' | 'end' | null
  /** The tile to change. The last space can hold several, and only this one is marked. */
  tile: TileId | null
}

/** What went on at the end: the ball's moving energy went into warming and sound. */
const RIGHT_AT_END: TileId[] = ['thermal', 'sound']

/**
 * Checks the energy story. A wrong first space is reported before a wrong last space.
 * The last space is right with warming, sound or both, and nothing else in it.
 */
export function storyFeedback(top: TileId | null, end: readonly TileId[]): StoryFeedback {
  const wrong = (text: string, slot: StoryFeedback['slot'], tile: TileId | null): StoryFeedback => ({
    right: false,
    text,
    slot,
    tile,
  })
  if (top === null || end.length === 0) return wrong(COPY.story.fillBoth, null, null)
  if (top !== 'gravitational') {
    return wrong(TILE[top].kind === 'stored' ? COPY.story.topStoredWrong : COPY.story.topInAction, 'top', top)
  }
  const odd = end.find((t) => !RIGHT_AT_END.includes(t))
  if (odd === undefined) return { right: true, text: COPY.story.right, slot: null, tile: null }
  return wrong(TILE[odd].kind === 'stored' ? COPY.story.endStored : COPY.story.endLight, 'end', odd)
}

export function whyFeedback(answer: WhyId | null): Feedback {
  if (answer === 'more-stored') return { right: true, text: COPY.why.right }
  if (answer === 'heavier') return { right: false, text: COPY.why.heavier }
  if (answer === 'smoother') return { right: false, text: COPY.why.smoother }
  return { right: false, text: '' }
}

/** Part 2 compares Medium with High, so its lens clue only helps once both have been tested. */
export function testedBothCompared(tested: RampState['tested']): boolean {
  return tested.includes('medium') && tested.includes('high')
}

/** What a clue is about: the answer to "why", or one of the two spaces in the story. */
export type ClueTopic = 'top' | 'end' | 'why'

export function clueTopic(state: RampState): ClueTopic {
  if (state.explainPart === 'why') return 'why'
  return state.story.top === 'gravitational' ? 'end' : 'top'
}

/**
 * The clue that fits where the child is in Explain. `asked` is how many times a clue has
 * been asked for here: from the second time on, the clue says more.
 */
export function clueFor(state: RampState, asked = 1): string {
  const more = asked >= 2
  switch (clueTopic(state)) {
    case 'why':
      if (!testedBothCompared(state.tested)) return COPY.why.clueUntested
      return more ? COPY.why.clueMore : COPY.why.clue
    case 'end':
      return more ? COPY.story.clueEndMore : COPY.story.clueEnd
    case 'top':
      return more ? COPY.story.clueTopMore : COPY.story.clueTop
  }
}
