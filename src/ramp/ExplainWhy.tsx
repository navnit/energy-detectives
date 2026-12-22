import type { Dispatch } from 'react'
import type { Support } from '../lib/storage'
import { NearlyNote } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { BulbIcon, TickIcon } from '../ui/icons'
import { COPY, STEP_LABEL, WHY_LABEL, WHY_ORDER } from './copy'
import { testedBothCompared } from './explain'
import { PICTURE_VIEW } from './ExplainStory'
import { LabScene } from './LabScene'
import { stopCentre } from './model'
import type { StartId } from './model'
import type { RampAction, RampState } from './state'
import { TestOverlay } from './TestPanel'

function RunPicture({ start, label, caption }: { start: StartId; label: string; caption: readonly [string, string] }) {
  return (
    <figure className="run">
      <figcaption>
        <strong>{caption[0]}</strong> {caption[1]}
      </figcaption>
      <div className="picture">
        <LabScene
          ariaLabel={label}
          labels={false}
          plain
          viewBox={PICTURE_VIEW}
          width={1024}
          height={316}
          ball={{ centre: stopCentre(start) }}
        >
          <TestOverlay start={start} ended bare />
        </LabScene>
      </div>
    </figure>
  )
}

interface ExplainProps {
  state: RampState
  dispatch: Dispatch<RampAction>
  support: Support
  /** True for a moment after the screen changes, when a stray second tap should do nothing. */
  isSettling: () => boolean
}

/** Explain, part 2: say why the higher start rolled further. */
export function ExplainWhy({ state, dispatch, support, isSettling }: ExplainProps) {
  const { why } = state
  const both = testedBothCompared(state.tested)
  const right = why.checked === 'right'
  // Answering is not enough: the case closes once every start has been tested too.
  const done = right && state.completed
  const nearly = right && !state.completed
  const showClue = !right && (support === 'full' || state.wrongChecks > 0)
  const wrong = why.checked === 'wrong' ? why.answer : null
  return (
    <>
      <div className="explain">
        {/* One above the other at the same scale, so how much further High went can be seen directly.
            What happened is written above each, as in part 1; the hint or the ending sits beside them. */}
        <div className="compare">
          <RunPicture start="medium" label={COPY.why.pictures.medium} caption={COPY.why.medium} />
          <RunPicture start="high" label={COPY.why.pictures.high} caption={COPY.why.high} />
          <div className="compare__aside">
            {/* The question stays on screen while the guide's line changes to feedback. */}
            {!done && <p className="name__question compare__question">{COPY.why.guide}</p>}
            {done ? (
              // A clear ending: the case is closed, and this is what was found.
              <div className="done" data-testid="done">
                <span className="done__stamp" aria-hidden="true">
                  <TickIcon />
                </span>
                <div>
                  <p className="done__title">{COPY.why.doneTitle}</p>
                  <p className="done__found">{COPY.why.doneFound}</p>
                </div>
              </div>
            ) : nearly ? (
              <NearlyNote text={COPY.why.nearly} />
            ) : (
              <p className="explain__hint">
                {both ? COPY.why.hintBefore : COPY.why.hintUntestedBefore} <strong>{STEP_LABEL.lens}</strong>{' '}
                {both ? COPY.why.hintAfter : COPY.why.hintUntestedAfter}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="activity__bottom activity__bottom--tray">
        <div role="group" aria-label={COPY.why.answersLabel} className="answers">
          {WHY_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={`answer${wrong === id ? ' answer--wrong' : ''}`}
              aria-pressed={why.answer === id}
              disabled={right}
              onClick={() => dispatch({ type: 'chooseWhy', answer: id })}
            >
              {why.answer === id && <TickIcon />}
              <span>{WHY_LABEL[id]}</span>
              {wrong === id && <span className="mark mark--wrong">{COPY.why.notThis}</span>}
            </button>
          ))}
        </div>
        <div className="controls controls--check">
          {showClue && (
            <ChunkyButton onClick={() => dispatch({ type: 'clue' })}>
              <BulbIcon />
              {COPY.clue}
            </ChunkyButton>
          )}
          {done ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.why.backToLibrary}
            </ChunkyButton>
          ) : nearly ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'predict' })}>
              {COPY.why.goTry}
            </ChunkyButton>
          ) : (
            <ChunkyButton
              size="big"
              variant="primary"
              disabled={why.answer === null}
              onClick={() => dispatch({ type: 'checkWhy' })}
            >
              {COPY.check}
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}
