import { SHARED } from '../ui/shared-copy'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { ArrowIcon, NextIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { tileInfo } from '../ui/tiles'
import { shiftCues } from './sounds'
import { COPY, KIND_LABEL, MACHINE_LABEL, SCENE_LABEL, STEP_LABEL, shiftLine } from './copy'
import { ALL_ROUNDS, JOB, KIND_ORDER, MACHINE_IN, ROUNDS, SCENE_KIND, STEP_ORDER, USE } from './model'
import type { JobId, MachineId, SceneId, UseId } from './model'
import { MachinePicture, ScenePicture } from './Scenes'
import './shift.css'
import { initialShiftState, roundKey, shiftReducer } from './state'
import type { ShiftAction, ShiftState } from './state'

interface ShiftActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 5: pick the machine that changes energy into what you need, then tell transfer from transformation. */
export function ShiftActivity({ startStep, saved: savedProp, onSave = saveSaved }: ShiftActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(shiftReducer, undefined, () => openOnStep(initialShiftState(opened.shift), shiftReducer, STEP_ORDER, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.shift.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const key = roundKey(state)
  const answered = state.done.includes(key)
  const screenKey = [key, answered].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, shiftReducer, shiftCues)
  const dispatch = useCallback(
    (action: ShiftAction) => {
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
      done: state.done,
      completed: state.completed || before.shift.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.shift.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.shift)) return
    latest.current = { ...before, shift: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.done, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'shift')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = shiftLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(key, screenKey, restarts)
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, screenKey)

  const rounds = ROUNDS[state.step]
  const closed = state.done.length === ALL_ROUNDS.length
  const doneSteps = STEP_ORDER.filter((s) => ROUNDS[s].every((r) => state.done.includes(`${s}:${r}` as typeof key)))

  return (
    <div className={`activity activity--shift${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={false} voice={voice} wordsRef={guideWords} />

      <div className="explain explain--shift">
        {!closed && <p className="name__count">{COPY.count(state.index + 1, rounds.length)}</p>}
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
        ) : state.step === 'machine' ? (
          <PickMachine state={state} dispatch={dispatch} caption={caption} answered={answered} />
        ) : state.step === 'main' ? (
          <WantedOutput state={state} dispatch={dispatch} caption={caption} answered={answered} />
        ) : (
          <TransferOrChange state={state} dispatch={dispatch} answered={answered} />
        )}
      </div>

      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end">
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.backToLibrary}
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" className="shift-next" disabled={!answered || closed} onClick={() => dispatch({ type: 'next' })}>
              {COPY.next}
              <NextIcon />
            </ChunkyButton>
          )}
        </div>
      </div>

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.done.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="workshop">{COPY.notebook.rounds}</h3>
          <ul aria-labelledby="workshop" className="tries__list">
            {STEP_ORDER.map((s) => (
              <li key={s} className={ROUNDS[s].every((r) => state.done.includes(`${s}:${r}` as typeof key)) ? 'tries__done' : undefined}>
                {STEP_LABEL[s].slice(2)}: {SHARED.doneOf(ROUNDS[s].filter((r) => state.done.includes(`${s}:${r}` as typeof key)).length, ROUNDS[s].length)}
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

interface PartProps {
  state: ShiftState
  dispatch: (action: ShiftAction) => void
  answered: boolean
}

/** Step 1: what goes in, a gap for the machine, what is wanted; then three machines. */
function PickMachine({ state, dispatch, caption, answered }: PartProps & { caption: boolean }) {
  const job = ROUNDS.machine[state.index] as JobId
  const { input, goal, choices, answer } = JOB[job]
  return (
    <>
      <div className="shift-chain">
        <div className="shift-chain__end">
          <p className="story__label">{COPY.goesIn}</p>
          <EnergyTile info={tileInfo(input)} caption={caption} />
        </div>
        <ArrowIcon />
        <div className={`shift-chain__gap${answered ? ' shift-chain__gap--done' : ''}`}>{answered ? MACHINE_LABEL[answer] : '?'}</div>
        <ArrowIcon />
        <div className="shift-chain__end">
          <p className="story__label">{COPY.wanted}</p>
          <EnergyTile info={tileInfo(goal)} caption={caption} />
        </div>
      </div>
      <div role="group" aria-label={COPY.machinesLabel} className="shift-machines">
        {choices.map((m: MachineId) => {
          // A machine only runs when it is given the kind of energy it takes (a fan will not run on sunlight).
          const running = state.picked === m && MACHINE_IN[m] === input
          const isWrong = state.wrong.includes(m)
          return (
            <div key={m} className="tray__slot">
              <button type="button" className={`shift-machine${running ? ' shift-machine--on' : ''}`} disabled={answered} aria-pressed={running} onClick={() => dispatch({ type: 'pick', value: m })}>
                <MachinePicture id={m} running={running} label={COPY.machineLabel(m, running)} />
                <span className="shift-machine__name">{MACHINE_LABEL[m]}</span>
              </button>
              {isWrong && <span className="mark mark--wrong">{COPY.notThis}</span>}
              {answered && m === answer && (
                <span className="mark mark--right">
                  <TickIcon />
                </span>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

/** Step 2: a machine running, and the output wanted for a task. */
function WantedOutput({ state, dispatch, caption, answered }: PartProps & { caption: boolean }) {
  const use = ROUNDS.main[state.index] as UseId
  const { choices, answer } = USE[use]
  return (
    <div className="shift-wanted">
      <MachinePicture id={use as MachineId} running big label={COPY.machineLabel(use as MachineId, true)} />
      <div className="shift-wanted__side">
        {/* The question stays on screen while the guide's line changes to feedback. */}
        <p className="name__question">{COPY.wantAsk(use)}</p>
        <div role="group" aria-label={COPY.answersLabel} className="shift-tiles">
          {choices.map((f) => (
            <div key={f} className="tray__slot">
              <EnergyTile info={tileInfo(f)} caption={caption} disabled={answered} onClick={() => dispatch({ type: 'pick', value: f })} />
              {state.wrong.includes(f) && <span className="mark mark--wrong">{COPY.notThis}</span>}
              {answered && f === answer && (
                <span className="mark mark--right">
                  <TickIcon />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Step 3: a picture, and transfer, change of form, or both. */
function TransferOrChange({ state, dispatch, answered }: PartProps) {
  const scene = ROUNDS.which[state.index] as SceneId
  return (
    <>
      <ScenePicture id={scene} label={SCENE_LABEL[scene]} />
      <p className="name__question">{COPY.sceneAsk}</p>
      <div role="group" aria-label={COPY.answersLabel} className="shift-kinds">
        {KIND_ORDER.map((k) => {
          const right = answered && k === SCENE_KIND[scene]
          return (
            <div key={k} className="tray__slot">
              <button type="button" className="answer" disabled={answered} aria-pressed={answered ? right : state.picked === k} onClick={() => dispatch({ type: 'pick', value: k })}>
                <span>{KIND_LABEL[k]}</span>
              </button>
              {state.wrong.includes(k) && <span className="mark mark--wrong">{COPY.notThis}</span>}
              {right && (
                <span className="mark mark--right">
                  <TickIcon />
                </span>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
