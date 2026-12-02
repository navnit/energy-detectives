import { useId } from 'react'
import type { Dispatch } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { AgainIcon, LensIcon } from '../ui/icons'
import { COPY, START_LABEL, STOPPED_SHORT, reachedLabel, startLabel, tryOutcome } from './copy'
import { BALL_R, FLAG_X, KINK, START_ORDER, STARTS, reachesFlag, stopCentre } from './model'
import type { StartId } from './model'
import type { RampAction, RampState } from './state'

const MUTED = '#55637A'
const INK = '#14202E'

/** The list of starts and what happened to each. */
export function TriesPanel({ tested }: { tested: StartId[] }) {
  const heading = useId()
  return (
    <div className="tries">
      <h2 id={heading} className="tries__title">
        {COPY.test.tries}
      </h2>
      <ul aria-labelledby={heading} className="tries__list">
        {START_ORDER.map((start) => (
          <li key={start} className={tested.includes(start) ? 'tries__done' : undefined}>
            {START_LABEL[start]}: {tryOutcome(start, tested)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Drawn over the lab during and after a roll: where the ball started and how it ended.
 * `bare` leaves out the words, for the small pictures in Explain.
 */
export function TestOverlay({ start, ended, bare = false }: { start: StartId; ended: boolean; bare?: boolean }) {
  const from = STARTS[start].centre
  const stop = stopCentre(start)
  const reached = reachesFlag(start)
  const gapFrom = stop.x + BALL_R + 8
  const gapTo = FLAG_X - 8
  return (
    <g>
      <circle cx={from.x} cy={from.y} r="20" fill="none" stroke={MUTED} strokeWidth="2.5" strokeDasharray="5 6" />
      {!bare && (
        <text x={from.x + 34} y={from.y - 10} fontSize="18" fill={MUTED}>
          {startLabel(start)}
        </text>
      )}
      {ended && (
        <>
          <path
            d={`M${from.x + 16} ${from.y + 12}L${KINK.x} ${KINK.y}H${stop.x - BALL_R - 6}`}
            fill="none"
            stroke={MUTED}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 11"
          />
          {bare ? null : reached ? (
            <text x={stop.x - 8} y="336" fontSize="21" fontWeight="700" fill={INK} textAnchor="end">
              {reachedLabel(start)}
            </text>
          ) : (
            <>
              <text x={stop.x + BALL_R} y="322" fontSize="21" fontWeight="700" fill={INK} textAnchor="end">
                {STOPPED_SHORT[0]}
              </text>
              <text x={stop.x + BALL_R} y="346" fontSize="17" fill={MUTED} textAnchor="end">
                {STOPPED_SHORT[1]}
              </text>
              <path
                d={`M${gapFrom} ${stop.y}H${gapTo}M${gapFrom + 9} ${stop.y - 7}l-9 7 9 7M${gapTo - 9} ${stop.y - 7}l9 7-9 7`}
                fill="none"
                stroke={MUTED}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
        </>
      )}
    </g>
  )
}

/** Test: buttons for what to do once the ball has stopped. */
export function TestPanel({ state, dispatch }: { state: RampState; dispatch: Dispatch<RampAction> }) {
  if (state.running) return null

  if (state.lastRun === null) {
    return (
      <div className="controls controls--spread controls--end">
        <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'predict' })}>
          {COPY.test.chooseAStart}
        </ChunkyButton>
      </div>
    )
  }

  const lookCloser = (primary: boolean) => (
    <ChunkyButton
      key="lens"
      size={primary ? 'big' : 'normal'}
      variant={primary ? 'primary' : 'secondary'}
      onClick={() => dispatch({ type: 'goStep', step: 'lens' })}
    >
      <LensIcon size={primary ? 22 : 18} />
      {COPY.test.lookCloser}
    </ChunkyButton>
  )
  const tryAnother = (primary: boolean) => (
    <ChunkyButton
      key="another"
      size={primary ? 'big' : 'normal'}
      variant={primary ? 'primary' : 'secondary'}
      onClick={() => dispatch({ type: 'tryAnother' })}
    >
      {COPY.test.tryAnother}
    </ChunkyButton>
  )
  const watchAgain = (
    <ChunkyButton key="again" onClick={() => dispatch({ type: 'watchAgain' })}>
      <AgainIcon />
      {COPY.test.watchAgain}
    </ChunkyButton>
  )

  // With one start tested the next thing to do is try another; with two, look closer.
  const compare = state.tested.length >= 2
  // The quieter choices sit on the left; the main thing to do next is always bottom right.
  return (
    <div className="controls controls--spread">
      <div className="controls__pair">
        {watchAgain}
        {compare ? tryAnother(false) : lookCloser(false)}
      </div>
      {compare ? lookCloser(true) : tryAnother(true)}
    </div>
  )
}
