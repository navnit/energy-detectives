import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { DEFAULT_SAVED, loadSaved, saveSaved } from '../lib/storage'
import { speak, stopSpeaking, useSpeechAvailable } from '../lib/speech'
import type { Saved, Support } from '../lib/storage'
import { ChunkyButton } from '../ui/ChunkyButton'
import { Guide } from '../ui/Guide'
import { StepPills } from '../ui/StepPills'
import { BackIcon, LensIcon, NotebookIcon } from '../ui/icons'
import { COPY, SCENE_LABEL, STEP_LABEL, lensSceneLabel, testGuide } from './copy'
import { ExplainStory } from './ExplainStory'
import { ExplainWhy } from './ExplainWhy'
import { LabScene } from './LabScene'
import { LensOverlay } from './LensOverlay'
import { LensPanel } from './LensPanel'
import { STARTS, stopCentre } from './model'
import { Notebook } from './Notebook'
import { PredictPanel } from './PredictPanel'
import './ramp.css'
import { initialRampState, rampReducer } from './state'
import type { RampState, Step } from './state'
import { TeacherBar } from './TeacherBar'
import { TestOverlay, TestPanel, TriesPanel } from './TestPanel'
import { useRun } from './useRun'

const STEPS: Step[] = ['predict', 'test', 'lens', 'explain']

function guideText(state: RampState): string {
  if (state.message) return state.message
  switch (state.step) {
    case 'predict':
      return COPY.predict.guide
    case 'test':
      if (state.running) return COPY.test.rolling
      if (state.lastRun === null) return COPY.test.nothingYet
      return testGuide(state.tested, state.lastRun)
    case 'lens':
      return state.tested.length === 0 ? COPY.lens.nothingTested : COPY.lens.guide[state.moment]
    case 'explain':
      return state.explainPart === 'story' ? COPY.story.guide : COPY.why.guide
  }
}

function doneSteps(state: RampState): Step[] {
  const done: Step[] = []
  if (state.tested.length > 0) done.push('predict', 'test')
  if (state.completed) done.push('lens', 'explain')
  return done
}

interface RampActivityProps {
  /** Teacher demo: starts on hold, starts empty, and saves nothing. */
  demo?: boolean
  /** Progress so far. Left out, it is read from the browser's storage. */
  saved?: Saved
  /** Called with new progress when a roll finishes or the activity is completed. */
  onSave?: (saved: Saved) => void
}

export function RampActivity({ demo = false, saved: savedProp, onSave = saveSaved }: RampActivityProps) {
  const [opened] = useState(() => (demo ? DEFAULT_SAVED : (savedProp ?? loadSaved())))
  const [state, dispatch] = useReducer(rampReducer, undefined, () =>
    initialRampState({ tested: opened.ramp.tested, hold: demo }),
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
      clean: state.completed ? !state.usedClue && state.wrongChecks === 0 : before.ramp.clean,
    }
    if (JSON.stringify(ramp) === JSON.stringify(before.ramp)) return
    latest.current = { ...before, ramp }
    onSave(latest.current)
  }, [demo, onSave, state.tested, state.completed, state.usedClue, state.wrongChecks])
  const [notebookOpen, setNotebookOpen] = useState(false)

  const onRunEnd = useCallback(() => dispatch({ type: 'runEnded' }), [])
  const frame = useRun(state.lastRun, state.running, onRunEnd)

  const { step, lastRun, tested } = state
  const others = tested.filter((s) => s !== lastRun)

  // On hold in front of a class, the question is put to the room in big type.
  const askingClass = demo && state.hold && step === 'predict' && state.message === null
  const line = askingClass ? COPY.predict.demoQuestion : guideText(state)
  const subLine = askingClass ? COPY.predict.demoTalk : undefined
  const spoken = subLine ? `${line} ${subLine}` : line

  // With full support each new line is read aloud. With reduced support the child asks for it.
  const canSpeak = useSpeechAvailable()
  useEffect(() => {
    if (canSpeak && support === 'full') speak(spoken)
  }, [canSpeak, support, spoken])
  useEffect(() => stopSpeaking, [])

  const guide = (
    <Guide
      text={line}
      sub={subLine}
      large={askingClass}
      compact={step === 'explain'}
      strong={step === 'explain' && state.message === null}
      badgerLabel={COPY.guideAlt}
      hearLabel={COPY.hearAgain}
      onHear={canSpeak ? () => speak(spoken) : undefined}
    />
  )

  // The teacher bar takes 60 px, so in demo mode the lab is shown a little wider and shorter.
  const view = demo ? { viewBox: '-69 0 1162 508', height: 448 } : {}

  let scene
  if (step === 'lens') {
    scene = (
      <LabScene {...view} dimmed labels={false} ariaLabel={lensSceneLabel(state.moment, tested, lastRun)}>
        <LensOverlay moment={state.moment} tested={tested} lastRun={lastRun} />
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
    <div className={`activity${step === 'lens' ? ' activity--lens' : ''}`}>
      {demo && (
        <TeacherBar
          support={support}
          hold={state.hold}
          onSupport={setSupport}
          onHold={(hold) => dispatch({ type: 'setHold', hold })}
          onReset={() => dispatch({ type: 'reset' })}
          onSkip={canSpeak ? stopSpeaking : undefined}
        />
      )}
      <header className="activity__header">
        <div className="activity__title">
          <a className="back" href="#/" aria-label={COPY.back}>
            <BackIcon />
          </a>
          <h1>{COPY.title}</h1>
        </div>
        <StepPills
          label={COPY.stepsLabel}
          steps={STEPS.map((id) => ({
            id,
            label: STEP_LABEL[id],
            icon: id === 'lens' ? <LensIcon /> : undefined,
          }))}
          current={step}
          done={doneSteps(state)}
          onGo={(next) => dispatch({ type: 'goStep', step: next })}
        />
        <ChunkyButton className="notebook-button" onClick={() => setNotebookOpen(true)}>
          <NotebookIcon />
          {COPY.notebook}
        </ChunkyButton>
      </header>

      {step === 'explain' ? (
        state.explainPart === 'story' ? (
          <ExplainStory state={state} dispatch={dispatch} support={support} guide={guide} />
        ) : (
          <ExplainWhy state={state} dispatch={dispatch} support={support} guide={guide} />
        )
      ) : (
        <>
          <div className="activity__scene">
            {scene}
            {step === 'test' && <TriesPanel tested={tested} />}
          </div>
          <div className="activity__bottom">
            {guide}
            {step === 'predict' && <PredictPanel state={state} dispatch={dispatch} />}
            {step === 'test' && <TestPanel state={state} dispatch={dispatch} />}
            {step === 'lens' && <LensPanel state={state} dispatch={dispatch} />}
          </div>
        </>
      )}

      {notebookOpen && (
        <Notebook tested={tested} completed={state.completed} onClose={() => setNotebookOpen(false)} />
      )}
    </div>
  )
}
