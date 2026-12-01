import type { Dispatch, ReactNode } from 'react'
import type { Support } from '../lib/storage'
import { ChunkyButton } from '../ui/ChunkyButton'
import { BulbIcon, TickIcon } from '../ui/icons'
import { COPY, STEP_LABEL, WHY_LABEL, WHY_ORDER } from './copy'
import { PICTURE_VIEW } from './ExplainStory'
import { LabScene } from './LabScene'
import { stopCentre } from './model'
import type { StartId } from './model'
import type { RampAction, RampState } from './state'
import { TestOverlay } from './TestPanel'

function RunPicture({ start, label, caption }: { start: StartId; label: string; caption: readonly [string, string] }) {
  return (
    <figure className="run">
      <div className="picture">
        <LabScene
          ariaLabel={label}
          labels={false}
          plain
          viewBox={PICTURE_VIEW}
          width={482}
          height={178}
          ball={{ centre: stopCentre(start) }}
        >
          <TestOverlay start={start} ended bare />
        </LabScene>
      </div>
      <figcaption>
        <strong>{caption[0]}</strong> {caption[1]}
      </figcaption>
    </figure>
  )
}

interface ExplainProps {
  state: RampState
  dispatch: Dispatch<RampAction>
  support: Support
  guide: ReactNode
}

/** Explain, part 2: say why the higher start rolled further. */
export function ExplainWhy({ state, dispatch, support, guide }: ExplainProps) {
  const { why } = state
  const done = why.checked === 'right'
  const showClue = !done && (support === 'full' || state.wrongChecks > 0)
  return (
    <>
      <div className="explain">
        {guide}
        <div className="runs">
          <RunPicture start="medium" label={COPY.why.pictures.medium} caption={COPY.why.medium} />
          <RunPicture start="high" label={COPY.why.pictures.high} caption={COPY.why.high} />
        </div>
        <p className="explain__hint">
          {COPY.why.hintBefore} <strong>{STEP_LABEL.lens}</strong> {COPY.why.hintAfter}
        </p>
      </div>

      <div className="activity__bottom">
        <div role="group" aria-label={COPY.why.answersLabel} className="answers">
          {WHY_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className="answer"
              aria-pressed={why.answer === id}
              disabled={done}
              onClick={() => dispatch({ type: 'chooseWhy', answer: id })}
            >
              {why.answer === id && <TickIcon />}
              <span>{WHY_LABEL[id]}</span>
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
            <ChunkyButton size="big" variant="primary" href="#/">
              {COPY.why.backToLibrary}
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
