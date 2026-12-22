import { useCallback, useEffect, useId, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { saveSaved } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, ClosedButtons, GuideRow, NearlyNote, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { useCaseRecord } from '../ui/useCaseRecord'
import { openOnStep } from '../ui/openOnStep'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import { AgainIcon, ArrowIcon, BulbIcon, NextIcon, TickIcon } from '../ui/icons'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { SHARED } from '../ui/shared-copy'
import { tileInfo } from '../ui/tiles'
import { scanCues } from './sounds'
import { APPLIANCE_LABEL, COPY, FORM_SAID, ROUND_LABEL, STEP_LABEL, THING_LABEL, THING_NOTE, scanLine } from './copy'
import { APPLIANCE_ORDER, FORM_ORDER, OUT_MAX, ROUND_FORM, ROUND_ORDER, THING_FORM, formsMet } from './model'
import type { Form, ThingId } from './model'
import './scan.css'
import { AppliancePicture, RoomScene, RoundPicture, THING_ACROSS, THING_BOX, WaterZoom } from './Scenes'
import type { Box } from './Scenes'
import { caseClosed, initialScanState, scanReducer } from './state'
import type { ScanAction, Step } from './state'

const STEPS: Step[] = ['scan', 'name', 'all']

/** Places a tappable area over a thing in the picture. Scene units are stage pixels. */
const over = (box: Box): CSSProperties => ({ left: box.x, top: box.y, width: box.w, height: box.h })

/** Where the lens card sits: above the thing, kept inside the picture. */
function cardAt(box: Box): CSSProperties {
  const width = 232
  const left = Math.min(Math.max(box.x + box.w / 2 - width / 2, 12), 1024 - width - 12)
  return { left, top: Math.max(box.y - 132, 8), width }
}

/** The six forms as a row: a tile once met, an empty outline until then. */
function FormsMet({ met, current }: { met: Form[]; current: Form | null }) {
  return (
    <div className="forms-met">
      <p className="collection__count">{COPY.scan.met(met.length)}</p>
      <ul className="forms-met__row" aria-hidden="true">
        {FORM_ORDER.map((form) => (
          <li key={form} className={form === current ? 'forms-met__now' : undefined}>
            {met.includes(form) ? <EnergyTile info={tileInfo(form)} caption={false} /> : <span className="forms-met__blank" />}
          </li>
        ))}
      </ul>
    </div>
  )
}

interface ScanActivityProps {
  /** The step a link asked to open on, as in `#/chain/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 2: scan things with the lens to meet six forms, name them on new pictures, then find several in one thing. */
export function ScanActivity({ startStep, saved: savedProp, onSave = saveSaved }: ScanActivityProps) {
  const { opened, start, completedBefore, replaying, goNumber, keep, clear, playAgain } = useCaseRecord('scan', savedProp, onSave, { step: startStep, steps: STEPS })
  const [state, rawDispatch] = useReducer(scanReducer, undefined, () => openOnStep(initialScanState(start), scanReducer, STEPS, startStep))
  const [notebookOpen, setNotebookOpen] = useState(false)
  const [jiggleRun, setJiggleRun] = useState(0)
  const completed = state.completed || completedBefore
  const calm = opened.motion === 'calm'
  const caption = opened.support === 'full'

  const screenKey = [state.step, state.active, state.round, state.named.length, state.appliance, state.checked].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, scanReducer, scanCues)
  const dispatch = useCallback(
    (action: ScanAction) => {
      if (isSettling()) return
      cue(action)
      rawDispatch(action)
    },
    [isSettling, cue],
  )

  useEffect(() => {
    keep({ scanned: state.scanned, named: state.named, solved: state.solved }, { closed: state.completed, slipped: state.usedClue || state.wrongChecks > 0 })
  }, [keep, state.scanned, state.named, state.solved, state.completed, state.usedClue, state.wrongChecks])

  const restart = () => {
    clear()
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
  }

  // A closed case again from its first step. What was finished stays saved.
  const startAgain = () => {
    playAgain()
    rawDispatch({ type: 'reset' })
  }

  const line = scanLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, goNumber)

  const { step, active, scanned } = state
  const met = formsMet(scanned)
  // Two things store chemical energy, so the step is done once every form is met.
  const allScanned = met.length === FORM_ORDER.length
  const allNamed = state.named.length === ROUND_ORDER.length
  const doneSteps: Step[] = []
  if (allScanned) doneSteps.push('scan')
  if (allNamed) doneSteps.push('name')
  if (completed) doneSteps.push('all')

  return (
    <div className={`activity activity--scan${calm ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEPS.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={step}
        done={doneSteps}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={step === 'all' && state.message === null} voice={voice} wordsRef={guideWords} />

      {step === 'scan' && (
        <>
          <div className="activity__scene">
            <RoomScene
              scanned={scanned}
              label={COPY.scan.sceneLabel}
              zoom={active === 'water' ? <WaterZoom key={jiggleRun} label={COPY.scan.zoomLabel} /> : undefined}
            />
            <div role="group" aria-label={COPY.scan.thingsLabel}>
              {THING_ACROSS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`thing${scanned.includes(id) ? ' thing--found' : ''}`}
                  style={over(THING_BOX[id])}
                  aria-pressed={active === id}
                  onClick={() => dispatch({ type: 'scan', thing: id })}
                >
                  <span className="thing__label">
                    {scanned.includes(id) && <TickIcon />}
                    {THING_LABEL[id]}
                    {scanned.includes(id) && <span className="visually-hidden">{COPY.scan.scannedMark}</span>}
                  </span>
                </button>
              ))}
            </div>
            {active && active !== 'water' && <ScanCard thing={active} caption={caption} />}
            {active === 'water' && (
              <>
                <ScanCard thing="water" caption={caption} at={{ left: 470, top: 40, width: 232 }} />
                {!calm && (
                  <ChunkyButton className="jiggle-again" onClick={() => setJiggleRun((n) => n + 1)}>
                    <AgainIcon />
                    {COPY.scan.jiggleAgain}
                  </ChunkyButton>
                )}
              </>
            )}
          </div>
          <div className="activity__bottom">
            <div className="controls controls--spread">
              <FormsMet met={met} current={active ? THING_FORM[active] : null} />
              {allScanned && (
                <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'name' })}>
                  {COPY.scan.next}
                  <NextIcon />
                </ChunkyButton>
              )}
            </div>
          </div>
        </>
      )}

      {step === 'name' && <NameIt state={state} dispatch={dispatch} caption={caption} />}

      {step === 'all' && (
        <FindAll onPlayAgain={startAgain} state={state} dispatch={dispatch} caption={caption} support={opened.support} isSettling={isSettling} />
      )}

      {notebookOpen && (
        <NotebookFrame
          activity={COPY.title}
          somethingToClear={scanned.length + state.named.length + state.solved.length > 0 || completed || replaying}
          onClose={() => setNotebookOpen(false)}
          onRestart={restart}
        >
          <h3 id="forms-met">{COPY.notebook.forms}</h3>
          <ul aria-labelledby="forms-met" className="tries__list">
            {FORM_ORDER.map((form) => {
              const where = scanned.filter((t) => THING_FORM[t] === form).map((t) => THING_LABEL[t].toLowerCase())
              const name = FORM_SAID[form][0].toUpperCase() + FORM_SAID[form].slice(1)
              return (
                <li key={form} className={where.length > 0 ? 'tries__done' : undefined}>
                  {name}: {where.length > 0 ? where.join(', ') : COPY.notebook.notYet}
                </li>
              )
            })}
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

/** What the lens shows over a scanned thing: its energy's tile and a short note. */
function ScanCard({ thing, caption, at }: { thing: ThingId; caption: boolean; at?: CSSProperties }) {
  return (
    <div className="scan-card" data-testid="scan-card" style={at ?? cardAt(THING_BOX[thing])}>
      <EnergyTile info={tileInfo(THING_FORM[thing])} caption={caption} />
      <p className="scan-card__note">{THING_NOTE[thing]}</p>
    </div>
  )
}

interface StepProps {
  state: ReturnType<typeof initialScanState>
  dispatch: (action: ScanAction) => void
  caption: boolean
}

/** Step 2: one picture at a time; the child picks the tile for what it shows. */
function NameIt({ state, dispatch, caption }: StepProps) {
  const round = ROUND_ORDER[state.round]
  const named = state.named.includes(round)
  const last = state.round === ROUND_ORDER.length - 1
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.round}|${named}`)
  return (
    <>
      <div className="explain explain--name">
        <p className="name__count">{COPY.name.picture(state.round + 1)}</p>
        {/* The question stays on screen while the guide's line changes to feedback. */}
        <p className="name__question">{COPY.name.question(round)}</p>
        <div className="name__frame">
          <RoundPicture round={round} named={named} label={ROUND_LABEL[round]} />
          {named && (
            <span className="mark mark--right name__tick" data-testid="right-mark">
              <TickIcon />
            </span>
          )}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom activity__bottom--tray">
        <div role="group" aria-label={COPY.name.tilesLabel} className="tray">
          {FORM_ORDER.map((form) => (
            <div key={form} className="tray__slot">
              <EnergyTile
                info={tileInfo(form)}
                caption={caption}
                selected={named && form === ROUND_FORM[round]}
                disabled={named}
                onClick={() => dispatch({ type: 'pick', form })}
              />
              {state.wrongPick === form && <span className="mark mark--wrong">{COPY.name.notThis}</span>}
            </div>
          ))}
        </div>
        <div className="controls controls--check">
          {last ? (
            <ChunkyButton size="big" variant="primary" disabled={!named} onClick={() => dispatch({ type: 'goStep', step: 'all' })}>
              {COPY.name.next}
              <NextIcon />
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" disabled={!named} onClick={() => dispatch({ type: 'nextRound' })}>
              {COPY.name.nextPicture}
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}

/** Step 3: a working thing. One tile for what goes in, up to three for what comes out. */
function FindAll({
  state,
  dispatch,
  caption,
  support,
  onPlayAgain,
  isSettling,
}: StepProps & { support: 'full' | 'reduced'; onPlayAgain: () => void; isSettling: () => boolean }) {
  const { appliance, placed, marked } = state
  const solvedHere = state.solved.includes(appliance)
  const allSolved = state.solved.length === APPLIANCE_ORDER.length
  const closed = caseClosed(state.named, state.solved)
  const showClue = !solvedHere && (support === 'full' || state.wrongChecks > 0)
  const inLabel = useId()
  const outLabel = useId()
  const full = placed.out.length >= OUT_MAX
  const wrongIn = marked?.slot === 'in'
  const wrongOut = marked?.slot === 'out' ? marked.form : null
  const missingOut = marked?.slot === 'out' && marked.form === null

  // Taking a tile out removes the button that had focus: hand focus to where a new tile would go.
  const addRef = useRef<HTMLButtonElement>(null)
  const [tookOut, setTookOut] = useState(0)
  useEffect(() => {
    if (tookOut > 0) addRef.current?.focus()
  }, [tookOut])

  // Where a tapped tile goes, as the reducer decides it; tiles with nowhere to go are not offered.
  const target = state.armed ?? marked?.slot ?? (placed.in === null ? 'in' : 'out')
  const nowhere = target === 'out' && full && wrongOut === null
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${appliance}|${placed.in}|${placed.out.join()}|${state.checked}`)

  return (
    <>
      <div className="explain">
        <div className="find-all">
          <div className="find-all__picture">
            <p className="story__label">{APPLIANCE_LABEL[appliance]}</p>
            <AppliancePicture key={appliance} appliance={appliance} solved={solvedHere} label={COPY.all.ask(appliance)} parts={{ plug: COPY.all.plug, wire: COPY.all.wire }} />
          </div>
          <div className="find-all__side">
            {/* The question stays on screen while the guide's line changes to feedback. */}
            {!allSolved && <p className="name__question">{COPY.all.question}</p>}
            <div className="find-all__spaces">
              <div className="find-all__col">
                <p id={inLabel} className="story__label">
                  {COPY.all.goesIn}
                </p>
                <div role="group" aria-labelledby={inLabel}>
                  <button
                    type="button"
                    className={`space${placed.in ? ' space--filled' : ''}${state.armed === 'in' ? ' space--armed' : ''}${wrongIn ? ' space--wrong' : ''}`}
                    disabled={solvedHere}
                    onClick={() => {
                      if (placed.in) dispatch({ type: 'takeOut', slot: 'in', form: placed.in })
                      dispatch({ type: 'arm', slot: 'in' })
                    }}
                  >
                    <span className="visually-hidden">{COPY.all.goesIn}: </span>
                    <span className="space__content">
                      {placed.in ? <EnergyTile info={tileInfo(placed.in)} caption={caption} /> : COPY.all.emptyIn}
                      {wrongIn && <span className="mark mark--wrong">{COPY.all.tryAnother}</span>}
                      {solvedHere && (
                        <span className="mark mark--right">
                          <TickIcon />
                        </span>
                      )}
                    </span>
                  </button>
                </div>
              </div>
              <div className="story__arrow find-all__arrow" aria-hidden="true">
                <ArrowIcon />
              </div>
              <div className="find-all__col">
                <p id={outLabel} className="story__label">
                  {COPY.all.comesOut}
                </p>
                <div role="group" aria-labelledby={outLabel} className={`end-space${placed.out.length ? ' end-space--some' : ''}`}>
                  {placed.out.map((form) => (
                    <button
                      key={form}
                      type="button"
                      className={`placed${wrongOut === form ? ' placed--wrong' : ''}`}
                      disabled={solvedHere}
                      onClick={() => {
                        dispatch({ type: 'takeOut', slot: 'out', form })
                        setTookOut((n) => n + 1)
                      }}
                    >
                      <EnergyTile info={tileInfo(form)} caption={caption} />
                      {!solvedHere && <span className="visually-hidden">({COPY.all.takeOut})</span>}
                      {wrongOut === form && <span className="mark mark--wrong">{COPY.all.notThis}</span>}
                    </button>
                  ))}
                  {!solvedHere && !full && (
                    <button
                      ref={addRef}
                      type="button"
                      className={`space${placed.out.length ? ' space--more' : ''}${state.armed === 'out' ? ' space--armed' : ''}${missingOut ? ' space--wrong' : ''}`}
                      onClick={() => dispatch({ type: 'arm', slot: 'out' })}
                    >
                      <span className="space__content">{placed.out.length ? COPY.all.addAnother : COPY.all.emptyOut}</span>
                      {missingOut && <span className="mark mark--wrong">{COPY.all.somethingMissing}</span>}
                    </button>
                  )}
                  {!solvedHere && full && <p className="end-space__full">{COPY.all.outFull}</p>}
                  {solvedHere && (
                    <span className="mark mark--right">
                      <TickIcon />
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          {closed ? (
            <div className="done find-all__done" data-testid="done">
              <span className="done__stamp" aria-hidden="true">
                <TickIcon />
              </span>
              <div>
                <p className="done__title">{COPY.all.doneTitle}</p>
                <p className="done__found">{COPY.all.doneFound}</p>
              </div>
            </div>
          ) : (
            allSolved && <NearlyNote text={COPY.all.nameFirst} />
          )}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom activity__bottom--tray">
        <div role="group" aria-label={COPY.all.tilesLabel} className="tray">
          {FORM_ORDER.map((form) => (
            <EnergyTile
              key={form}
              info={tileInfo(form)}
              caption={caption}
              disabled={solvedHere || placed.in === form || placed.out.includes(form) || nowhere}
              onClick={() => dispatch({ type: 'place', form })}
            />
          ))}
        </div>
        <div className="controls controls--check">
          {showClue && (
            <ChunkyButton onClick={() => dispatch({ type: 'clue' })}>
              <BulbIcon />
              {SHARED.clue}
            </ChunkyButton>
          )}
          {closed ? (
            <ClosedButtons backLabel={COPY.all.backToLibrary} onPlayAgain={onPlayAgain} isSettling={isSettling} />
          ) : allSolved ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'name' })}>
              {COPY.all.goName}
              <NextIcon />
            </ChunkyButton>
          ) : solvedHere ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'nextThing' })}>
              {COPY.all.next}
              <NextIcon />
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'check' })}>
              {SHARED.check}
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}
