import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { cleanAfter, DEFAULT_SAVED, loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved, Support } from '../lib/storage'
import { ActivityHeader, GuideRow, useFocusOnGuide, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { AgainIcon, LensIcon } from '../ui/icons'
import { rampCues } from './sounds'
import { COPY, SCENE_LABEL, STEP_LABEL, lensSceneLabel } from './copy'
import { guideLine } from './dialogue'
import { ExplainStory } from './ExplainStory'
import { ExplainWhy } from './ExplainWhy'
import { LabScene } from './LabScene'
import { LensOverlay } from './LensOverlay'
import { LensPanel } from './LensPanel'
import { START_ORDER, STARTS, stopCentre } from './model'
import { Notebook } from './Notebook'
import { PredictPanel } from './PredictPanel'
import { initialRampState, rampReducer } from './state'
import type { RampAction, Step } from './state'
import { TeacherBar } from './TeacherBar'
import { TestOverlay, TestPanel, TriesPanel } from './TestPanel'
import { useRun } from './useRun'

const STEPS: Step[] = ['predict', 'test', 'lens', 'explain']

function doneSteps(tested: boolean, completed: boolean): Step[] {
  const done: Step[] = []
  if (tested) done.push('predict', 'test')
  if (completed) done.push('lens', 'explain')
  return done
}

interface RampActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  /** Teacher demo: starts on hold, starts empty, and saves nothing. */
  demo?: boolean
  /** Progress so far. Left out, it is read from the browser's storage. */
  saved?: Saved
  /** Called with new progress when a roll finishes or the activity is completed. */
  onSave?: (saved: Saved) => void
}

