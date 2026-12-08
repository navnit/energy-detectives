import { useCallback, useEffect, useId, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { cleanAfter, loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { ArrowIcon, LensIcon, NextIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { SHARED } from '../ui/shared-copy'
import { tileInfo } from '../ui/tiles'
import { torchCues } from './sounds'
import { BATTERY_LABEL, COPY, GUESS_LABEL, MOMENT_LABEL, OFF_LABEL, SPACE_LABEL, STEP_LABEL, torchLine } from './copy'
import { BATTERY_FIT, BATTERY_ORDER, BULB_MAX, MOMENT_ORDER, OFF_ORDER, SPACE_ORDER, TILE_ORDER } from './model'
import type { Guess, SpaceId, TileId } from './model'
import { BATTERY_BOX, LensBlocks, TorchScene } from './Scene'
import { experimentDone, initialTorchState, torchReducer } from './state'
import type { Step, TorchAction, TorchState } from './state'
import './torch.css'

const STEPS: Step[] = ['shine', 'lens', 'explain']
const GUESSES: Guess[] = ['yes', 'no']
const over = (b: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h })

interface TorchActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 3, Experiment D: make a torch shine, follow the energy from the battery to the bulb, and explain it. */
export function TorchActivity({ startStep, saved: savedProp, onSave = saveSaved }: TorchActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(torchReducer, undefined, () => openOnStep(initialTorchState(opened.torch), torchReducer, STEPS, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.torch.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.moment, state.part, state.chainRight, state.offRight].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, torchReducer, torchCues)
  const dispatch = useCallback(
    (action: TorchAction) => {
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
      completed: state.completed || before.torch.completed,
      clean: cleanAfter({ cleanBefore: before.torch.clean, closedNow: state.completed, cleanNow: state.wrongChecks === 0 }),
    }
    if (JSON.stringify(progress) === JSON.stringify(before.torch)) return
    latest.current = { ...before, torch: progress }
    onSave(latest.current)
  }, [onSave, state.tried, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'torch')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  const line = torchLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, `${screenKey}|${state.inTorch ?? ''}|${state.chain.bulb.length}`, restarts)

  const doneSteps: Step[] = []
  if (experimentDone(state)) doneSteps.push('shine')
  if (completed) doneSteps.push('lens', 'explain')

  return (
    <div className={`activity activity--torch${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id], icon: id === 'lens' ? <LensIcon /> : undefined }))}
        current={state.step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={state.step === 'explain' && state.message === null} voice={voice} wordsRef={guideWords} />

      {state.step === 'shine' && <Shine state={state} dispatch={dispatch} />}
      {state.step === 'lens' && <Lens state={state} dispatch={dispatch} />}
      {state.step === 'explain' && <Explain state={state} dispatch={dispatch} caption={caption} isSettling={isSettling} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.tried.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="batteries">{COPY.notebook.tries}</h3>
          <ul aria-labelledby="batteries" className="tries__list">
            {BATTERY_ORDER.map((b) => (
              <li key={b} className={state.tried.includes(b) ? 'tries__done' : undefined}>
                {BATTERY_LABEL[b]}: {state.tried.includes(b) ? COPY.notebook.result[BATTERY_FIT[b]] : COPY.notebook.notYet}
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
  state: TorchState
  dispatch: (action: TorchAction) => void
}

function Shine({ state, dispatch }: StepProps) {
  const shining = state.on && state.inTorch === 'medium'
  const asking = state.inTorch !== null && state.guess === null && !state.on
  const allTried = experimentDone(state)
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.on}|${state.inTorch}|${state.guess}`)
  return (
    <>
      <div className="activity__scene">
        <TorchScene
          inTorch={state.inTorch}
          on={state.on}
          shining={shining}
          onTable={BATTERY_ORDER.filter((b) => b !== state.inTorch)}
          label={COPY.shine.sceneLabel(state.inTorch, state.on, shining)}
          parts={COPY.shine.parts}
        />
        <div role="group" aria-label={COPY.shine.batteriesLabel}>
          {BATTERY_ORDER.filter((b) => b !== state.inTorch).map((b) => (
            <button key={b} type="button" className={`thing${state.tried.includes(b) ? ' thing--found' : ''}`} style={over(BATTERY_BOX[b])} onClick={() => dispatch({ type: 'insert', battery: b })}>
              <span className="thing__label">
                {state.tried.includes(b) && <TickIcon />}
                {BATTERY_LABEL[b]}
              </span>
            </button>
          ))}
        </div>
        {asking && (
          <div className="guess-card" role="group" aria-label={COPY.shine.guessLabel}>
            <p className="guess-card__title">{COPY.shine.guessLabel}</p>
            <div className="guess-card__answers">
              {GUESSES.map((g) => (
                <ChunkyButton key={g} onClick={() => dispatch({ type: 'predict', guess: g })}>
                  {GUESS_LABEL[g]}
                </ChunkyButton>
              ))}
            </div>
          </div>
        )}
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--spread">
          <div className="controls">
            <ChunkyButton size="big" variant={allTried ? 'secondary' : 'primary'} className="torch-switch" disabled={!state.on && state.inTorch !== null && state.guess === null} onClick={() => dispatch({ type: 'switch' })}>
              {state.on ? COPY.shine.switchOff : COPY.shine.switchOn}
            </ChunkyButton>
            <ChunkyButton size="big" disabled={state.inTorch === null} onClick={() => dispatch({ type: 'takeOut' })}>
              {COPY.shine.takeOut}
            </ChunkyButton>
          </div>
          <ChunkyButton size="big" className="look-closer" variant={allTried ? 'primary' : 'secondary'} onClick={() => dispatch({ type: 'goStep', step: 'lens' })}>
            <LensIcon />
            {COPY.shine.lookCloser}
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Lens({ state, dispatch }: StepProps) {
  const working = state.lit
  const on = working && state.moment !== 'off'
  return (
    <>
      <div className="activity__scene">
        <TorchScene
          inTorch={working ? 'medium' : null}
          on={on}
          shining={on}
          onTable={[]}
          label={working ? COPY.lens.sceneLabel(state.moment) : COPY.lens.notLit}
          parts={COPY.shine.parts}
          dimmed
        >
          {working && <LensBlocks moment={state.moment} words={COPY.lens} />}
        </TorchScene>
      </div>
      <div className="activity__bottom">
        <div className="controls controls--spread">
          <div role="group" aria-label={COPY.lens.stopsLabel} className="choices">
            {MOMENT_ORDER.map((m) => (
              <ChunkyButton key={m} selected={state.moment === m} aria-pressed={state.moment === m} disabled={!working} onClick={() => dispatch({ type: 'goMoment', moment: m })}>
                {MOMENT_LABEL[m]}
              </ChunkyButton>
            ))}
          </div>
          <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: working ? 'explain' : 'shine' })}>
            {working ? COPY.lens.explain : COPY.lens.goShine}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

function Explain({ state, dispatch, caption, isSettling }: StepProps & { caption: boolean; isSettling: () => boolean }) {
  const closed = state.chainRight && state.offRight && state.completed
  const nearly = state.chainRight && state.offRight && !state.completed
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.part}|${state.chain.battery}|${state.chain.wire}|${state.chain.bulb.join()}|${state.chainChecked}|${state.offRight}`)
  return (
    <>
      <div className="explain explain--torch">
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
            <p className="name__question">{COPY.explain.offAsk}</p>
            <div role="group" aria-label={COPY.explain.answersLabel} className="torch-answers">
              {OFF_ORDER.map((a) => (
                <div key={a} className="tray__slot">
                  <button type="button" className="answer" disabled={state.offRight} onClick={() => dispatch({ type: 'answerOff', answer: a })}>
                    <span>{OFF_LABEL[a]}</span>
                  </button>
                  {state.offWrong === a && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
                </div>
              ))}
            </div>
            {nearly && <NearlyNote text={COPY.explain.nearly} />}
          </>
        )}
      </div>
      <div ref={bottom} className={`activity__bottom${state.part === 'chain' && !closed ? ' activity__bottom--tray' : ''}`}>
        {state.part === 'chain' && !closed && (
          <div role="group" aria-label={COPY.explain.tilesLabel} className="tray">
            {TILE_ORDER.map((t) => (
              <EnergyTile
                key={t}
                info={tileInfo(t)}
                caption={caption}
                disabled={state.chainRight || state.chain.battery === t || state.chain.wire === t || state.chain.bulb.includes(t)}
                onClick={() => dispatch({ type: 'place', tile: t })}
              />
            ))}
          </div>
        )}
        <div className={state.part === 'chain' && !closed ? 'controls controls--check' : 'controls controls--end'}>
          {closed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.explain.backToLibrary}
            </ChunkyButton>
          ) : nearly ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'shine' })}>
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

/** The chain: three spaces in a row, joined by arrows. The bulb's space takes up to two tiles. */
function ChainSpaces({ state, dispatch, caption }: StepProps & { caption: boolean }) {
  const ids = { battery: useId(), wire: useId(), bulb: useId() }
  const { chain, marked } = state
  const done = state.chainRight
  const markFor = (s: SpaceId) => (marked?.space === s ? marked : null)
  return (
    <div className="chain">
      {SPACE_ORDER.map((s, i) => (
        <div key={s} className="chain__col" style={{ gridColumn: i * 2 + 1 }}>
          <p id={ids[s]} className="story__label">
            {SPACE_LABEL[s]}
          </p>
          {s !== 'bulb' ? (
            <div role="group" aria-labelledby={ids[s]}>
              <button
                type="button"
                className={`space${chain[s] ? ' space--filled' : ''}${state.armed === s ? ' space--armed' : ''}${markFor(s) ? ' space--wrong' : ''}`}
                disabled={done}
                onClick={() => {
                  const tile = chain[s]
                  if (tile) dispatch({ type: 'takeOutTile', space: s, tile })
                  dispatch({ type: 'arm', space: s })
                }}
              >
                <span className="visually-hidden">{SPACE_LABEL[s]}: </span>
                <span className="space__content">
                  {chain[s] ? <EnergyTile info={tileInfo(chain[s] as TileId)} caption={caption} /> : COPY.explain.emptySpace}
                  {markFor(s) && <span className="mark mark--wrong">{COPY.explain.tryAnother}</span>}
                  {done && (
                    <span className="mark mark--right">
                      <TickIcon />
                    </span>
                  )}
                </span>
              </button>
            </div>
          ) : (
            <div role="group" aria-labelledby={ids.bulb} className={`end-space${chain.bulb.length ? ' end-space--some' : ''}`}>
              {chain.bulb.map((t) => (
                <button key={t} type="button" className={`placed${markFor('bulb')?.tile === t ? ' placed--wrong' : ''}`} disabled={done} onClick={() => dispatch({ type: 'takeOutTile', space: 'bulb', tile: t })}>
                  <EnergyTile info={tileInfo(t)} caption={caption} />
                  {!done && <span className="visually-hidden">({COPY.explain.takeOutTile})</span>}
                  {markFor('bulb')?.tile === t && <span className="mark mark--wrong">{COPY.explain.notThis}</span>}
                </button>
              ))}
              {!done && chain.bulb.length < BULB_MAX && (
                <button
                  type="button"
                  className={`space${chain.bulb.length ? ' space--more' : ''}${state.armed === 'bulb' ? ' space--armed' : ''}${markFor('bulb') && markFor('bulb')?.tile === null ? ' space--wrong' : ''}`}
                  onClick={() => dispatch({ type: 'arm', space: 'bulb' })}
                >
                  <span className="space__content">{chain.bulb.length ? COPY.explain.addAnother : COPY.explain.emptyBulb}</span>
                  {markFor('bulb')?.tile === null && <span className="mark mark--wrong">{COPY.explain.somethingMissing}</span>}
                </button>
              )}
              {!done && chain.bulb.length >= BULB_MAX && <p className="end-space__full">{COPY.explain.full}</p>}
              {done && (
                <span className="mark mark--right">
                  <TickIcon />
                </span>
              )}
            </div>
          )}
        </div>
      ))}
      <div className="story__arrow chain__arrow" aria-hidden="true" style={{ gridColumn: 2 }}>
        <ArrowIcon />
      </div>
      <div className="story__arrow chain__arrow" aria-hidden="true" style={{ gridColumn: 4 }}>
        <ArrowIcon />
      </div>
    </div>
  )
}
