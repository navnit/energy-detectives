import type { Dispatch } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { NextIcon } from '../ui/icons'
import { COPY, MOMENT_LABEL } from './copy'
import { MOMENT_ORDER } from './state'
import type { Moment, RampAction, RampState } from './state'

/** Where the dot sits in each little ramp picture. */
const DOT: Record<Exclude<Moment, 'particles'>, [number, number]> = {
  top: [9, 4],
  down: [15.5, 10],
  track: [30, 16.5],
  stopped: [38, 16.5],
}

function MiniPicture({ moment }: { moment: Moment }) {
  const frame = {
    viewBox: '0 0 44 22',
    width: 44,
    height: 22,
    'aria-hidden': true,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const
  if (moment === 'particles') {
    // A magnifying glass with dots in it: the zoomed-in view.
    return (
      <svg {...frame}>
        <circle cx="19" cy="10" r="8.5" />
        <path d="M25.5 16l6 5" />
        <circle cx="16" cy="8" r="1.6" fill="currentColor" stroke="none" />
        <circle cx="22" cy="9" r="1.6" fill="currentColor" stroke="none" />
        <circle cx="18" cy="13.5" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  const [cx, cy] = DOT[moment]
  return (
    <svg {...frame}>
      <path d="M4 20V4l18 16z" />
      <path d="M22 20h20" />
      <circle cx={cx} cy={cy} r="3.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

/**
 * Look closer: five stops along the roll. One big button always says what to do next,
 * so the easiest thing to tap leads through the science and not past it. The small
 * pictures show where you are and let you go back to any stop.
 */
export function LensPanel({ state, dispatch }: { state: RampState; dispatch: Dispatch<RampAction> }) {
  const nothingTested = state.tested.length === 0
  const at = MOMENT_ORDER.indexOf(state.moment)
  const next = MOMENT_ORDER[at + 1]
  return (
    <div className="controls controls--spread">
      <div className="lens-where">
        <div role="group" aria-label={COPY.lens.momentsLabel} className="moments">
          {MOMENT_ORDER.map((moment) => (
            <button
              key={moment}
              type="button"
              className="moment"
              aria-label={MOMENT_LABEL[moment]}
              aria-pressed={state.moment === moment}
              disabled={nothingTested && moment !== 'top'}
              onClick={() => dispatch({ type: 'setMoment', moment })}
            >
              <MiniPicture moment={moment} />
            </button>
          ))}
        </div>
        <p className="moments__now">{COPY.lens.stopOf(at + 1, MOMENT_ORDER.length, MOMENT_LABEL[state.moment])}</p>
      </div>
      {nothingTested ? (
        <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'predict' })}>
          {COPY.test.chooseAStart}
        </ChunkyButton>
      ) : next ? (
        <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'setMoment', moment: next })}>
          {COPY.lens.next}
          <NextIcon />
        </ChunkyButton>
      ) : (
        <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'explain' })}>
          {COPY.lens.tellStory}
        </ChunkyButton>
      )}
    </div>
  )
}
