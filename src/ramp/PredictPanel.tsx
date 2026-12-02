import type { Dispatch } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { LockIcon, PlayIcon, TickIcon } from '../ui/icons'
import { COPY, START_LABEL } from './copy'
import { START_ORDER } from './model'
import type { RampAction, RampState } from './state'

/** Predict: pick where the ball starts, then let it go. */
export function PredictPanel({ state, dispatch }: { state: RampState; dispatch: Dispatch<RampAction> }) {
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
          variant="primary"
          disabled={state.chosen === null}
          onClick={() => dispatch({ type: 'release' })}
        >
          <PlayIcon />
          {COPY.predict.letItGo}
        </ChunkyButton>
      )}
    </div>
  )
}
