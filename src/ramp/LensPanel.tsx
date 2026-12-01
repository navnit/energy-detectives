import type { Dispatch } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { COPY, MOMENT_LABEL } from './copy'
import type { Moment, RampAction, RampState } from './state'

const MOMENTS: Moment[] = ['top', 'down', 'track', 'stopped']

/** Where the dot sits in each little ramp picture. */
const DOT: Record<Moment, [number, number]> = {
  top: [9, 4],
  down: [15.5, 10],
  track: [30, 16.5],
  stopped: [38, 16.5],
}

function MiniRamp({ moment }: { moment: Moment }) {
  const [cx, cy] = DOT[moment]
  return (
    <svg
      viewBox="0 0 44 22"
      width="44"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 20V4l18 16z" />
      <path d="M22 20h20" />
      <circle cx={cx} cy={cy} r="3.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Look closer: step through four moments of the roll, then go and explain it. */
export function LensPanel({ state, dispatch }: { state: RampState; dispatch: Dispatch<RampAction> }) {
  const nothingTested = state.tested.length === 0
  return (
    <div className="controls controls--lens">
      <div role="group" aria-label={COPY.lens.momentsLabel} className="moments">
        {MOMENTS.map((moment) => (
          <button
            key={moment}
            type="button"
            className="moment"
            aria-pressed={state.moment === moment}
            disabled={nothingTested && moment !== 'top'}
            onClick={() => dispatch({ type: 'setMoment', moment })}
          >
            <MiniRamp moment={moment} />
            <span>{MOMENT_LABEL[moment]}</span>
          </button>
        ))}
      </div>
      <ChunkyButton variant="primary" className="lens-next" onClick={() => dispatch({ type: 'goStep', step: 'explain' })}>
        {COPY.lens.tellStory}
      </ChunkyButton>
    </div>
  )
}
