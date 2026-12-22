import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { saveSaved } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, ClosedButtons, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { useCaseRecord } from '../ui/useCaseRecord'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { AgainIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { followCues } from './sounds'
import { COPY, STEP_LABEL, THING_LABEL, followLine } from './copy'
import './follow.css'
import { CASES, CASE_ORDER, SOURCE, STEP_ORDER } from './model'
import type { Side, Step } from './model'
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
  const { opened, start, completedBefore, replaying, goNumber, keep, clear, playAgain } = useCaseRecord('follow', savedProp, onSave, { step: startStep, steps: STEP_ORDER })
  const [state, rawDispatch] = useReducer(followReducer, undefined, () => openOnStep(initialFollowState(start), followReducer, STEP_ORDER, startStep))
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

  useEffect(() => {
    keep({ solved: state.solved }, { closed: state.completed && !completedBefore, slipped: state.wrongChecks > 0 })
  }, [keep, completedBefore, state.solved, state.completed, state.wrongChecks])

  const restart = () => {
    clear()
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
  }

  // A closed case again from its first step, or from the step tapped. What was finished stays saved.
  const startAgain = (step?: Step) => {
    playAgain()
    rawDispatch({ type: 'reset' })
    if (step) rawDispatch({ type: 'goStep', step })
  }

  const line = followLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(`${state.step}|${state.index}`, screenKey, goNumber)

  const cases = CASES[state.step]
  const lastHere = state.index === cases.length - 1
  const closed = state.solved.length === CASE_ORDER.length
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
        onGo={(next) => (closed && !isSettling() ? startAgain(next) : dispatch({ type: 'goStep', step: next }))}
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
            <div className="controls">
              <ClosedButtons backLabel={COPY.backToLibrary} onPlayAgain={() => startAgain()} isSettling={isSettling} />
            </div>
          ) : (
            <ChunkyButton size="big" className="follow-next" variant="primary" disabled={!solved || closed} onClick={() => dispatch({ type: 'nextCase' })}>
              {lastHere ? COPY.next : COPY.nextCase}
              <NextIcon />
            </ChunkyButton>
          )}
        </div>
      </div>

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.solved.length > 0 || completed || replaying} onClose={() => setNotebookOpen(false)} onRestart={restart}>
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
