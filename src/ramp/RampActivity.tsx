import { useCallback, useReducer, useState } from 'react'
import { DEFAULT_SAVED, loadSaved } from '../lib/storage'
import type { Support } from '../lib/storage'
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

export function RampActivity({ demo = false }: { demo?: boolean }) {
  const [saved] = useState(() => (demo ? DEFAULT_SAVED : loadSaved()))
  const [state, dispatch] = useReducer(rampReducer, undefined, () =>
    initialRampState({ tested: saved.ramp.tested, hold: demo }),
  )
  const [support] = useState<Support>(saved.support)
  const [notebookOpen, setNotebookOpen] = useState(false)

  const onRunEnd = useCallback(() => dispatch({ type: 'runEnded' }), [])
  const frame = useRun(state.lastRun, state.running, onRunEnd)

  const { step, lastRun, tested } = state
  const others = tested.filter((s) => s !== lastRun)

  const guide = (
    <Guide
      text={guideText(state)}
      compact={step === 'explain'}
      strong={step === 'explain' && state.message === null}
      badgerLabel={COPY.guideAlt}
      hearLabel={COPY.hearAgain}
    />
  )

  let scene
  if (step === 'lens') {
    scene = (
      <LabScene dimmed labels={false} ariaLabel={lensSceneLabel(state.moment, tested, lastRun)}>
        <LensOverlay moment={state.moment} tested={tested} lastRun={lastRun} />
      </LabScene>
    )
  } else if (step === 'test' && lastRun !== null) {
    scene = state.running ? (
      <LabScene
        ariaLabel={SCENE_LABEL.rolling(lastRun)}
        ball={{ centre: frame.centre ?? STARTS[lastRun].centre, roll: frame.roll }}
        markers={others}
      >
        <TestOverlay start={lastRun} ended={false} />
      </LabScene>
    ) : (
      <LabScene ariaLabel={SCENE_LABEL.result(lastRun, others)} ball={{ centre: stopCentre(lastRun) }} markers={others}>
        <TestOverlay start={lastRun} ended />
      </LabScene>
    )
  } else {
    const chosen = step === 'predict' ? state.chosen : null
    scene = <LabScene ariaLabel={SCENE_LABEL.predict(chosen, tested)} spots chosen={chosen} markers={tested} />
  }

  return (
    <div className={`activity${step === 'lens' ? ' activity--lens' : ''}`}>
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
