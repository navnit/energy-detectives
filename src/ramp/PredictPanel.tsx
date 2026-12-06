import type { Dispatch } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { LensIcon, LockIcon, PlayIcon, TickIcon } from '../ui/icons'
import { COPY, START_LABEL } from './copy'
import { START_ORDER } from './model'
import type { RampAction, RampState } from './state'

/**
 * Predict: pick where the ball starts, then let it go. Once every start has been tried the guide
 * suggests looking closer, so "Look closer" joins the panel at the right. It is the main button
 * until a start is chosen; then "Let it go" is. Neither moves.
 */
export function PredictPanel({ state, dispatch }: { state: RampState; dispatch: Dispatch<RampAction> }) {
  const triedAll = START_ORDER.every((start) => state.tested.includes(start))
  const lookCloserFirst = triedAll && state.chosen === null
  return (
    <div className="controls controls--spread">
      <div role="group" aria-label={COPY.predict.chooseStart} className="choices">
        {START_ORDER.map((start) => {
          const picked = state.chosen === start
          return (
            <ChunkyButton
              key={start}
              size="big"
              selected={picked}
              aria-pressed={picked}
              onClick={() => dispatch({ type: 'choose', start })}
            >
              {picked && <TickIcon />}
              {START_LABEL[start]}
            </ChunkyButton>
          )
        })}
      </div>
      <div className="controls__end">
        {state.hold ? (
          <ChunkyButton size="big" disabled className="held">
            <span className="held__top">
              <LockIcon />
              {COPY.predict.letItGo}
            </span>
            <span className="held__sub">{COPY.predict.onHold}</span>
          </ChunkyButton>
        ) : (
          <ChunkyButton
            size="big"
            className="let-go"
            variant={lookCloserFirst ? undefined : 'primary'}
            disabled={state.chosen === null}
            onClick={() => dispatch({ type: 'release' })}
          >
            <PlayIcon />
            {COPY.predict.letItGo}
          </ChunkyButton>
        )}
        {triedAll && (
          <ChunkyButton
            size="big"
            className="look-closer"
            variant={lookCloserFirst ? 'primary' : undefined}
            onClick={() => dispatch({ type: 'goStep', step: 'lens' })}
          >
            <LensIcon />
            {COPY.test.lookCloser}
          </ChunkyButton>
        )}
      </div>
    </div>
  )
}
