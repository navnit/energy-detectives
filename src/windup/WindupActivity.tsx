import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { AgainIcon, LensIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { SHARED } from '../ui/shared-copy'
import { tileInfo } from '../ui/tiles'
import { windupCues } from './sounds'
import { COPY, GUESS_LABEL, MOMENT_LABEL, SOURCE_LABEL, STEP_LABEL, TURNS_LABEL, lensTurns, windupLine } from './copy'
import { QUESTION_ORDER, SOURCE_ORDER, START_X, STORE_TILES, TURN_OPTIONS, WALKING_TILES } from './model'
import type { Guess, Turns } from './model'
import { LensBlocks, WindupScene, lensX } from './Scene'
import { MOMENT_ORDER, initialWindupState, windupReducer } from './state'
import type { Step, WindupAction, WindupState } from './state'
import { useWalk } from './useWalk'
import './windup.css'

const STEPS: Step[] = ['wind', 'lens', 'explain']
const GUESSES: Guess[] = ['walk', 'still']

interface WindupActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 3, Experiment C: wind a robot, let it go, and explain what it stored, what it did and where the winding came from. */
export function WindupActivity({ startStep, saved: savedProp, onSave = saveSaved }: WindupActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(windupReducer, undefined, () => openOnStep(initialWindupState(opened.windup), windupReducer, STEPS, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.windup.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.running, state.moment, state.question, state.answered.length].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, windupReducer, windupCues)
  const dispatch = useCallback(
    (action: WindupAction) => {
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
      tried: state.tried,
      completed: state.completed || before.windup.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.windup.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.windup)) return
    latest.current = { ...before, windup: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.tried, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'windup')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const onEnd = useCallback(() => rawDispatch({ type: 'walkEnded' }), [])
  const robotX = useWalk(state.lastRun, state.running, onEnd)

  const line = windupLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(`${state.step}|${state.question}`, screenKey, restarts)

  const doneSteps: Step[] = []
  if (state.tried.length > 0) doneSteps.push('wind')
  if (completed) doneSteps.push('lens', 'explain')

  return (
    <div className={`activity activity--windup${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id], icon: id === 'lens' ? <LensIcon /> : undefined }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'explain' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'wind' && <Wind state={state} dispatch={dispatch} robotX={robotX} />}
      {state.step === 'lens' && <Lens state={state} dispatch={dispatch} />}
      {state.step === 'explain' && (
        <Explain state={state} dispatch={dispatch} caption={caption} closed={completed && state.answered.length === QUESTION_ORDER.length} nearly={!completed && state.answered.length === QUESTION_ORDER.length} isSettling={isSettling} />
      )}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.tried.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="goes">{COPY.notebook.tries}</h3>
          <ul aria-labelledby="goes" className="tries__list">
            {TURN_OPTIONS.map((n) => (
              <li key={n} className={state.tried.includes(n) ? 'tries__done' : undefined}>
                {TURNS_LABEL[n]}: {state.tried.includes(n) ? COPY.wind.reached(n) : COPY.wind.notYet}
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

interface StepProps {
  state: WindupState
  dispatch: (action: WindupAction) => void
}

function Wind({ state, dispatch, robotX }: StepProps & { robotX: number | null }) {
  const resting = !state.running && state.turns === 0 && state.lastRun !== null
  const x = robotX ?? (resting ? lensX(state.lastRun!, 'stopped') : START_X)
  const asking = state.turns > 0 && state.tried.length === 0 && !state.running
  const allTried = state.tried.length === TURN_OPTIONS.length
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.turns}`)
  return (
    <>
      <div className="activity__scene">
        <WindupScene robotX={x} keyTurns={state.running && robotX !== null && state.lastRun ? state.lastRun * Math.max(0, 1 - (robotX - START_X) / Math.max(1, lensX(state.lastRun, 'stopped') - START_X)) : state.turns} walking={state.running} label={state.running ? COPY.wind.walking : COPY.wind.sceneLabel(state.turns)} keyLabel={COPY.wind.key} />
        {asking && (
          <div className="guess-card" role="group" aria-label={COPY.wind.guessLabel}>
            <p className="guess-card__title">{COPY.wind.guessLabel}</p>
            <div className="guess-card__answers">
              {GUESSES.map((g) => (
                <ChunkyButton key={g} selected={state.guess === g} aria-pressed={state.guess === g} onClick={() => dispatch({ type: 'predict', guess: g })}>
                  {state.guess === g && <TickIcon />}
                  {GUESS_LABEL[g]}
                </ChunkyButton>
              ))}
            </div>
          </div>
        )}
        <div className="tries-card">
          <p className="tries-card__title">{COPY.wind.tries}</p>
          <ul>
            {TURN_OPTIONS.map((n) => (
              <li key={n} className={state.tried.includes(n) ? 'tries__done' : undefined}>
                {TURNS_LABEL[n]}: {state.tried.includes(n) ? COPY.wind.reached(n) : COPY.wind.notYet}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <div className="wind-key">
            <ChunkyButton size="big" disabled={state.running} onClick={() => dispatch({ type: 'turnKey' })}>
              <AgainIcon />
              {COPY.wind.turnKey}
            </ChunkyButton>
            <p className="wind-key__count" aria-live="polite">
              {COPY.wind.turnsNow(state.turns)}
            </p>
          </div>
          <div className="controls">
            <ChunkyButton
              size="big"
              className="let-go"
              variant={allTried ? 'secondary' : 'primary'}
              disabled={state.running || state.turns === 0 || (state.tried.length === 0 && state.guess === null)}
              onClick={() => dispatch({ type: 'letGo' })}
            >
              <PlayIcon />
              {COPY.wind.letGo}
            </ChunkyButton>
            <ChunkyButton size="big" className="look-closer" variant={allTried ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'lens' })}>
              <LensIcon />
              {COPY.wind.lookCloser}
            </ChunkyButton>
          </div>
        </div>
      </div>
    </>
  )
}

function Lens({ state, dispatch }: StepProps) {
  const turns: Turns | null = lensTurns(state)
  return (
    <>
      <div className="activity__scene">
        <WindupScene
          robotX={turns ? lensX(turns, state.moment) : START_X}
          keyTurns={turns && state.moment === 'wound' ? turns : 0}
          walking={false}
          label={turns ? COPY.lens.sceneLabel(state.moment, turns) : COPY.lens.noGo}
          keyLabel={COPY.wind.key}
          dimmed
        >
          {turns && <LensBlocks turns={turns} moment={state.moment} words={COPY.lens} />}
        </WindupScene>
      </div>
      <div className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.lens.stopsLabel} className="choices">
            {MOMENT_ORDER.map((m) => (
              <ChunkyButton key={m} selected={state.moment === m} aria-pressed={state.moment === m} disabled={turns === null} onClick={() => dispatch({ type: 'goMoment', moment: m })}>
                {MOMENT_LABEL[m]}
              </ChunkyButton>
            ))}
          </div>
          <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: turns ? 'explain' : 'wind' })}>
            {turns ? COPY.lens.explain : COPY.lens.goWind}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Explain({ state, dispatch, caption, closed, nearly, isSettling }: StepProps & { caption: boolean; closed: boolean; nearly: boolean; isSettling: () => boolean }) {
  const q = QUESTION_ORDER[state.question]
  const answered = state.answered.includes(q)
  const last = state.question === QUESTION_ORDER.length - 1
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.question}|${answered}`)
  const mark = (id: string) => state.wrong === id && <span className="mark mark--wrong">{COPY.explain.notThis}</span>
  const rightMark = (
    <span className="mark mark--right" data-testid="right-mark">
      <TickIcon />
      <span className="visually-hidden">Right</span>
    </span>
  )
  return (
    <>
      <div className="explain explain--windup">
        {closed ? (
          <div className="done" data-testid="done">
            <span className="done__stamp" aria-hidden="true">
              <TickIcon />
            </span>
            <div>
              <p className="done__title">{COPY.explain.doneTitle}</p>
              <p className="done__found">{COPY.explain.doneFound}</p>
            </div>
          </div>
        ) : (
          <>
            <p className="name__count">{COPY.explain.count(state.question + 1)}</p>
            {/* The question stays on screen while the guide's line changes to feedback. */}
            <p className="name__question">{COPY.explain.question(q)}</p>
            <div role="group" aria-label={COPY.explain.answersLabel} className={q === 'source' ? 'windup-answers' : 'windup-tiles'} data-many={q === 'walking'}>
              {q === 'store' &&
                STORE_TILES.map((t) => (
                  <div key={t} className="tray__slot">
                    <EnergyTile info={tileInfo(t)} caption={caption} selected={answered && t === 'elastic'} disabled={answered} onClick={() => dispatch({ type: 'answer', answer: t })} />
                    {mark(t)}
                    {answered && t === 'elastic' && rightMark}
                  </div>
                ))}
              {q === 'walking' &&
                WALKING_TILES.map((t) => (
                  <div key={t} className="tray__slot">
                    <EnergyTile info={tileInfo(t)} caption={caption} selected={state.picked.includes(t)} disabled={answered} onClick={() => dispatch({ type: 'toggle', tile: t })} />
                    {mark(t)}
                    {answered && state.picked.includes(t) && rightMark}
                  </div>
                ))}
              {q === 'source' &&
                SOURCE_ORDER.map((a) => (
                  <div key={a} className="tray__slot">
                    <button type="button" className="answer" aria-pressed={answered && a === 'you'} disabled={answered} onClick={() => dispatch({ type: 'answer', answer: a })}>
                      <span>{SOURCE_LABEL[a]}</span>
                    </button>
                    {mark(a)}
                    {answered && a === 'you' && rightMark}
                  </div>
                ))}
            </div>
            {q === 'walking' && state.wrong === 'missing' && <p className="windup-missing">{COPY.explain.missingMark}</p>}
            {nearly && <NearlyNote text={COPY.explain.nearly} />}
          </>
        )}
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end">
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.explain.backToLibrary}
            </ChunkyButton>
          ) : nearly ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'wind' })}>
              {COPY.explain.goTry}
              <NextIcon />
            </ChunkyButton>
          ) : q === 'walking' && !answered ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'check' })}>
              {SHARED.check}
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" disabled={!answered || last} onClick={() => dispatch({ type: 'nextQuestion' })}>
              {COPY.explain.next}
              <NextIcon />
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}
