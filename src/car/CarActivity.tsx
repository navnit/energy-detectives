import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { openOnStep } from '../ui/openOnStep'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { useClock } from '../ui/useClock'
import { tileInfo } from '../ui/tiles'
import './car.css'
import { carCues } from './sounds'
import { COPY, STEP_LABEL, carLine } from './copy'
import { ANSWERS, CLUE_ORDER, GUESS_ORDER, QUESTIONS, RIGHT, STEP_ORDER, rollTime, tokensAt, totalTime, travelled } from './model'
import type { AnswerId, QuestionId, Step } from './model'
import { FloorsScene, RollScene, TokenScene } from './Scene'
import { carReducer, initialCarState } from './state'
import type { CarAction, CarState } from './state'

interface CarActivityProps {
  /** The step a link asked to open on, as in `#/car/floors`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** How long each step's roll plays: step 1 is the car alone; steps 2 and 3 wait for the last token to land. */
const SECONDS: Record<Exclude<Step, 'explain'>, number> = { roll: rollTime('smooth') + 0.1, tokens: totalTime('smooth'), floors: totalTime('smooth') }
/** Only the first question is answered with energy tiles; the others are answered in words. */
const TILE_ANSWERS = new Set<AnswerId>(['kinetic', 'thermal', 'sound', 'chemical'])

/** Level 7: a toy car stops. Find the clues, count the tokens, compare two floors, and explain where its energy went. */
export function CarActivity({ startStep, saved: savedProp, onSave = saveSaved }: CarActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(carReducer, undefined, () => openOnStep(initialCarState(opened.car), carReducer, STEP_ORDER, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.car.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.running, state.rolled, state.tokenRolled, state.compared, state.explainAt, state.answered.length].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, carReducer, carCues)
  const dispatch = useCallback(
    (action: CarAction) => {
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
      found: state.found,
      rolled: state.rolled || before.car.rolled,
      counted: state.answered.includes('total'),
      floors: state.answered.includes('why'),
      completed: state.completed || before.car.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.car.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.car)) return
    latest.current = { ...before, car: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.found, state.rolled, state.answered, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'car')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  // The end of a roll is not a tap, so it is never held back.
  const onEnd = useCallback(() => rawDispatch({ type: 'rollEnded' }), [])
  const seconds = state.step === 'explain' ? 0 : SECONDS[state.step]
  const t = useClock(seconds, state.running, onEnd)

  const line = carLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, restarts)

  const doneSteps: Step[] = []
  if (CLUE_ORDER.every((c) => state.found.includes(c))) doneSteps.push('roll')
  if (state.answered.includes('total')) doneSteps.push('tokens')
  if (state.answered.includes('why')) doneSteps.push('floors')
  if (completed) doneSteps.push('explain')

