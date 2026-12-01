import { COPY, TILE } from './copy'
import type { RampState, TileId, WhyId } from './state'

export interface Feedback {
  right: boolean
  text: string
}

/** Checks the energy story. A wrong first space is reported before a wrong last space. */
export function storyFeedback(top: TileId | null, end: TileId | null): Feedback {
  const wrong = (text: string): Feedback => ({ right: false, text })
  if (top === null || end === null) return wrong(COPY.story.fillBoth)
  if (top !== 'gravitational') {
    return wrong(TILE[top].kind === 'stored' ? COPY.story.topStoredWrong : COPY.story.topInAction)
  }
  if (end === 'thermal' || end === 'sound') return { right: true, text: COPY.story.right }
  return wrong(TILE[end].kind === 'stored' ? COPY.story.endStored : COPY.story.endLight)
}

export function whyFeedback(answer: WhyId | null): Feedback {
  if (answer === 'more-stored') return { right: true, text: COPY.why.right }
  if (answer === 'heavier') return { right: false, text: COPY.why.heavier }
  if (answer === 'smoother') return { right: false, text: COPY.why.smoother }
  return { right: false, text: '' }
}

/** The clue that fits where the child is in Explain. */
export function clueFor(state: RampState): string {
  if (state.explainPart === 'why') return COPY.why.clue
  return state.story.top === 'gravitational' ? COPY.story.clueEnd : COPY.story.clueTop
}
