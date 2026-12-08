import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { cleanAfter, loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { AgainIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { tileInfo } from '../ui/tiles'
import { sortCues } from './sounds'
import { CARD_LABEL, CARD_SHORT, COPY, PILE_LABEL, PREDICTION, PREDICTION_ORDER, STEP_LABEL, STORED_LABEL, sortLine } from './copy'
import { CARD_ORDER, CARD_PILE, STORED_FORM, STORED_ORDER } from './model'
import type { Pile, StoredId } from './model'
import './sort.css'
import { CardPicture, ReleaseScene, STORED_BOX } from './Scenes'
import type { Box } from './Scenes'
import { caseClosed, initialSortState, sortReducer } from './state'
import type { SortAction, SortState, Step } from './state'

const STEPS: Step[] = ['release', 'sort']
const PILES: Pile[] = ['waiting', 'happening']

const over = (box: Box): CSSProperties => ({ left: box.x, top: box.y, width: box.w, height: box.h })

/** The stored energy's tile, shown above a thing once it has been let go. */
function StoredCard({ thing, caption }: { thing: StoredId; caption: boolean }) {
  const box = STORED_BOX[thing]
  const width = 232
  const left = Math.min(Math.max(box.x + box.w / 2 - width / 2, 12), 1024 - width - 12)
  return (
    <div className="scan-card stored-card" data-testid="stored-card" style={{ left, top: 16, width }}>
      <p className="stored-card__label">{COPY.release.stored}</p>
      <EnergyTile info={tileInfo(STORED_FORM[thing])} caption={caption} />
    </div>
  )
}

interface SortActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 3: let stored energy go and see what it does, then sort cards into waiting and happening now. */
export function SortActivity({ startStep, saved: savedProp, onSave = saveSaved }: SortActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(sortReducer, undefined, () => openOnStep(initialSortState(opened.sort), sortReducer, STEPS, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.sort.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const calm = opened.motion === 'calm'
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.active, state.released.length, state.card, state.sorted.length].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, sortReducer, sortCues)
  const dispatch = useCallback(
    (action: SortAction) => {
      if (isSettling()) return
      cue(action)
      rawDispatch(action)
    },
    [isSettling, cue],
  )

  const latest = useRef(opened)
  useEffect(() => {
    const before = latest.current
    const progress = {
      released: state.released,
      sorted: state.sorted,
      completed: state.completed || before.sort.completed,
      clean: cleanAfter({ cleanBefore: before.sort.clean, closedNow: state.completed, cleanNow: state.wrongChecks === 0 }),
    }
    if (JSON.stringify(progress) === JSON.stringify(before.sort)) return
    latest.current = { ...before, sort: progress }
    onSave(latest.current)
  }, [onSave, state.released, state.sorted, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'sort')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = sortLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, restarts)

  const allReleased = state.released.length === STORED_ORDER.length
  const allSorted = state.sorted.length === CARD_ORDER.length
  const doneSteps: Step[] = []
  if (allReleased) doneSteps.push('release')
  if (completed) doneSteps.push('sort')

  return (
    <div className={`activity activity--sort${calm ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'sort' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'release' ? (
        <LetItGo state={state} dispatch={dispatch} caption={caption} allReleased={allReleased} calm={calm} />
      ) : (
        <SortThem state={state} dispatch={dispatch} calm={calm} closed={allSorted && (caseClosed(state.released, state.sorted) || completedBefore)} isSettling={isSettling} />
      )}

      {notebookOpen && (
        <NotebookFrame
          activity={COPY.title}
          somethingToClear={state.released.length + state.sorted.length > 0 || completed}
          onClose={() => setNotebookOpen(false)}
          onRestart={restart}
        >
          {PILES.map((pile) => {
            const cards = state.sorted.filter((c) => CARD_PILE[c] === pile).map((c) => CARD_SHORT[c].toLowerCase())
            return (
              <p key={pile} className={cards.length ? 'tries__done' : undefined}>
                <strong>{pile === 'waiting' ? COPY.notebook.stored : COPY.notebook.happening}:</strong>{' '}
                {cards.length ? cards.join(', ') : COPY.notebook.notYet}
              </p>
            )
          })}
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

interface StepProps {
  state: SortState
  dispatch: (action: SortAction) => void
}

/** Step 1: predict what each still thing could do, then let it go. */
function LetItGo({ state, dispatch, caption, allReleased, calm }: StepProps & { caption: boolean; allReleased: boolean; calm: boolean }) {
  const { active } = state
  const done = active !== null && state.released.includes(active)
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${active}|${state.guess}|${state.released.length}`)
  return (
    <>
      <div className="activity__scene">
        <ReleaseScene released={state.released} plays={state.plays} label={COPY.release.sceneLabel} calm={calm} />
        <div role="group" aria-label={COPY.release.thingsLabel}>
          {STORED_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={`thing${state.released.includes(id) ? ' thing--found' : ''}`}
              style={over(STORED_BOX[id])}
              aria-pressed={active === id}
              onClick={() => dispatch({ type: 'choose', thing: id })}
            >
              <span className="thing__label">
                {state.released.includes(id) && <TickIcon />}
                {STORED_LABEL[id]}
              </span>
            </button>
          ))}
        </div>
        {done && <StoredCard thing={active} caption={caption} />}
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          {active !== null && !done ? (
            <div role="group" aria-label={COPY.release.predictLabel} className="predictions">
              {PREDICTION_ORDER[active].map((guess) => (
                <ChunkyButton key={guess} selected={state.guess === guess} aria-pressed={state.guess === guess} onClick={() => dispatch({ type: 'predict', guess })}>
                  {state.guess === guess && <TickIcon />}
                  {PREDICTION[active][guess]}
                </ChunkyButton>
              ))}
            </div>
          ) : (
            <span />
          )}
          <div className="controls">
            {/* "Let it go" stays in one place; once a thing has gone, the same button plays it again. */}
            {done ? (
              <ChunkyButton size="big" className="release-go" onClick={() => dispatch({ type: 'letGo' })}>
                <AgainIcon />
                {COPY.release.again}
              </ChunkyButton>
            ) : (
              <ChunkyButton size="big" className="release-go" variant={allReleased ? 'secondary' : 'primary'} disabled={active === null || state.guess === null} onClick={() => dispatch({ type: 'letGo' })}>
                <PlayIcon />
                {COPY.release.go(active)}
              </ChunkyButton>
            )}
            {/* On screen from the start, so nothing moves when the last thing is let go. */}
            <ChunkyButton size="big" variant="primary" disabled={!allReleased} onClick={() => dispatch({ type: 'goStep', step: 'sort' })}>
              {COPY.release.next}
              <NextIcon />
            </ChunkyButton>
          </div>
        </div>
      </div>
    </>
  )
}

/** Step 2: one card at a time, into Waiting or Happening now. */
function SortThem({
  state,
  dispatch,
  calm,
  closed,
  isSettling,
}: StepProps & { calm: boolean; closed: boolean; isSettling: () => boolean }) {
  const card = CARD_ORDER[state.card]
  const sorted = state.sorted.includes(card)
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.card}|${sorted}`)
  return (
    <>
      <div className="explain sort">
        {PILES.map((pile) => (
          <section key={pile} className={`pile pile--${pile}`} style={{ order: pile === 'waiting' ? 0 : 2 }}>
            <p className="pile__count">{COPY.sort.pileCount(pile, state.sorted.filter((c) => CARD_PILE[c] === pile).length)}</p>
            <ul className="pile__list">
              {state.sorted
                .filter((c) => CARD_PILE[c] === pile)
                .map((c) => (
                  <li key={c}>{CARD_SHORT[c]}</li>
                ))}
            </ul>
          </section>
        ))}
        <div className="sort__card" style={{ order: 1 }}>
          {closed ? (
            <div className="done" data-testid="done">
              <span className="done__stamp" aria-hidden="true">
                <TickIcon />
              </span>
              <div>
                <p className="done__title">{COPY.sort.doneTitle}</p>
                <p className="done__found">{COPY.sort.doneFound}</p>
              </div>
            </div>
          ) : (
            <>
              <p className="name__count">{COPY.sort.card(state.card + 1)}</p>
              <div className="name__frame">
                <CardPicture key={card} card={card} sorted={sorted} label={CARD_LABEL[card]} calm={calm} />
                {/* What the card shows, in words: whether a thing is up high or rolling is the whole question. */}
                <p className="card-caption" aria-hidden="true">
                  {CARD_SHORT[card]}
                </p>
                {/* The energy to sort, so the question is the same for every child. */}
                <p className="card-focus">{COPY.sort.focus(card)}</p>
                {sorted && (
                  <span className="mark mark--right name__tick">
                    <TickIcon />
                  </span>
                )}
              </div>
              {state.sorted.length === CARD_ORDER.length && <NearlyNote text={COPY.sort.letGoFirst} />}
            </>
          )}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.sort.answersLabel} className="piles-answers">
            {PILES.map((pile) => (
              <button
                key={pile}
                type="button"
                className={`chunky chunky--secondary chunky--big pile-answer pile-answer--${pile}`}
                disabled={sorted || closed}
                onClick={() => dispatch({ type: 'place', pile })}
              >
                {PILE_LABEL[pile]}
                {state.wrongPile === pile && <span className="mark mark--wrong">{COPY.sort.notThis}</span>}
              </button>
            ))}
          </div>
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.sort.backToLibrary}
            </ChunkyButton>
          ) : state.sorted.length === CARD_ORDER.length ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'release' })}>
              {COPY.sort.goRelease}
              <NextIcon />
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" disabled={!sorted || state.sorted.length === CARD_ORDER.length} onClick={() => dispatch({ type: 'nextCard' })}>
              {COPY.sort.nextCard}
              <NextIcon />
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}
