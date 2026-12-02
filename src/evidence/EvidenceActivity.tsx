import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useGuideVoice } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { BulbIcon, NextIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { SHARED } from '../ui/shared-copy'
import { EV, KIND_CARD, KIND_NAME, OBJECT_LABEL, SAY_LABEL, SAY_ORDER, SPOT_LABEL, STEP_LABEL, evidenceLine } from './copy'
import './evidence.css'
import { KIND_ORDER, OBJECT_KIND, OBJECT_ORDER, SPOT_KIND, kindsFound, nextToSpot } from './model'
import type { Kind } from './model'
import { FindScene, KIND_COLOUR, KindIcon, OBJECT_ACROSS, OBJECT_BOX, SPOT_ACROSS, SPOT_BOX, TryScene } from './Scenes'
import type { Box } from './Scenes'
import { evidenceReducer, initialEvidenceState } from './state'
import type { EvidenceAction, Step } from './state'

const STEPS: Step[] = ['try', 'find', 'say']

/** Places a tappable area over a thing in the picture. Scene units are stage pixels here. */
const over = (box: Box): CSSProperties => ({ left: box.x, top: box.y, width: box.w, height: box.h })

/** The five kinds of evidence as a row of badges, each filled in once it has been found. */
function Collection({ found, label }: { found: Kind[]; label: string }) {
  return (
    <div className="collection">
      <p className="collection__count">{label}</p>
      <ul className="collection__badges" aria-hidden="true">
        {KIND_ORDER.map((kind) => (
          <li key={kind} className={found.includes(kind) ? 'badge badge--found' : 'badge'} style={{ '--kind': KIND_COLOUR[kind] } as CSSProperties}>
            <KindIcon kind={kind} />
          </li>
        ))}
      </ul>
    </div>
  )
}

interface EvidenceActivityProps {
  /** Progress so far. Left out, it is read from the browser's storage. */
  saved?: Saved
  /** Called with new progress as evidence is found and when the hunt is completed. */
  onSave?: (saved: Saved) => void
}

/** Level 1: tap things to see what energy can do, find the same evidence elsewhere, then say how energy is spotted. */
export function EvidenceActivity({ saved: savedProp, onSave = saveSaved }: EvidenceActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(evidenceReducer, undefined, () =>
    initialEvidenceState({ tried: opened.evidence.tried, spotted: opened.evidence.spotted }),
  )
  const [completedBefore, setCompletedBefore] = useState(opened.evidence.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore

  // When what is on screen changes, taps are ignored for a moment, so a double tap
  // cannot press something that has only just appeared.
  const screenKey = [state.step, state.active, state.tried.length, state.spotted.length, state.say.checked === 'right'].join('|')
  const isSettling = useSettling(screenKey)
  const dispatch = useCallback(
    (action: EvidenceAction) => {
      if (!isSettling()) rawDispatch(action)
    },
    [isSettling],
  )

  // Keep progress up to date: what has been found, and whether the last
  // completion was done with no clue and no wrong answer.
  const latest = useRef(opened)
  useEffect(() => {
    const before = latest.current
    const evidence = {
      tried: state.tried,
      spotted: state.spotted,
      completed: state.completed || before.evidence.completed,
      clean: state.completed ? !state.usedClue && state.wrongChecks === 0 : before.evidence.clean,
    }
    if (JSON.stringify(evidence) === JSON.stringify(before.evidence)) return
    latest.current = { ...before, evidence }
    onSave(latest.current)
  }, [onSave, state.tried, state.spotted, state.completed, state.usedClue, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'evidence')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = evidenceLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, restarts)

  const { step, active, tried, spotted } = state
  const found = kindsFound(tried)
  const asking = active !== null && !tried.includes(active)
  const allTried = tried.length === OBJECT_ORDER.length
  const target = nextToSpot(spotted)
  const done = state.say.checked === 'right'
  const wrongSay = state.say.checked === 'wrong' ? state.say.answer : null
  const showClue = !done && (opened.support === 'full' || state.wrongChecks > 0)

  const doneSteps: Step[] = []
  if (allTried) doneSteps.push('try')
  if (target === null) doneSteps.push('find')
  if (completed) doneSteps.push('say')

  return (
    <div className={`activity${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={EV.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={step === 'say' && state.message === null} voice={voice} wordsRef={guideWords} />

      {step === 'try' && (
        <>
          <div className="activity__scene">
            <TryScene active={active} tried={tried} />
            <div role="group" aria-label={EV.try.thingsLabel}>
              {OBJECT_ACROSS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`thing${tried.includes(id) ? ' thing--found' : ''}`}
                  style={over(OBJECT_BOX[id])}
                  aria-pressed={active === id}
                  onClick={() => dispatch({ type: 'act', object: id })}
                >
                  <span className="thing__label">
                    {tried.includes(id) && <TickIcon />}
                    {OBJECT_LABEL[id]}
                    {tried.includes(id) && <span className="visually-hidden">, found</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="activity__bottom">
            <div className="controls controls--spread">
              {asking ? (
                <div role="group" aria-label={EV.try.cardsLabel} className="cards5">
                  {KIND_ORDER.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      className={`evidence-card${state.wrongCard === kind ? ' evidence-card--wrong' : ''}`}
                      onClick={() => dispatch({ type: 'pickCard', kind })}
                    >
                      <KindIcon kind={kind} />
                      <span>{KIND_CARD[kind]}</span>
                      {state.wrongCard === kind && <span className="mark mark--wrong">{EV.try.notThis}</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <Collection found={found} label={EV.try.found(found.length)} />
              )}
              {allTried && !asking && (
                <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'find' })}>
                  {EV.try.next}
                  <NextIcon />
                </ChunkyButton>
              )}
            </div>
          </div>
        </>
      )}

      {step === 'find' && (
        <>
          <div className="activity__scene">
            <FindScene spotted={spotted} />
            <div role="group" aria-label={EV.find.thingsLabel}>
              {SPOT_ACROSS.map((id) => {
                const kind = SPOT_KIND[id]
                const isFound = kind !== null && spotted.includes(kind)
                const missed = state.lastSpot === id && state.spotResult !== 'right'
                return (
                  <button
                    key={id}
                    type="button"
                    className={`thing${isFound ? ' thing--found' : ''}`}
                    style={over(SPOT_BOX[id])}
                    data-spot={id}
                    data-state={isFound ? 'found' : 'waiting'}
                    onClick={() => dispatch({ type: 'tapSpot', spot: id })}
                  >
                    <span className="thing__label">
                      {isFound && <TickIcon />}
                      {SPOT_LABEL[id]}
                      {isFound && <span className="visually-hidden">, found</span>}
                    </span>
                    {missed && <span className="mark mark--wrong thing__miss">{EV.try.notThis}</span>}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="activity__bottom">
            <div className="controls controls--spread">
              <Collection found={spotted} label={EV.find.found(spotted.length)} />
              {/* The goal stays put while the guide's line changes to feedback. */}
              {target !== null && <p className="looking-for">{EV.find.lookingFor(target)}</p>}
              {target === null && (
                <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'say' })}>
                  {EV.find.next}
                  <NextIcon />
                </ChunkyButton>
              )}
            </div>
          </div>
        </>
      )}

      {step === 'say' && (
        <>
          <div className="explain">
            <ul className="recap">
              {KIND_ORDER.map((kind) => (
                <li key={kind} style={{ '--kind': KIND_COLOUR[kind] } as CSSProperties}>
                  <KindIcon kind={kind} colour={KIND_COLOUR[kind]} />
                  {KIND_CARD[kind]}
                </li>
              ))}
            </ul>
            {done && (
              <div className="done" data-testid="done">
                <span className="done__stamp" aria-hidden="true">
                  <TickIcon />
                </span>
                <div>
                  <p className="done__title">{EV.say.doneTitle}</p>
                  <p className="done__found">{EV.say.doneFound}</p>
                </div>
              </div>
            )}
          </div>
          <div className="activity__bottom activity__bottom--tray">
            <div role="group" aria-label={EV.say.answersLabel} className="answers">
              {SAY_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`answer${wrongSay === id ? ' answer--wrong' : ''}`}
                  aria-pressed={state.say.answer === id}
                  disabled={done}
                  onClick={() => dispatch({ type: 'chooseSay', answer: id })}
                >
                  {state.say.answer === id && <TickIcon />}
                  <span>{SAY_LABEL[id]}</span>
                  {wrongSay === id && <span className="mark mark--wrong">{EV.say.notThis}</span>}
                </button>
              ))}
            </div>
            <div className="controls controls--check">
              {showClue && (
                <ChunkyButton onClick={() => dispatch({ type: 'clue' })}>
                  <BulbIcon />
                  {SHARED.clue}
                </ChunkyButton>
              )}
              {done ? (
                <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
                  {EV.say.backToLibrary}
                </ChunkyButton>
              ) : (
                <ChunkyButton size="big" variant="primary" disabled={state.say.answer === null} onClick={() => dispatch({ type: 'checkSay' })}>
                  {SHARED.check}
                </ChunkyButton>
              )}
            </div>
          </div>
        </>
      )}

      {notebookOpen && (
        <NotebookFrame
          activity={EV.title}
          somethingToClear={tried.length + spotted.length > 0 || completed}
          onClose={() => setNotebookOpen(false)}
          onRestart={restart}
        >
          <h3 id="evidence-found">{EV.notebook.evidence}</h3>
          <ul aria-labelledby="evidence-found" className="tries__list">
            {KIND_ORDER.map((kind) => {
              const where = tried.filter((object) => OBJECT_KIND[object] === kind).map((object) => OBJECT_LABEL[object].toLowerCase())
              return (
                <li key={kind} className={where.length > 0 ? 'tries__done' : undefined}>
                  {KIND_NAME[kind]}: {where.length > 0 ? where.join(', ') : EV.notebook.notYet}
                </li>
              )
            })}
          </ul>
          {completed && (
            <div className="dialog__section">
              <p>
                <strong>{EV.notebook.finding}</strong>
              </p>
            </div>
          )}
        </NotebookFrame>
      )}
    </div>
  )
}
