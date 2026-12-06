import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { LensIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { tileInfo } from '../ui/tiles'
import { launcherCues } from './sounds'
import { ANSWERS, ANSWER_LABEL, COPY, MOMENT_LABEL, RESULT_LABEL, SQUASH_LABEL, STEP_LABEL, launcherLine } from './copy'
import './launcher.css'
import { QUESTION_ORDER, RIGHT_ANSWER, SQUASH_ORDER, SPRING_LENGTH, SPRING_REST, WALL_X, resultOf, stopX } from './model'
import type { AnswerId, Squash } from './model'
import { LauncherScene, LensBlocks, lensPose } from './Scene'
import { MOMENT_ORDER, initialLauncherState, launcherReducer, lensSquash } from './state'
import type { LauncherAction, LauncherState, Step } from './state'
import { useLaunch } from './useLaunch'

const STEPS: Step[] = ['launch', 'lens', 'explain']
const STORED_TILES = new Set<AnswerId>(['gravitational', 'elastic', 'chemical'])

interface LauncherActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 3, Experiment B: squash a spring, launch a toy car, and explain where its energy came from and went. */
export function LauncherActivity({ startStep, saved: savedProp, onSave = saveSaved }: LauncherActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(launcherReducer, undefined, () => openOnStep(initialLauncherState(opened.launcher), launcherReducer, STEPS, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.launcher.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.running, state.moment, state.question, state.answered.length].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, launcherReducer, launcherCues)
  const dispatch = useCallback(
    (action: LauncherAction) => {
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
      completed: state.completed || before.launcher.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.launcher.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.launcher)) return
    latest.current = { ...before, launcher: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.tried, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'launcher')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  // The end of a launch is not a tap, so it is never held back.
  const onEnd = useCallback(() => rawDispatch({ type: 'launchEnded' }), [])
  const frame = useLaunch(state.lastRun, state.running, onEnd)

  const line = launcherLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(`${state.step}|${state.question}`, screenKey, restarts)

  const doneSteps: Step[] = []
  if (state.tried.length > 0) doneSteps.push('launch')
  if (completed) doneSteps.push('lens', 'explain')

  return (
    <div className={`activity activity--launcher${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id], icon: id === 'lens' ? <LensIcon /> : undefined }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'explain' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'launch' && <Launch state={state} dispatch={dispatch} frame={frame} />}
      {state.step === 'lens' && <Lens state={state} dispatch={dispatch} />}
      {state.step === 'explain' && <Explain state={state} dispatch={dispatch} caption={caption} closed={completed && state.answered.length === QUESTION_ORDER.length} nearly={!completed && state.answered.length === QUESTION_ORDER.length} completedBefore={completedBefore} isSettling={isSettling} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.tried.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="launches">{COPY.notebook.tries}</h3>
          <ul aria-labelledby="launches" className="tries__list">
            {SQUASH_ORDER.map((s) => (
              <li key={s} className={state.tried.includes(s) ? 'tries__done' : undefined}>
                {SQUASH_LABEL[s]}: {state.tried.includes(s) ? RESULT_LABEL[resultOf(s)] : COPY.launch.notYet}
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
  state: LauncherState
  dispatch: (action: LauncherAction) => void
}

function Launch({ state, dispatch, frame }: StepProps & { frame: ReturnType<typeof useLaunch> }) {
  const shown = state.running ? state.lastRun : state.chosen
  const spring = frame.carX !== null ? frame.spring : shown ? SPRING_LENGTH[shown] : SPRING_REST
  // At rest, the car waits against the spring; after a launch it waits where the last one stopped until a new squash is picked.
  const resting = !state.running && state.chosen === state.lastRun && state.lastRun !== null
  const carX = frame.carX ?? (resting ? stopX(state.lastRun!) : WALL_X + spring)
  const allTried = state.tried.length === SQUASH_ORDER.length
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.chosen}`)
  const markers = state.tried.filter((s) => !(resting && s === state.lastRun))
  return (
    <>
      <div className="activity__scene">
        <LauncherScene
          spring={resting ? SPRING_REST : spring}
          carX={carX}
          markers={markers}
          markerLabels={SQUASH_LABEL}
          label={state.running ? COPY.launch.rolling : COPY.launch.sceneLabel(shown)}
          boxLabel={COPY.launch.box}
          floorLabel={COPY.launch.roughFloor}
          springLabel={COPY.launch.spring}
        />
        <div className="tries-card">
          <p className="tries-card__title">{COPY.launch.tries}</p>
          <ul>
            {SQUASH_ORDER.map((s) => (
              <li key={s} className={state.tried.includes(s) ? 'tries__done' : undefined}>
                {SQUASH_LABEL[s]}: {state.tried.includes(s) ? RESULT_LABEL[resultOf(s)] : COPY.launch.notYet}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.launch.chooseLabel} className="choices">
            {SQUASH_ORDER.map((s) => (
              <ChunkyButton key={s} selected={state.chosen === s} aria-pressed={state.chosen === s} disabled={state.running} onClick={() => dispatch({ type: 'choose', squash: s })}>
                {state.chosen === s && <TickIcon />}
                {SQUASH_LABEL[s]}
              </ChunkyButton>
            ))}
          </div>
          {/* Both stay in place; only which one is highlighted changes. */}
          <div className="controls">
            <ChunkyButton size="big" className="let-go" variant={allTried ? 'secondary' : 'primary'} disabled={state.chosen === null || state.running} onClick={() => dispatch({ type: 'launch' })}>
              <PlayIcon />
              {COPY.launch.letGo}
            </ChunkyButton>
            <ChunkyButton size="big" className="look-closer" variant={allTried ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'lens' })}>
              <LensIcon />
              {COPY.launch.lookCloser}
            </ChunkyButton>
          </div>
        </div>
      </div>
    </>
  )
}

function Lens({ state, dispatch }: StepProps) {
  const defaultSquash = lensSquash(state)
  const [picked, setPicked] = useState<Squash | null>(null)
  const squash = picked && state.tried.includes(picked) ? picked : defaultSquash
  const pose = squash ? lensPose(squash, state.moment) : { spring: SPRING_REST, carX: WALL_X + SPRING_REST }
  return (
    <>
      <div className="activity__scene">
        <LauncherScene
          spring={pose.spring}
          carX={pose.carX}
          label={squash ? COPY.lens.sceneLabel(state.moment, { little: 1, more: 2, lot: 3 }[squash]) : COPY.lens.noLaunch}
          boxLabel={COPY.launch.box}
          floorLabel={COPY.launch.roughFloor}
          springLabel={COPY.launch.spring}
          dimmed
        >
          {squash && <LensBlocks squash={squash} moment={state.moment} words={COPY.lens} />}
        </LauncherScene>
        {state.tried.length > 0 && (
          <div role="group" aria-label={COPY.launch.chooseLabel} className="launcher-lens-squashes">
            {SQUASH_ORDER.map((s) => (
              <ChunkyButton key={s} selected={squash === s} aria-pressed={squash === s} disabled={!state.tried.includes(s)} onClick={() => setPicked(s)}>
                {SQUASH_LABEL[s]}
              </ChunkyButton>
            ))}
          </div>
        )}
      </div>
      <div className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.lens.stopsLabel} className="choices">
            {MOMENT_ORDER.map((m) => (
              <ChunkyButton key={m} selected={state.moment === m} aria-pressed={state.moment === m} disabled={squash === null} onClick={() => dispatch({ type: 'goMoment', moment: m })}>
                {MOMENT_LABEL[m]}
              </ChunkyButton>
            ))}
          </div>
          <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: squash ? 'explain' : 'launch' })}>
            {squash ? COPY.lens.explain : COPY.lens.goLaunch}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Explain({
  state,
  dispatch,
  caption,
  closed,
  nearly,
  isSettling,
}: StepProps & { caption: boolean; closed: boolean; nearly: boolean; completedBefore: boolean; isSettling: () => boolean }) {
  const q = QUESTION_ORDER[state.question]
  const answered = state.answered.includes(q)
  const last = state.question === QUESTION_ORDER.length - 1
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.question}|${answered}`)
  return (
    <>
      <div className="explain explain--launcher">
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
            <div role="group" aria-label={COPY.explain.answersLabel} className={q === 'store' ? 'launcher-tiles' : 'launcher-answers'}>
              {ANSWERS[q].map((a) => (
                <div key={a} className="tray__slot">
                  {STORED_TILES.has(a) ? (
                    <EnergyTile info={tileInfo(a as 'gravitational' | 'elastic' | 'chemical')} caption={caption} disabled={answered} onClick={() => dispatch({ type: 'answer', answer: a })} />
                  ) : (
                    <button type="button" className="answer" aria-pressed={answered && a === RIGHT_ANSWER[q]} disabled={answered} onClick={() => dispatch({ type: 'answer', answer: a })}>
                      <span>{ANSWER_LABEL[a as keyof typeof ANSWER_LABEL]}</span>
                    </button>
                  )}
                  {state.wrong === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
                  {answered && a === RIGHT_ANSWER[q] && (
                    <span className="mark mark--right" data-testid="right-mark">
                      <TickIcon />
                      <span className="visually-hidden">Right</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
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
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'launch' })}>
              {COPY.explain.goTry}
              <NextIcon />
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
