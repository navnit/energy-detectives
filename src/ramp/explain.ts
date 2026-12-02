import { COPY, TILE } from './copy'
import type { RampState, TileId, WhyId } from './state'

export interface Feedback {
  right: boolean
  text: string
}

export interface StoryFeedback extends Feedback {
  /** The space holding the tile to change, so it can be marked. Null when nothing is wrong yet. */
  slot: 'top' | 'end' | null
}

/** Checks the energy story. A wrong first space is reported before a wrong last space. */
export function storyFeedback(top: TileId | null, end: TileId | null): StoryFeedback {
  const wrong = (text: string, slot: StoryFeedback['slot']): StoryFeedback => ({ right: false, text, slot })
  if (top === null || end === null) return wrong(COPY.story.fillBoth, null)
  if (top !== 'gravitational') {
    return wrong(TILE[top].kind === 'stored' ? COPY.story.topStoredWrong : COPY.story.topInAction, 'top')
  }
  if (end === 'thermal' || end === 'sound') return { right: true, text: COPY.story.right, slot: null }
  return wrong(TILE[end].kind === 'stored' ? COPY.story.endStored : COPY.story.endLight, 'end')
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

/** The clue that fits where the child is in Explain. */
export function clueFor(state: RampState): string {
  if (state.explainPart === 'why') {
    return testedBothCompared(state.tested) ? COPY.why.clue : COPY.why.clueUntested
  }
  return state.story.top === 'gravitational' ? COPY.story.clueEnd : COPY.story.clueTop
}
