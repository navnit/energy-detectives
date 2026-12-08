import { SHARED } from '../ui/shared-copy'
import { Fragment, useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { ArrowIcon, NextIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { tileInfo } from '../ui/tiles'
import { COPY, PICTURE_LABEL, STEP_LABEL, chainLine } from './copy'
import './chain.css'
import { ROUND, ROUNDS, ROUND_ORDER, STEP_ORDER, trayFor } from './model'
import { ChainPicture } from './Scenes'
import { chainReducer, initialChainState } from './state'
import type { ChainAction, ChainState } from './state'

interface ChainActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 6: build energy chains, fill a missing link, fix a chain, and build a branch. */
export function ChainActivity({ startStep, saved: savedProp, onSave = saveSaved }: ChainActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(chainReducer, undefined, () => openOnStep(initialChainState(opened.chain), chainReducer, STEP_ORDER, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.chain.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const solved = state.done.includes(state.round)
  const screenKey = [state.round, solved].join('|')
  const isSettling = useSettling(screenKey)
  const dispatch = useCallback(
    (action: ChainAction) => {
      if (!isSettling()) rawDispatch(action)
    },
    [isSettling],
  )

  const latest = useRef(opened)
  useEffect(() => {
    const before = latest.current
    const progress = {
      done: state.done,
      completed: state.completed || before.chain.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.chain.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.chain)) return
    latest.current = { ...before, chain: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.done, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'chain')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = chainLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.round, screenKey, restarts)
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${screenKey}|${state.slots.join()}`)

  const r = ROUND[state.round]
  const rounds = ROUNDS[state.step]
  const closed = state.done.length === ROUND_ORDER.length
  const doneSteps = STEP_ORDER.filter((s) => ROUNDS[s].every((x) => state.done.includes(x)))
  const usesTray = !closed && r.step !== 'fix'

  return (
    <div className={`activity activity--chain${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={false} voice={voice} wordsRef={guideWords} />

      <div className="explain explain--chain">
        {!closed && <p className="name__count">{COPY.count(rounds.indexOf(state.round) + 1, rounds.length)}</p>}
        {closed ? (
          <div className="done" data-testid="done">
            <span className="done__stamp" aria-hidden="true">
              <TickIcon />
            </span>
            <div>
              <p className="done__title">{COPY.doneTitle}</p>
              <p className="done__found">{COPY.doneFound}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="chain-picture-frame">
              <ChainPicture id={r.picture} label={PICTURE_LABEL[r.picture]} />
              {solved && (
                <span className="mark mark--right chain-tick" data-testid="right-mark">
                  <TickIcon />
                </span>
              )}
            </div>
            <ChainRow state={state} dispatch={dispatch} caption={caption} />
          </>
        )}
      </div>

      <div ref={bottom} className={`activity__bottom${usesTray ? ' activity__bottom--tray' : ''}`}>
        {usesTray && (
          <div role="group" aria-label={COPY.tilesLabel} className="tray">
            {trayFor(state.round).map((f) => (
              <EnergyTile
                key={f}
                info={tileInfo(f)}
                caption={caption}
                disabled={solved || (r.step !== 'gap' && state.slots.includes(f))}
                onClick={() => dispatch({ type: 'place', form: f })}
              />
            ))}
          </div>
        )}
        <div className={usesTray ? 'controls controls--check' : 'controls controls--end'}>
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.backToLibrary}
            </ChunkyButton>
          ) : solved || r.step === 'gap' ? (
            <ChunkyButton size="big" variant="primary" className="chain-next" disabled={!solved || closed} onClick={() => dispatch({ type: 'next' })}>
              {COPY.next}
              <NextIcon />
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" className="chain-next" onClick={() => dispatch({ type: 'check' })}>
              {COPY.check}
            </ChunkyButton>
          )}
        </div>
      </div>

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.done.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="chains">{COPY.notebook.chains}</h3>
          <ul aria-labelledby="chains" className="tries__list">
            {STEP_ORDER.map((s) => (
              <li key={s} className={ROUNDS[s].every((x) => state.done.includes(x)) ? 'tries__done' : undefined}>
                {STEP_LABEL[s].slice(2)}: {SHARED.doneOf(ROUNDS[s].filter((x) => state.done.includes(x)).length, ROUNDS[s].length)}
              </li>
            ))}
          </ul>
          {completed && (
            <div className="dialog__section">
              <p>
                <strong>{COPY.notebook.finding}</strong>
              </p>
            </div>
          )}
        </NotebookFrame>
      )}
    </div>
  )
}

/** The chain itself: spaces joined by arrows, or for a branch, one input and three outputs. */
function ChainRow({ state, dispatch, caption }: { state: ChainState; dispatch: (a: ChainAction) => void; caption: boolean }) {
  const r = ROUND[state.round]
  const solved = state.done.includes(state.round)
  const slot = (i: number) => {
    const f = state.slots[i]
    const wrong = state.wrongAt === i
    const fixedTile = (r.step === 'gap' && i !== r.gap) || (r.step === 'branch' && i === 0)
    if (fixedTile && f) {
      return (
        <div className="chain-fixed" key={i}>
          <EnergyTile info={tileInfo(f)} caption={caption} />
        </div>
      )
    }
    const picked = r.step === 'fix' && state.aimed === i
    return (
      <button
        key={i}
        type="button"
        className={`space chain-space${f ? ' space--filled' : ''}${state.aimed === i && r.step !== 'fix' ? ' space--armed' : ''}${wrong ? ' space--wrong' : ''}${picked ? ' chain-space--picked' : ''}${r.step === 'gap' && i === r.gap ? ' chain-space--gap' : ''}`}
        aria-label={`${COPY.space(i + 1)}${f ? `: ${tileInfo(f).name}` : ''}${picked ? `, ${COPY.picked}` : ''}`}
        aria-pressed={r.step === 'fix' ? picked : undefined}
        disabled={solved || r.step === 'gap'}
        onClick={() => dispatch({ type: 'tapSpace', index: i })}
      >
        <span className="space__content">
          {f ? <EnergyTile info={tileInfo(f)} caption={caption} /> : r.step === 'gap' ? COPY.gapLabel : COPY.empty}
          {wrong && <span className="mark mark--wrong">{COPY.tryAnother}</span>}
        </span>
      </button>
    )
  }

  if (r.step === 'branch') {
    return (
      <div className="chain-branch" role="group" aria-label={COPY.chainLabel}>
        <div className="chain-branch__in">
          <p className="story__label">{COPY.goesIn}</p>
          {slot(0)}
        </div>
        <div className="chain-branch__arrows" aria-hidden="true">
          <ArrowIcon />
        </div>
        <div className="chain-branch__out">
          <p className="story__label">{COPY.comesOut}</p>
          <div className="chain-branch__outs">{[1, 2, 3].map((i) => slot(i))}</div>
        </div>
      </div>
    )
  }
  return (
    <div className="chain-row" role="group" aria-label={COPY.chainLabel}>
      {state.slots.map((_, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span className="chain-row__arrow" aria-hidden="true">
              <ArrowIcon />
            </span>
          )}
          {slot(i)}
        </Fragment>
      ))}
    </div>
  )
}
