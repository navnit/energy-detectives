import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { cleanAfter, loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { BulbIcon, NextIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { SHARED } from '../ui/shared-copy'
import { evidenceCues } from './sounds'
import { HUNT, KIND_CARD, KIND_NAME, STEP_LABEL, evidenceLine } from './copy'
import './evidence.css'
import { KIND_ORDER, kindsFound, nextToSpot } from './model'
import type { Kind } from './model'
import { PLAYGROUND_PACK } from './packs'
import type { HuntPack } from './packs'
import { KIND_COLOUR, KindIcon } from './Scenes'
import type { Box } from './Scenes'
import { initialEvidenceState } from './state'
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
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  /** Which hunt this is: its things, wording, rules and pictures. The playground unless told otherwise. */
  pack?: HuntPack
  /** Progress so far. Left out, it is read from the browser's storage. */
  saved?: Saved
  /** Called with new progress as evidence is found and when the hunt is completed. */
  onSave?: (saved: Saved) => void
}

/** A Level 1 hunt: tap things to see what energy can do, find the same evidence elsewhere, then answer one question. */
export function EvidenceActivity({ startStep, pack = PLAYGROUND_PACK, saved: savedProp, onSave = saveSaved }: EvidenceActivityProps) {
  const { key, setting, copy } = pack
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(pack.reducer, undefined, () =>
    openOnStep(initialEvidenceState({ tried: opened[key].tried, spotted: opened[key].spotted }), pack.reducer, STEPS, startStep),
  )
  const [completedBefore, setCompletedBefore] = useState(opened[key].completed)
  const [restarts, setRestarts] = useState(0)
  const [actCount, setActCount] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore

  // When what is on screen changes, taps are ignored for a moment, so a double tap
  // cannot press something that has only just appeared.
  const screenKey = [state.step, state.active, state.tried.length, state.spotted.length, state.say.checked === 'right'].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, pack.reducer, evidenceCues)
  const dispatch = useCallback(
    (action: EvidenceAction) => {
      if (isSettling()) return
      cue(action)
      rawDispatch(action)
    },
    [isSettling, cue],
  )

  // Keep progress up to date: what has been found, and whether the last
  // completion was done with no clue and no wrong answer.
  const latest = useRef(opened)
  useEffect(() => {
    const before = latest.current
    const progress = {
      tried: state.tried,
      spotted: state.spotted,
      completed: state.completed || before[key].completed,
      clean: cleanAfter({ cleanBefore: before[key].clean, closedNow: state.completed, cleanNow: !state.usedClue && state.wrongChecks === 0 }),
    }
    if (JSON.stringify(progress) === JSON.stringify(before[key])) return
    latest.current = { ...before, [key]: progress }
    onSave(latest.current)
  }, [key, onSave, state.tried, state.spotted, state.completed, state.usedClue, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, key)
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = evidenceLine(state, copy, setting)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, restarts)

  const { step, active, tried, spotted } = state
  const found = kindsFound(tried, setting)
  const asking = active !== null && !tried.includes(active)
  // Two things can show the same clue, so the step is done once every kind is found.
  const allTried = found.length === KIND_ORDER.length
  const target = nextToSpot(spotted)
  const right = state.say.checked === 'right'
  // Answering is not enough: the case closes once every kind of clue has been found too.
  const done = right && completed
  const nearly = right && !completed
  const wrongSay = state.say.checked === 'wrong' ? state.say.answer : null
  const showClue = !right && (opened.support === 'full' || state.wrongChecks > 0)

  const doneSteps: Step[] = []
  if (allTried) doneSteps.push('try')
  if (target === null) doneSteps.push('find')
  if (completed) doneSteps.push('say')

  return (
    <div className={`activity${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={copy.title}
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
            <pack.TryScene key={actCount} active={active} tried={tried} label={copy.scene.tryIt} />
            <div role="group" aria-label={HUNT.try.thingsLabel}>
              {pack.objectAcross.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`thing${tried.includes(id) ? ' thing--found' : ''}`}
                  style={over(pack.objectBox[id])}
                  aria-pressed={active === id}
                  onClick={() => {
                    setActCount((n) => n + 1)
                    dispatch({ type: 'act', object: id })
                  }}
                >
                  <span className="thing__label">
                    {tried.includes(id) && <TickIcon />}
                    {copy.objectLabel[id]}
                    {tried.includes(id) && <span className="visually-hidden">{HUNT.find.foundMark}</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="activity__bottom">
            <div className="controls controls--spread">
              {asking ? (
                <div role="group" aria-label={HUNT.try.cardsLabel} className="cards5">
                  {KIND_ORDER.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      className={`evidence-card${state.wrongCard === kind ? ' evidence-card--wrong' : ''}`}
                      onClick={() => dispatch({ type: 'pickCard', kind })}
                    >
                      <KindIcon kind={kind} />
                      <span>{KIND_CARD[kind]}</span>
                      {state.wrongCard === kind && <span className="mark mark--wrong">{HUNT.try.notThis}</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <Collection found={found} label={HUNT.try.found(found.length)} />
              )}
              {allTried && !asking && (
                <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'find' })}>
                  {HUNT.try.next}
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
            <pack.FindScene spotted={spotted} label={copy.scene.findIt} />
            <div role="group" aria-label={copy.findThingsLabel}>
              {pack.spotAcross.map((id) => {
                const kind = setting.spotKind[id]
                const isFound = kind !== null && spotted.includes(kind)
                const missed = state.lastSpot === id && state.spotResult !== 'right'
                return (
                  <button
                    key={id}
                    type="button"
                    className={`thing${isFound ? ' thing--found' : ''}`}
                    style={over(pack.spotBox[id])}
                    data-spot={id}
                    data-state={isFound ? 'found' : 'waiting'}
                    onClick={() => dispatch({ type: 'tapSpot', spot: id })}
                  >
                    <span className="thing__label">
                      {isFound && <TickIcon />}
                      {copy.spotLabel[id]}
                      {isFound && <span className="visually-hidden">{HUNT.find.foundMark}</span>}
                    </span>
                    {missed && <span className="mark mark--wrong thing__miss">{HUNT.try.notThis}</span>}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="activity__bottom">
            <div className="controls controls--spread">
              <Collection found={spotted} label={HUNT.find.found(spotted.length)} />
              {/* The goal stays put while the guide's line changes to feedback. */}
              {target !== null && <p className="looking-for">{HUNT.find.lookingFor(target)}</p>}
              {target === null && (
                <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'say' })}>
                  {HUNT.find.next}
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
            {/* What was found, as a flat strip to refer to: it is not something to tap. */}
            <p className="recap__title" id="recap-title">
              {HUNT.say.recapTitle}
            </p>
            <ul className="recap" aria-labelledby="recap-title">
              {KIND_ORDER.map((kind) => (
                <li key={kind} style={{ '--kind': KIND_COLOUR[kind] } as CSSProperties}>
                  <KindIcon kind={kind} colour={KIND_COLOUR[kind]} />
                  {KIND_CARD[kind]}
                </li>
              ))}
            </ul>
            {/* The question and its answers together, so the eye does not cross the screen between them. */}
            <p className="name__question say__question">{copy.say.question}</p>
            <div role="group" aria-label={HUNT.say.answersLabel} className="answers say__answers">
              {copy.say.order.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`answer${wrongSay === id ? ' answer--wrong' : ''}`}
                  aria-pressed={state.say.answer === id}
                  disabled={right}
                  onClick={() => dispatch({ type: 'chooseSay', answer: id })}
                >
                  {state.say.answer === id && <TickIcon />}
                  <span>{copy.say.answers[id]}</span>
                  {wrongSay === id && <span className="mark mark--wrong">{HUNT.say.notThis}</span>}
                </button>
              ))}
            </div>
            {nearly && <NearlyNote text={HUNT.say.nearly} />}
            {done && (
              <div className="done" data-testid="done">
                <span className="done__stamp" aria-hidden="true">
                  <TickIcon />
                </span>
                <div>
                  <p className="done__title">{HUNT.say.doneTitle}</p>
                  <p className="done__found">{copy.say.doneFound}</p>
                </div>
              </div>
            )}
          </div>
          <div className="activity__bottom">
            <div className="controls controls--end say__controls">
              {showClue && (
                <ChunkyButton onClick={() => dispatch({ type: 'clue' })}>
                  <BulbIcon />
                  {SHARED.clue}
                </ChunkyButton>
              )}
              {done ? (
                <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
                  {HUNT.say.backToLibrary}
                </ChunkyButton>
              ) : nearly ? (
                <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'find' })}>
                  {HUNT.say.goTry}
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
          activity={copy.title}
          somethingToClear={tried.length + spotted.length > 0 || completed}
          onClose={() => setNotebookOpen(false)}
          onRestart={restart}
        >
          <h3 id="evidence-found">{HUNT.notebook.evidence}</h3>
          <ul aria-labelledby="evidence-found" className="tries__list">
            {KIND_ORDER.map((kind) => {
              const where = tried.filter((object) => setting.objectKind[object] === kind).map((object) => copy.objectLabel[object].toLowerCase())
              return (
                <li key={kind} className={where.length > 0 ? 'tries__done' : undefined}>
                  {KIND_NAME[kind]}: {where.length > 0 ? where.join(', ') : HUNT.notebook.notYet}
                </li>
              )
            })}
          </ul>
          {completed && (
            <div className="dialog__section">
              <p>
                <strong>{copy.finding}</strong>
              </p>
            </div>
          )}
        </NotebookFrame>
      )}
    </div>
  )
}
