import { COPY, afterTry, sameResult, testGuide } from './copy'
import { START_ORDER } from './model'
import type { RampState } from './state'

/**
 * What the guide says now. It depends on the step and on what the child has already
 * done: tries on this visit and earlier ones, repeats, mistakes and clues. Feedback on
 * an answer, and clues, arrive as `state.message` and come first.
 *
 * Every line returned here is one of a fixed set (see `allSpokenLines`), because each
 * has a recorded clip. Nothing is generated while the child plays.
 */
export function guideLine(state: RampState, known: { completedBefore: boolean }): string {
  if (state.message) return state.message
  const { tested, lastRun, memory } = state
  const triedAll = START_ORDER.every((start) => tested.includes(start))

  switch (state.step) {
    case 'predict':
      if (memory.returning && tested.length > 0) {
        if (known.completedBefore) return COPY.predict.welcomeBackSolved
        return triedAll ? COPY.predict.welcomeBackAll : COPY.predict.welcomeBack
      }
      if (triedAll) return COPY.predict.allTried
      if (tested.length > 0 && lastRun !== null) return afterTry(lastRun)
      return COPY.predict.guide

    case 'test':
      if (state.running) return memory.rewatch ? COPY.test.rollingAgain : COPY.test.rolling
      if (lastRun === null) return COPY.test.nothingYet
      if (memory.repeat) return sameResult(lastRun)
      return testGuide(tested, lastRun)

    case 'lens':
      if (tested.length === 0) return COPY.lens.nothingTested
      if (state.moment === 'top') {
        // Back from a wrong answer in Explain to check the lens.
        const wrongSoFar = memory.wrong.top + memory.wrong.end + memory.wrong.why
        if (memory.cameFrom === 'explain' && wrongSoFar > 0) return COPY.lens.lookAgain
        if (tested.length === 1) return COPY.lens.topOneStart
      }
      return COPY.lens.guide[state.moment]

    case 'explain':
      if (state.explainPart === 'why' && state.why.checked === 'right' && !state.completed) return COPY.why.nearly
      return state.explainPart === 'story' ? COPY.story.guide : COPY.why.guide
  }
}
