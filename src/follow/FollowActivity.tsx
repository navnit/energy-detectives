import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { AgainIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { followCues } from './sounds'
import { COPY, STEP_LABEL, THING_LABEL, followLine } from './copy'
import './follow.css'
import { CASES, CASE_ORDER, SOURCE, STEP_ORDER } from './model'
import type { Side } from './model'
import { FollowScene, spotBox } from './Scene'
import { caseOf, followReducer, initialFollowState } from './state'
import type { FollowAction } from './state'

const SIDES: Side[] = ['a', 'b']
const over = (b: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h })

interface FollowActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 4: watch something happen, then draw the arrow from where the energy came from to where it went. */
export function FollowActivity({ startStep, saved: savedProp, onSave = saveSaved }: FollowActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(followReducer, undefined, () => openOnStep(initialFollowState(opened.follow), followReducer, STEP_ORDER, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.follow.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore

  const c = caseOf(state)
  const played = state.played.includes(c)
  const solved = state.solved.includes(c)
  const screenKey = [state.step, state.index, played, solved].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, followReducer, followCues)
  const dispatch = useCallback(
    (action: FollowAction) => {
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
      solved: state.solved,
      completed: state.completed || before.follow.completed,
      clean: state.completed ? state.wrongChecks === 0 : before.follow.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.follow)) return
    latest.current = { ...before, follow: progress }
    onSave(latest.current)
  }, [onSave, state.solved, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'follow')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = followLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(`${state.step}|${state.index}`, screenKey, restarts)

  const cases = CASES[state.step]
  const lastStep = state.step === STEP_ORDER[STEP_ORDER.length - 1]
  const lastHere = state.index === cases.length - 1
  const closed = state.solved.length === CASE_ORDER.length && lastStep
  const doneSteps = STEP_ORDER.filter((s) => CASES[s].every((x) => state.solved.includes(x)))
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, screenKey)

  return (
    <div className={`activity activity--follow${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={false} voice={voice} wordsRef={guideWords} />

      <div className="activity__scene">
        <FollowScene
          c={c}
          played={played}
          plays={state.plays}
          solved={solved}
          from={state.from}
          wrongArrow={state.wrongArrow}
          label={COPY.sceneLabel(c, played)}
          words={{ from: COPY.from, wrongWay: COPY.wrongWay, water: COPY.thermoWater, spoon: COPY.thermoSpoon }}
        />
        <div role="group" aria-label={COPY.thingsLabel}>
          {SIDES.map((side) => (
            <button
              key={side}
              type="button"
              className="thing"
              style={over(spotBox(c, side, played))}
              aria-pressed={state.from === side}
              disabled={solved}
              onClick={() => dispatch({ type: 'tap', side })}
            >
              <span className="thing__label">{THING_LABEL[c][side]}</span>
            </button>
          ))}
        </div>
        {played && !solved && <p className="follow-goal">{COPY.drawShort}</p>}
        {closed && (
          <div className="done follow-done" data-testid="done">
            <span className="done__stamp" aria-hidden="true">
              <TickIcon />
            </span>
            <div>
              <p className="done__title">{COPY.doneTitle}</p>
              <p className="done__found">{COPY.doneFound}</p>
            </div>
          </div>
        )}
      </div>

      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <div className="controls" style={{ alignItems: 'center', gap: 16 }}>
            <ChunkyButton size="big" className="follow-go" variant={played ? 'secondary' : 'primary'} onClick={() => dispatch({ type: 'play' })}>
              {played ? <AgainIcon /> : <PlayIcon />}
              {played ? COPY.again : COPY.go}
            </ChunkyButton>
            <p className="follow-count">{COPY.caseCount(state.index + 1, cases.length)}</p>
          </div>
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.backToLibrary}
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" className="follow-next" variant="primary" disabled={!solved || (lastStep && lastHere)} onClick={() => dispatch({ type: 'nextCase' })}>
              {lastHere ? COPY.next : COPY.nextCase}
              <NextIcon />
            </ChunkyButton>
          )}
        </div>
      </div>

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.solved.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="arrows">{COPY.notebook.arrows}</h3>
          <ul aria-labelledby="arrows" className="tries__list">
            {CASE_ORDER.map((x) => (
              <li key={x} className={state.solved.includes(x) ? 'tries__done' : undefined}>
                {state.solved.includes(x)
                  ? `${THING_LABEL[x][SOURCE[x]]} → ${THING_LABEL[x][SOURCE[x] === 'a' ? 'b' : 'a']}`
                  : `${THING_LABEL[x].a}, ${THING_LABEL[x].b}: ${COPY.notebook.notYet}`}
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