export function RampActivity({ startStep, demo = false, saved: savedProp, onSave = saveSaved }: RampActivityProps) {
  const [opened] = useState(() => {
    const saved = savedProp ?? loadSaved()
    // A demo starts with no tries and saves nothing, but keeps how this device likes to read and move.
    return demo ? { ...DEFAULT_SAVED, readAloud: saved.readAloud, motion: saved.motion } : saved
  })
  const [state, rawDispatch] = useReducer(rampReducer, undefined, () =>
    openOnStep(initialRampState({ tested: opened.ramp.tested, hold: demo }), rampReducer, STEPS, startStep),
  )
  // Completed now, or on an earlier visit: the notebook and the step pills remember both.
  const [completedBefore, setCompletedBefore] = useState(opened.ramp.completed)
  const [restarts, setRestarts] = useState(0)
  const completed = state.completed || completedBefore

  // What is on screen. When it changes, the controls change with it, so taps are
  // ignored for a moment: a double tap must not press the button that just appeared.
  const screenKey = [
    state.step,
    state.explainPart,
    state.moment,
    state.running,
    state.story.checked === 'right',
    state.why.checked === 'right',
  ].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, rampReducer, rampCues)
  const dispatch = useCallback(
    (action: RampAction) => {
      if (isSettling()) return
      cue(action)
      rawDispatch(action)
    },
    [isSettling, cue],
  )
  const [support, setSupport] = useState<Support>(opened.support)

  // Keep progress up to date: the starts tried so far, and whether the last
  // completion was done with no clue and no wrong Check.
  const latest = useRef(opened)
  useEffect(() => {
    if (demo) return
    const before = latest.current
    const ramp = {
      tested: state.tested,
      completed: state.completed || before.ramp.completed,
      clean: cleanAfter({ cleanBefore: before.ramp.clean, closedNow: state.completed, cleanNow: !state.usedClue && state.wrongChecks === 0 }),
    }
    if (JSON.stringify(ramp) === JSON.stringify(before.ramp)) return
    latest.current = { ...before, ramp }
    onSave(latest.current)
  }, [demo, onSave, state.tested, state.completed, state.usedClue, state.wrongChecks])

  // Start this activity again: clear what was saved for it, forget this visit, go back to Predict.
  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'ramp')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }
  const [notebookOpen, setNotebookOpen] = useState(false)

  // The end of a roll is not a tap, so it is never held back.
  const onRunEnd = useCallback(() => rawDispatch({ type: 'runEnded' }), [])
  const frame = useRun(state.lastRun, state.running, onRunEnd)

  const { step, lastRun, tested } = state
  const others = tested.filter((s) => s !== lastRun)

  // On hold in front of a class, the question is put to the room in big type.
  const askingClass = demo && state.hold && step === 'predict' && state.message === null
  const line = askingClass ? COPY.predict.demoQuestion : guideLine(state, { completedBefore })
  const subLine = askingClass ? COPY.predict.demoTalk : undefined
  const spoken = subLine ? `${line} ${subLine}` : line

  const voice = useGuideVoice(spoken, opened.readAloud)

  const calm = opened.motion === 'calm'
  const [jiggleRun, setJiggleRun] = useState(0)

  const guideWords = useFocusOnGuide(`${state.step}|${state.explainPart}`, screenKey, restarts)

  const guide = (
    <GuideRow
      line={line}
      sub={subLine}
      large={askingClass}
      strong={step === 'explain' && state.message === null}
      voice={voice}
      wordsRef={guideWords}
    />
  )

  // The teacher bar takes 60 px, so in demo mode the lab is shown a little wider and shorter.
  const view = demo ? { viewBox: '-69 0 1162 508', height: 448 } : {}

  let scene
  if (step === 'lens') {
    scene = (
      <LabScene {...view} dimmed labels={false} ariaLabel={lensSceneLabel(state.moment, tested, lastRun)}>
        <LensOverlay moment={state.moment} tested={tested} lastRun={lastRun} jiggleRun={jiggleRun} />
      </LabScene>
    )
  } else if (step === 'test' && lastRun !== null) {
    scene = state.running ? (
      <LabScene
        {...view}
        ariaLabel={SCENE_LABEL.rolling(lastRun)}
        ball={{ centre: frame.centre ?? STARTS[lastRun].centre, roll: frame.roll }}
        markers={others}
      >
        <TestOverlay start={lastRun} ended={false} />
      </LabScene>
    ) : (
      <LabScene
        {...view}
        ariaLabel={SCENE_LABEL.result(lastRun, others)}
        ball={{ centre: stopCentre(lastRun) }}
        markers={others}
      >
        <TestOverlay start={lastRun} ended />
      </LabScene>
    )
  } else {
    const chosen = step === 'predict' ? state.chosen : null
    scene = (
      <LabScene {...view} ariaLabel={SCENE_LABEL.predict(chosen, tested)} spots chosen={chosen} markers={tested} />
    )
  }

  return (
    <div
      className={`activity${step === 'lens' ? ' activity--lens' : ''}${calm ? ' activity--calm' : ''}${demo ? ' activity--demo' : ''}`}
    >
      {demo && (
        <TeacherBar
          support={support}
          hold={state.hold}
          onSupport={setSupport}
          onHold={(hold) => rawDispatch({ type: 'setHold', hold })}
          onReset={() => rawDispatch({ type: 'reset' })}
          onSkip={voice.hear ? voice.stop : undefined}
        />
      )}
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id], icon: id === 'lens' ? <LensIcon /> : undefined }))}
        current={step}
        done={doneSteps(tested.length > 0, completed)}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />

      {/* The guide and its line are always here, straight under the header, on every step. */}
      {guide}

      {step === 'explain' ? (
        state.explainPart === 'story' ? (
          <ExplainStory state={state} dispatch={dispatch} support={support} />
        ) : (
          <ExplainWhy state={state} dispatch={dispatch} support={support} isSettling={isSettling} />
        )
      ) : (
        <>
          <div className="activity__scene">
            {scene}
            {step === 'test' && <TriesPanel tested={tested} />}
            {step === 'predict' &&
              START_ORDER.map((start) => {
                // The spots drawn on the ramp look tappable, so they are. They sit over the picture
                // as a shortcut for fingers; the named buttons below serve keyboards and screen readers.
                const { x, y } = STARTS[start].centre
                const scale = demo ? 1024 / 1162 : 1
                return (
                  <button
                    key={start}
                    type="button"
                    className="spot-hit"
                    data-spot={start}
                    aria-hidden="true"
                    tabIndex={-1}
                    style={{ left: (x + (demo ? 69 : 0)) * scale, top: y * scale }}
                    onClick={() => dispatch({ type: 'choose', start })}
                  />
                )
              })}
            {step === 'lens' && state.moment === 'particles' && tested.length > 0 && !calm && !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) && (
              // The jiggle stops by itself after a few seconds. This starts it again.
              <ChunkyButton className="jiggle-again" onClick={() => setJiggleRun((n) => n + 1)}>
                <AgainIcon />
                {COPY.lens.jiggleAgain}
              </ChunkyButton>
            )}
          </div>
          <div className="activity__bottom">
            {step === 'predict' && <PredictPanel state={state} dispatch={dispatch} />}
            {step === 'test' && <TestPanel state={state} dispatch={dispatch} />}
            {step === 'lens' && <LensPanel state={state} dispatch={dispatch} />}
          </div>
        </>
      )}

      {notebookOpen && (
        <Notebook
          tested={tested}
          completed={completed}
          onClose={() => setNotebookOpen(false)}
          onRestart={demo ? undefined : restart}
        />
      )}
    </div>
  )
}