  return (
    <div className={`activity activity--car${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'explain' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'roll' && <Roll state={state} dispatch={dispatch} t={t} />}
      {state.step === 'tokens' && <Tokens state={state} dispatch={dispatch} t={t} />}
      {state.step === 'floors' && <Floors state={state} dispatch={dispatch} t={t} />}
      {state.step === 'explain' && <Explain state={state} dispatch={dispatch} caption={caption} isSettling={isSettling} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.rolled || state.answered.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="clues">{COPY.notebook.clues}</h3>
          <ul aria-labelledby="clues" className="tries__list">
            {CLUE_ORDER.map((c) => (
              <li key={c} className={state.found.includes(c) ? 'tries__done' : undefined}>
                {COPY.roll.clueName[c]}: {state.found.includes(c) ? COPY.roll.clueFound[c] : COPY.roll.notYet}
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
  state: CarState
  dispatch: (action: CarAction) => void
}

/** The time to draw: the roll in progress, else where it ended, else the start. */
const shownTime = (running: boolean, t: number, done: boolean, end: number) => (running ? t : done ? end : 0)

function Roll({ state, dispatch, t }: StepProps & { t: number }) {
  const time = shownTime(state.running, t, state.rolled, rollTime('smooth'))
  const allFound = CLUE_ORDER.every((c) => state.found.includes(c))
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.found.length}`)
  return (
    <>
      <div className="activity__scene">
        <RollScene distance={travelled('smooth', time)} found={state.found} label={state.running ? COPY.roll.rolling : state.rolled ? COPY.roll.stopped : COPY.roll.scene} />
        <div className="car-card car-card--case">
          <p className="car-card__title">{COPY.roll.caseFile}</p>
          <p>{COPY.roll.claim}</p>
        </div>
        <div className="tries-card">
          <p className="tries-card__title">{COPY.roll.cluesTitle}</p>
          <ul>
            {CLUE_ORDER.map((c) => (
              <li key={c} className={state.found.includes(c) ? 'tries__done' : undefined}>
                {COPY.roll.clueName[c]}: {state.found.includes(c) ? COPY.roll.clueFound[c] : COPY.roll.notYet}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.roll.cluesLabel} className="choices car-clues">
            {CLUE_ORDER.map((c) => (
              <ChunkyButton key={c} selected={state.found.includes(c)} disabled={!state.rolled || state.running} onClick={() => dispatch({ type: 'check', clue: c })}>
                {state.found.includes(c) && <TickIcon />}
                {COPY.roll.check[c]}
              </ChunkyButton>
            ))}
          </div>
          {/* Both stay in place; only which one is highlighted changes. */}
          <div className="controls">
            <ChunkyButton size="big" className="car-push" variant={state.rolled ? 'secondary' : 'primary'} disabled={state.running} onClick={() => dispatch({ type: 'push' })}>
              <PlayIcon />
              {COPY.roll.push}
            </ChunkyButton>
            <ChunkyButton size="big" className="car-next" variant={allFound ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'tokens' })}>
              {COPY.roll.next}
              <NextIcon />
            </ChunkyButton>
          </div>
        </div>
      </div>
    </>
  )
}

/** One question with its answers, a tick on the right one once found, and a mark on a wrong one. */
function Question({ state, dispatch, q, ready, label }: StepProps & { q: QuestionId; ready: boolean; label?: (a: AnswerId) => string }) {
  const answered = state.answered.includes(q)
  const id = `car-q-${q}`
  return (
    <div className="car-question">
      <p id={id} className="car-question__text">
        {COPY.explain.question(q)}
      </p>
      <div role="group" aria-labelledby={id} className="car-answers">
        {ANSWERS[q].map((a) => (
          <span key={a} className="tray__slot">
            <ChunkyButton selected={answered && a === RIGHT[q]} disabled={!ready || answered || state.running} onClick={() => dispatch({ type: 'answer', question: q, answer: a })}>
              {answered && a === RIGHT[q] && <TickIcon />}
              {label ? label(a) : COPY.explain.answer[a]}
            </ChunkyButton>
            {state.wrong?.question === q && state.wrong.answer === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
          </span>
        ))}
      </div>
    </div>
  )
}

function Tokens({ state, dispatch, t }: StepProps & { t: number }) {
  const time = shownTime(state.running, t, state.tokenRolled, totalTime('smooth'))
  const tokens = tokensAt('smooth', time)
  const counted = state.answered.includes('total')
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.answered.length}`)
  return (
    <>
      <div className="activity__scene">
        <TokenScene
          distance={travelled('smooth', time)}
          tokens={tokens}
          label={COPY.tokens.scene(tokens.kinetic, tokens.thermal, tokens.sound)}
          boxLabel={COPY.tokens.box}
          model={COPY.tokens.model}
        />
        <div className="car-card car-card--questions" role="group" aria-label={COPY.tokens.questionsLabel}>
          {QUESTIONS.tokens.map((q) => (
            <Question key={q} state={state} dispatch={dispatch} q={q} ready={state.tokenRolled && (q === 'moving' || state.answered.includes('moving'))} />
          ))}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end car-controls">
          <ChunkyButton size="big" className="car-push" variant={state.tokenRolled ? 'secondary' : 'primary'} disabled={state.running} onClick={() => dispatch({ type: 'push' })}>
            <PlayIcon />
            {COPY.tokens.push}
          </ChunkyButton>
          <ChunkyButton size="big" className="car-next" variant={counted ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'floors' })}>
            {COPY.tokens.next}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Floors({ state, dispatch, t }: StepProps & { t: number }) {
  const time = shownTime(state.running, t, state.compared, totalTime('smooth'))
  const explained = state.answered.includes('why')
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.guess}|${state.answered.length}`)
  const guessId = 'car-guess'
  return (
    <>
      <div className="activity__scene">
        <FloorsScene t={time} label={state.compared ? COPY.floors.after : COPY.floors.scene} laneLabel={{ smooth: COPY.floors.smoothFloor, carpet: COPY.floors.carpet }} model={COPY.tokens.model} />
        <div className="car-card car-card--floors" role="group" aria-label={COPY.floors.questionsLabel}>
          <div className="car-question">
            <p id={guessId} className="car-question__text">
              {COPY.floors.guessQuestion}
            </p>
            <div role="group" aria-labelledby={guessId} className="car-answers">
              {GUESS_ORDER.map((g) => (
                <ChunkyButton key={g} selected={state.guess === g} aria-pressed={state.guess === g} disabled={state.running || state.compared} onClick={() => dispatch({ type: 'guess', guess: g })}>
                  {state.guess === g && <TickIcon />}
                  {COPY.floors.guess[g]}
                </ChunkyButton>
              ))}
            </div>
          </div>
          {/* Nothing that names the result shows before the push: first what was noticed, then why. */}
          {state.compared && !state.answered.includes('stopped') && <Question state={state} dispatch={dispatch} q="stopped" ready />}
          {state.answered.includes('stopped') && <Question state={state} dispatch={dispatch} q="why" ready />}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end car-controls">
          <ChunkyButton
            size="big"
            className="car-push"
            variant={state.compared ? 'secondary' : 'primary'}
            disabled={state.running || (state.guess === null && !state.compared)}
            onClick={() => dispatch({ type: 'push' })}
          >
            <PlayIcon />
            {COPY.floors.push}
          </ChunkyButton>
          <ChunkyButton size="big" className="car-next" variant={explained ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'explain' })}>
            {COPY.floors.next}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Explain({ state, dispatch, caption, isSettling }: StepProps & { caption: boolean; isSettling: () => boolean }) {
  const q = QUESTIONS.explain[state.explainAt]
  const answered = state.answered.includes(q)
  const last = state.explainAt === QUESTIONS.explain.length - 1
  const allAnswered = QUESTIONS.explain.every((x) => state.answered.includes(x))
  const closed = state.completed && allAnswered
  const nearly = allAnswered && !state.completed
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.explainAt}|${answered}`)
  return (
    <>
      <div className="explain explain--car">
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
            <p className="name__count">{COPY.explain.count(state.explainAt + 1)}</p>
            {/* The question stays on screen while the guide's line changes to feedback. */}
            <p className="name__question">{COPY.explain.question(q)}</p>
            <div role="group" aria-label={COPY.explain.answersLabel} className={q === 'less' ? 'car-tiles' : 'car-claims'}>
              {ANSWERS[q].map((a) => (
                <div key={a} className="tray__slot">
                  {TILE_ANSWERS.has(a) ? (
                    <EnergyTile info={tileInfo(a as 'kinetic')} caption={caption} disabled={answered} onClick={() => dispatch({ type: 'answer', question: q, answer: a })} />
                  ) : (
                    <button type="button" className="answer" disabled={answered} onClick={() => dispatch({ type: 'answer', question: q, answer: a })}>
                      <span>{COPY.explain.answer[a]}</span>
                    </button>
                  )}
                  {state.wrong?.question === q && state.wrong.answer === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
                  {answered && a === RIGHT[q] && (
                    <span className="mark mark--right" data-testid="right-mark">
                      <TickIcon />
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
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'tokens' })}>
              {COPY.explain.goTokens}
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
