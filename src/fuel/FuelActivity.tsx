import { useCallback, useEffect, useId, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { cleanAfter, loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { ArrowIcon, LensIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { SHARED } from '../ui/shared-copy'
import { tileInfo } from '../ui/tiles'
import { fuelCues } from './sounds'
import { AFTER_LABEL, COPY, FOOD_LABEL, MOMENT_LABEL, SPACE_LABEL, STEP_LABEL, fuelLine } from './copy'
import './fuel.css'
import { AFTER_ORDER, END_X, FOOD_ORDER, MOMENT_ORDER, RUNNING_MAX, START_X, TILE_ORDER } from './model'
import type { SpaceId, TileId } from './model'
import { FOOD_BOX, LensBlocks, ParkScene, lensX } from './Scene'
import { fuelReducer, initialFuelState } from './state'
import type { FuelAction, FuelState, Step } from './state'
import { useDash } from './useDash'

const STEPS: Step[] = ['fuel', 'lens', 'explain']
const over = (b: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h })

interface FuelActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 3, Experiment E: choose a snack, run to the tree, and follow the food's energy. */
export function FuelActivity({ startStep, saved: savedProp, onSave = saveSaved }: FuelActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(fuelReducer, undefined, () => openOnStep(initialFuelState(opened.fuel), fuelReducer, STEPS, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.fuel.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.running, state.moment, state.part, state.chainRight, state.afterRight].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, fuelReducer, fuelCues)
  const dispatch = useCallback(
    (action: FuelAction) => {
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
      completed: state.completed || before.fuel.completed,
      clean: cleanAfter({ cleanBefore: before.fuel.clean, closedNow: state.completed, cleanNow: state.wrongChecks === 0 }),
    }
    if (JSON.stringify(progress) === JSON.stringify(before.fuel)) return
    latest.current = { ...before, fuel: progress }
    onSave(latest.current)
  }, [onSave, state.tried, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'fuel')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const onEnd = useCallback(() => rawDispatch({ type: 'runEnded' }), [])
  const dashX = useDash(state.running, onEnd)

  const line = fuelLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, `${screenKey}|${state.eaten ?? ''}|${state.chain.running.length}`, restarts)

  const doneSteps: Step[] = []
  if (state.tried.length > 0) doneSteps.push('fuel')
  if (completed) doneSteps.push('lens', 'explain')

  return (
    <div className={`activity activity--fuel${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id], icon: id === 'lens' ? <LensIcon /> : undefined }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'explain' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'fuel' && <Fuel state={state} dispatch={dispatch} dashX={dashX} />}
      {state.step === 'lens' && <Lens state={state} dispatch={dispatch} />}
      {state.step === 'explain' && <Explain state={state} dispatch={dispatch} caption={caption} isSettling={isSettling} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.tried.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="snacks">{COPY.notebook.tries}</h3>
          <ul aria-labelledby="snacks" className="tries__list">
            {FOOD_ORDER.map((f) => (
              <li key={f} className={state.tried.includes(f) ? 'tries__done' : undefined}>
                {FOOD_LABEL[f]}: {state.tried.includes(f) ? COPY.notebook.ran : COPY.notebook.notYet}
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
  state: FuelState
  dispatch: (action: FuelAction) => void
}

function Fuel({ state, dispatch, dashX }: StepProps & { dashX: number | null }) {
  const x = dashX ?? (state.atTree ? END_X : START_X)
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.running}|${state.eaten}|${state.atTree}`)
  const canRun = state.eaten !== null && !state.atTree && !state.running
  return (
    <>
      <div className="activity__scene">
        <ParkScene
          eaten={state.eaten}
          x={x}
          running={state.running}
          warm={state.atTree}
          label={state.running ? COPY.fuel.running : COPY.fuel.sceneLabel(state.eaten, state.atTree)}
          treeLabel={COPY.fuel.tree}
        />
        <div role="group" aria-label={COPY.fuel.snacksLabel}>
          {FOOD_ORDER.filter((f) => f !== state.eaten).map((f) => (
            <button key={f} type="button" className={`thing${state.tried.includes(f) ? ' thing--found' : ''}`} style={over(FOOD_BOX[f])} disabled={state.running} onClick={() => dispatch({ type: 'eat', food: f })}>
              <span className="thing__label">
                {state.tried.includes(f) && <TickIcon />}
                {FOOD_LABEL[f]}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <span />
          <div className="controls">
            <ChunkyButton size="big" variant={canRun ? 'primary' : 'secondary'} className="fuel-run" disabled={!canRun} onClick={() => dispatch({ type: 'run' })}>
              <PlayIcon />
              {COPY.fuel.run}
            </ChunkyButton>
            <ChunkyButton size="big" className="look-closer" variant={canRun || state.tried.length === 0 ? 'secondary' : 'primary'} disabled={state.running} onClick={() => dispatch({ type: 'goStep', step: 'lens' })}>
              <LensIcon />
              {COPY.fuel.lookCloser}
            </ChunkyButton>
          </div>
        </div>
      </div>
    </>
  )
}

function Lens({ state, dispatch }: StepProps) {
  // Only show a snack that has actually been run: never reveal results before the child has seen them.
  const food = state.tried.length === 0 ? null : state.eaten && state.tried.includes(state.eaten) ? state.eaten : state.tried[state.tried.length - 1]
  return (
    <>
      <div className="activity__scene">
        <ParkScene
          eaten={food !== null && state.moment !== 'food' ? food : null}
          x={lensX(state.moment)}
          running={food !== null && state.moment === 'running'}
          warm={state.moment === 'tree'}
          label={food ? COPY.lens.sceneLabel(state.moment) : COPY.lens.notRun}
          treeLabel={COPY.fuel.tree}
          dimmed
        >
          {food && <LensBlocks moment={state.moment} food={food} words={COPY.lens} />}
        </ParkScene>
      </div>
      <div className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.lens.stopsLabel} className="choices">
            {MOMENT_ORDER.map((m) => (
              <ChunkyButton key={m} selected={state.moment === m} aria-pressed={state.moment === m} disabled={food === null} onClick={() => dispatch({ type: 'goMoment', moment: m })}>
                {MOMENT_LABEL[m]}
              </ChunkyButton>
            ))}
          </div>
          <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: food ? 'explain' : 'fuel' })}>
            {food ? COPY.lens.explain : COPY.lens.goFuel}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Explain({ state, dispatch, caption, isSettling }: StepProps & { caption: boolean; isSettling: () => boolean }) {
  const closed = state.chainRight && state.afterRight && state.completed
  const nearly = state.chainRight && state.afterRight && !state.completed
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.part}|${state.chain.food}|${state.chain.running.join()}|${state.chainChecked}|${state.afterRight}`)
  const onChain = state.part === 'chain' && !closed
  return (
    <>
      <div className="explain explain--fuel">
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
        ) : state.part === 'chain' ? (
          <ChainSpaces state={state} dispatch={dispatch} caption={caption} />
        ) : (
          <>
            {/* The question stays on screen while the guide's line changes to feedback. */}
            <p className="name__question">{COPY.explain.afterAsk}</p>
            <div role="group" aria-label={COPY.explain.answersLabel} className="fuel-answers">
              {AFTER_ORDER.map((a) => (
                <div key={a} className="tray__slot">
                  <button type="button" className="answer" disabled={state.afterRight} onClick={() => dispatch({ type: 'answerAfter', answer: a })}>
                    <span>{AFTER_LABEL[a]}</span>
                  </button>
                  {state.afterWrong === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
                </div>
              ))}
            </div>
            {nearly && <NearlyNote text={COPY.explain.nearly} />}
          </>
        )}
      </div>
      <div ref={bottom} className={`activity__bottom${onChain ? ' activity__bottom--tray' : ''}`}>
        {onChain && (
          <div role="group" aria-label={COPY.explain.tilesLabel} className="tray">
            {TILE_ORDER.map((t) => (
              <EnergyTile
                key={t}
                info={tileInfo(t)}
                caption={caption}
                disabled={state.chainRight || state.chain.food === t || state.chain.running.includes(t)}
                onClick={() => dispatch({ type: 'place', tile: t })}
              />
            ))}
          </div>
        )}
        <div className={onChain ? 'controls controls--check' : 'controls controls--end'}>
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.explain.backToLibrary}
            </ChunkyButton>
          ) : nearly ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'fuel' })}>
              {COPY.explain.goTry}
              <NextIcon />
            </ChunkyButton>
          ) : state.part === 'chain' && state.chainRight ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'nextPart' })}>
              {COPY.explain.next}
              <NextIcon />
            </ChunkyButton>
          ) : state.part === 'chain' ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'checkChain' })}>
              {SHARED.check}
            </ChunkyButton>
          ) : null}
        </div>
      </div>
    </>
  )
}

/** Two spaces joined by an arrow: the energy in the snack, and what it became while running. */
function ChainSpaces({ state, dispatch, caption }: StepProps & { caption: boolean }) {
  const foodId = useId()
  const runId = useId()
  const { chain, marked } = state
  const done = state.chainRight
  const mark = (s: SpaceId) => (marked?.space === s ? marked : null)
  const running = chain.running
  return (
    <div className="chain chain--two">
      <div className="chain__col" style={{ gridColumn: 1 }}>
        <p id={foodId} className="story__label">
          {SPACE_LABEL.food}
        </p>
        <div role="group" aria-labelledby={foodId}>
          <button
            type="button"
            className={`space${chain.food ? ' space--filled' : ''}${state.armed === 'food' ? ' space--armed' : ''}${mark('food') ? ' space--wrong' : ''}`}
            disabled={done}
            onClick={() => {
              if (chain.food) dispatch({ type: 'takeOutTile', space: 'food', tile: chain.food })
              dispatch({ type: 'arm', space: 'food' })
            }}
          >
            <span className="visually-hidden">{SPACE_LABEL.food}: </span>
            <span className="space__content">
              {chain.food ? <EnergyTile info={tileInfo(chain.food)} caption={caption} /> : COPY.explain.emptyFood}
              {mark('food') && <span className="mark mark--wrong">{COPY.explain.tryAnother}</span>}
              {done && (
                <span className="mark mark--right">
                  <TickIcon />
                </span>
              )}
            </span>
          </button>
        </div>
      </div>
      <div className="story__arrow chain__arrow" aria-hidden="true" style={{ gridColumn: 2 }}>
        <ArrowIcon />
      </div>
      <div className="chain__col" style={{ gridColumn: 3 }}>
        <p id={runId} className="story__label">
          {SPACE_LABEL.running}
        </p>
        <div role="group" aria-labelledby={runId} className={`end-space${running.length ? ' end-space--some' : ''}`}>
          {running.map((t: TileId) => (
            <button key={t} type="button" className={`placed${mark('running')?.tile === t ? ' placed--wrong' : ''}`} disabled={done} onClick={() => dispatch({ type: 'takeOutTile', space: 'running', tile: t })}>
              <EnergyTile info={tileInfo(t)} caption={caption} />
              {!done && <span className="visually-hidden">({COPY.explain.takeOutTile})</span>}
              {mark('running')?.tile === t && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
            </button>
          ))}
          {!done && running.length < RUNNING_MAX && (
            <button
              type="button"
              className={`space${running.length ? ' space--more' : ''}${state.armed === 'running' ? ' space--armed' : ''}${mark('running') && mark('running')?.tile === null ? ' space--wrong' : ''}`}
              onClick={() => dispatch({ type: 'arm', space: 'running' })}
            >
              <span className="space__content">{running.length ? COPY.explain.addAnother : COPY.explain.emptyRunning}</span>
              {mark('running')?.tile === null && <span className="mark mark--wrong">{COPY.explain.somethingMissing}</span>}
            </button>
          )}
          {!done && running.length >= RUNNING_MAX && <p className="end-space__full">{COPY.explain.full}</p>}
          {done && (
            <span className="mark mark--right">
              <TickIcon />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
