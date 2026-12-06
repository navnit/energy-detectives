import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { openOnStep } from '../ui/openOnStep'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { useClock } from '../ui/useClock'
import { tokensCues } from './sounds'
import { COPY, STEP_LABEL, tokensLine, unfinished } from './copy'
import { ANSWERS, CASE_ORDER, CASE_PLAN, FAN_PLAN, GUESS_ORDER, QUESTIONS, RIGHT, SECONDS, STEP_ORDER } from './model'
import type { QuestionId, Step } from './model'
import { CaseScene, FanScene, FansScene } from './Scene'
import { initialTokensState, tokensReducer } from './state'
import type { TokensAction, TokensState } from './state'
import './tokens.css'

interface TokensActivityProps {
  /** The step a link asked to open on, as in `#/tokens/fans`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 7: a swing, a bell and a ball slow down, a fan does its job, and every one of ten tokens is always somewhere. */
export function TokensActivity({ startStep, saved: savedProp, onSave = saveSaved }: TokensActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(tokensReducer, undefined, () => openOnStep(initialTokensState(opened.tokens), tokensReducer, STEP_ORDER, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.tokens.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore

  const screenKey = [state.step, state.caseAt, state.running, state.watched.length, state.fanRan, state.fansRan, state.explainAt, state.answered.length].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, tokensReducer, tokensCues)
  const dispatch = useCallback(
    (action: TokensAction) => {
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
      watched: state.watched,
      fan: QUESTIONS.fan.every((q) => state.answered.includes(q)),
      fans: QUESTIONS.fans.every((q) => state.answered.includes(q)),
      completed: state.completed || before.tokens.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.tokens.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.tokens)) return
    latest.current = { ...before, tokens: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.watched, state.answered, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'tokens')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  // The end of a case or a fan is not a tap, so it is never held back.
  const onEnd = useCallback(() => rawDispatch({ type: 'playEnded' }), [])
  const t = useClock(SECONDS, state.running, onEnd)

  const line = tokensLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, restarts)

  const doneSteps: Step[] = []
  if (CASE_ORDER.every((c) => state.watched.includes(c))) doneSteps.push('slow')
  if (QUESTIONS.fan.every((q) => state.answered.includes(q))) doneSteps.push('fan')
  if (QUESTIONS.fans.every((q) => state.answered.includes(q))) doneSteps.push('fans')
  if (completed) doneSteps.push('explain')

  return (
    <div className={`activity activity--tokens${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'explain' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'slow' && <Slow state={state} dispatch={dispatch} t={t} />}
      {state.step === 'fan' && <OneFan state={state} dispatch={dispatch} t={t} />}
      {state.step === 'fans' && <TwoFans state={state} dispatch={dispatch} t={t} />}
      {state.step === 'explain' && <Explain state={state} dispatch={dispatch} isSettling={isSettling} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.watched.length > 0 || state.answered.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="cases">{COPY.notebook.cases}</h3>
          <ul aria-labelledby="cases" className="tries__list">
            {CASE_ORDER.map((c) => (
              <li key={c} className={state.watched.includes(c) ? 'tries__done' : undefined}>
                {COPY.notebook.caseName[c]}: {state.watched.includes(c) ? COPY.notebook.watched : COPY.notebook.notYet}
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
  state: TokensState
  dispatch: (action: TokensAction) => void
}

/** The time to draw: what is playing, else its end once seen, else the start. */
const shownTime = (running: boolean, t: number, seen: boolean) => (running ? t : seen ? SECONDS : 0)

/** One question with its answers, a tick on the right one once found, and a mark on a wrong one. */
function Question({ state, dispatch, q, ready }: StepProps & { q: QuestionId; ready: boolean }) {
  const answered = state.answered.includes(q)
  const id = `tokens-q-${q}`
  return (
    <div className="tokens-question">
      <p id={id} className="tokens-question__text">
        {COPY.explain.question(q)}
      </p>
      <div role="group" aria-labelledby={id} className="tokens-answers">
        {ANSWERS[q].map((a) => (
          <span key={a} className="tray__slot">
            <ChunkyButton selected={answered && a === RIGHT[q]} disabled={!ready || answered || state.running} onClick={() => dispatch({ type: 'answer', question: q, answer: a })}>
              {answered && a === RIGHT[q] && <TickIcon />}
              {COPY.explain.answer[a]}
            </ChunkyButton>
            {state.wrong?.question === q && state.wrong.answer === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
          </span>
        ))}
      </div>
    </div>
  )
}

function Slow({ state, dispatch, t }: StepProps & { t: number }) {
  const c = CASE_ORDER[state.caseAt]
  const seen = state.watched.includes(c)
  const guess = state.guesses[c] ?? []
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.caseAt}|${seen}`)
  const guessId = 'tokens-guess'
  return (
    <>
      <div className="activity__scene">
        <CaseScene
          id={c}
          t={shownTime(state.running, t, seen)}
          plan={CASE_PLAN[c]}
          label={seen && !state.running ? COPY.slow.stopped[c] : COPY.slow.scene[c]}
          boxLabel={{ start: COPY.box.start, thermal: COPY.box.thermal, sound: COPY.box.sound }}
          model={COPY.model}
        />
        <div className="tokens-card tokens-card--guess">
          <p className="tokens-card__count">{COPY.slow.count(state.caseAt + 1)}</p>
          <div className="tokens-question">
            <p id={guessId} className="tokens-question__text">
              {COPY.slow.guessQuestion}
            </p>
            <div role="group" aria-labelledby={guessId} className="tokens-answers">
              {GUESS_ORDER.map((out) => (
                <ChunkyButton key={out} selected={guess.includes(out)} aria-pressed={guess.includes(out)} disabled={state.running || seen} onClick={() => dispatch({ type: 'guess', out })}>
                  {guess.includes(out) && <TickIcon />}
                  {COPY.slow.guess[out]}
                </ChunkyButton>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end tokens-controls">
          <ChunkyButton size="big" className="tokens-play" variant={seen ? 'secondary' : 'primary'} disabled={state.running || (guess.length === 0 && !seen)} onClick={() => dispatch({ type: 'play' })}>
            <PlayIcon />
            {COPY.slow.watch}
          </ChunkyButton>
          <ChunkyButton size="big" className="tokens-next" variant={seen ? 'primary' : 'secondary'} disabled={state.running || !seen} onClick={() => dispatch({ type: 'next' })}>
            {COPY.slow.next}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

const FAN_BOXES = { electrical: COPY.box.electrical, kinetic: COPY.box.kinetic, thermal: COPY.box.thermal, sound: COPY.box.sound }

function OneFan({ state, dispatch, t }: StepProps & { t: number }) {
  const done = state.answered.includes('all')
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.answered.length}`)
  return (
    <>
      <div className="activity__scene">
        <FanScene t={shownTime(state.running, t, state.fanRan)} running={state.running} plan={FAN_PLAN.a} label={state.running ? COPY.fan.running : COPY.fan.scene} boxLabel={FAN_BOXES} model={COPY.model} />
        <div className="tokens-card tokens-card--fan" role="group" aria-label={COPY.fan.questionsLabel}>
          {QUESTIONS.fan.map((q, i) => (
            <Question key={q} state={state} dispatch={dispatch} q={q} ready={state.fanRan && QUESTIONS.fan.slice(0, i).every((p) => state.answered.includes(p))} />
          ))}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end tokens-controls">
          <ChunkyButton size="big" className="tokens-play" variant={state.fanRan ? 'secondary' : 'primary'} disabled={state.running} onClick={() => dispatch({ type: 'play' })}>
            <PlayIcon />
            {COPY.fan.switchOn}
          </ChunkyButton>
          <ChunkyButton size="big" className="tokens-next" variant={done ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'fans' })}>
            {COPY.fan.next}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function TwoFans({ state, dispatch, t }: StepProps & { t: number }) {
  const done = state.answered.includes('cool')
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.answered.length}`)
  return (
    <>
      <div className="activity__scene">
        <FansScene t={shownTime(state.running, t, state.fansRan)} running={state.running} plans={FAN_PLAN} names={COPY.fans.name} label={COPY.fans.scene} boxLabel={FAN_BOXES} model={COPY.model} />
        <div className="tokens-card tokens-card--fans" role="group" aria-label={COPY.fans.questionsLabel}>
          {QUESTIONS.fans.map((q, i) => (
            <Question key={q} state={state} dispatch={dispatch} q={q} ready={state.fansRan && QUESTIONS.fans.slice(0, i).every((p) => state.answered.includes(p))} />
          ))}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end tokens-controls">
          <ChunkyButton size="big" className="tokens-play tokens-play--wide" variant={state.fansRan ? 'secondary' : 'primary'} disabled={state.running} onClick={() => dispatch({ type: 'play' })}>
            <PlayIcon />
            {COPY.fans.switchOn}
          </ChunkyButton>
          <ChunkyButton size="big" className="tokens-next" variant={done ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'explain' })}>
            {COPY.fans.next}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Explain({ state, dispatch, isSettling }: StepProps & { isSettling: () => boolean }) {
  const q = QUESTIONS.explain[state.explainAt]
  const answered = state.answered.includes(q)
  const last = state.explainAt === QUESTIONS.explain.length - 1
  const allAnswered = QUESTIONS.explain.every((x) => state.answered.includes(x))
  const left = unfinished(state)
  const closed = state.completed && allAnswered
  const nearly = allAnswered && !state.completed && left !== null
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.explainAt}|${answered}`)
  return (
    <>
      <div className="explain explain--tokens">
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
            <div role="group" aria-label={COPY.explain.answersLabel} className="tokens-claims">
              {ANSWERS[q].map((a) => (
                <div key={a} className="tray__slot">
                  <button type="button" className="answer" disabled={answered} onClick={() => dispatch({ type: 'answer', question: q, answer: a })}>
                    <span>{COPY.explain.answer[a]}</span>
                  </button>
                  {state.wrong?.question === q && state.wrong.answer === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
                  {answered && a === RIGHT[q] && (
                    <span className="mark mark--right" data-testid="right-mark">
                      <TickIcon />
                    </span>
                  )}
                </div>
              ))}
            </div>
            {nearly && <p className="tokens-nearly">{COPY.explain.nearly(left)}</p>}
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
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: left })}>
              {COPY.explain.goTo[left]}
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
