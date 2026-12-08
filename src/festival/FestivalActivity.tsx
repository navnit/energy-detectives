import { Fragment, useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ACTIVITIES } from '../library/copy'
import { cleanAfter, loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { Dialog } from '../ui/Dialog'
import { EnergyTile } from '../ui/EnergyTile'
import { ArrowIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { openOnStep } from '../ui/openOnStep'
import { useSettling } from '../ui/settle'
import { SHARED } from '../ui/shared-copy'
import { tileInfo } from '../ui/tiles'
import { useClock } from '../ui/useClock'
import { useSoundCues } from '../ui/useSoundCues'
import { COPY, FINDINGS, STATION_NAME, STEP_LABEL, festivalLine } from './copy'
import { STATION, STATION_ORDER, STEP_ORDER } from './model'
import type { Station } from './model'
import { GREEN_AT, GREEN_SCALE } from './layout'
import { FestivalGreen, SourceIcon, StationPicture } from './Scene'
import { FESTIVAL_SECONDS, TRY_SECONDS, festivalCues } from './sounds'
import { festivalReducer, initialFestivalState } from './state'
import type { FestivalAction, FestivalState } from './state'
import './festival.css'

interface FestivalActivityProps {
  /** The step a link asked to open on, as in `#/festival/music`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** Level 8, the last challenge: get the festival's lights, music and ride ready, then start it. */
export function FestivalActivity({ startStep, saved: savedProp, onSave = saveSaved }: FestivalActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(festivalReducer, undefined, () => openOnStep(initialFestivalState(opened.festival), festivalReducer, STEP_ORDER, startStep))
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const [awardOpen, setAwardOpen] = useState(false)

  const screenKey = [state.step, state.running, state.playing, state.ran.length, state.outputsRight.length, state.ready.length, state.completed].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, festivalReducer, festivalCues)
  const dispatch = useCallback(
    (action: FestivalAction) => {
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
      ready: state.ready,
      completed: state.completed || before.festival.completed,
      clean: cleanAfter({ cleanBefore: before.festival.clean, closedNow: state.completed && !opened.festival.completed, cleanNow: state.wrongChecks === 0 }),
    }
    if (JSON.stringify(progress) === JSON.stringify(before.festival)) return
    latest.current = { ...before, festival: progress }
    onSave(latest.current)
  }, [onSave, opened.festival.completed, state.ready, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'festival')
    onSave(latest.current)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setAwardOpen(false)
    setRestarts((n) => n + 1)
  }

  // The end of a run is not a tap, so it is never held back.
  const onTryEnd = useCallback(() => rawDispatch({ type: 'tryEnded' }), [])
  const onFestivalEnd = useCallback(() => {
    rawDispatch({ type: 'startEnded' })
    // The title comes as the festival ends.
    setAwardOpen(true)
  }, [])
  const tryT = useClock(TRY_SECONDS, state.running, onTryEnd)
  const playT = useClock(FESTIVAL_SECONDS, state.playing, onFestivalEnd)

  const line = festivalLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(state.step, screenKey, restarts)

  return (
    <div className={`activity activity--festival${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={[...state.ready, ...(state.completed ? (['festival'] as const) : [])]}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={false} voice={voice} wordsRef={guideWords} />

      {state.step === 'festival' ? (
        <Festival state={state} dispatch={dispatch} t={playT} isSettling={isSettling} onAward={() => setAwardOpen(true)} />
      ) : (
        <StationStep state={state} dispatch={dispatch} station={state.step} t={tryT} />
      )}

      {awardOpen && state.completed && <Award saved={opened} onClose={() => setAwardOpen(false)} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.ready.length > 0 || state.completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="stations">{COPY.notebook.stations}</h3>
          <ul aria-labelledby="stations" className="tries__list">
            {STATION_ORDER.map((s) => (
              <li key={s} className={state.ready.includes(s) ? 'tries__done' : undefined}>
                {STATION_NAME[s]}: {state.ready.includes(s) ? COPY.notebook.readyNow : COPY.notebook.notYet}
              </li>
            ))}
          </ul>
          {state.completed && (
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
  state: FestivalState
  dispatch: (action: FestivalAction) => void
}

/** One station: choose a source and try it, pick everything that comes out, then choose the chain. */
function StationStep({ state, dispatch, station, t }: StepProps & { station: Station; t: number }) {
  const info = STATION[station]
  const ran = state.ran.includes(station)
  const outRight = state.outputsRight.includes(station)
  const ready = state.ready.includes(station)
  const on = ran || state.running
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${station}|${state.running}|${ran}|${outRight}|${ready}`)
  return (
    <>
      <div className="activity__scene festival-station">
        <div className="festival-station__job">
          <div className="festival-card">
            <p className="festival-card__count">{COPY.station.count(station)}</p>
            <p className="festival-card__problem">{COPY.station.problem(station)}</p>
          </div>
          <StationPicture id={station} on={on} t={ran ? 1 : Math.min(t / TRY_SECONDS, 1)} found={outRight} source={on ? state.source : null} label={COPY.station.scene(station, on)} />
        </div>
        <div className="festival-station__choices">
          <div className="festival-row">
            <p className="festival-row__label" id="festival-sources">
              {COPY.station.sourcesLabel}
            </p>
            <div role="group" aria-labelledby="festival-sources" className="festival-row__options">
              {info.sources.map((s) => {
                const chosen = state.source === s
                return (
                  <span key={s} className="festival-slot">
                    <ChunkyButton selected={chosen} aria-pressed={chosen} disabled={state.running || ran} className="festival-source" onClick={() => dispatch({ type: 'pickSource', source: s })}>
                      {chosen && <TickIcon />}
                      <SourceIcon id={s} />
                      {COPY.station.source[s]}
                    </ChunkyButton>
                    {state.wrongSource === s && <span className="mark mark--wrong">{COPY.station.notThis}</span>}
                  </span>
                )
              })}
            </div>
          </div>
          {/* What comes out is asked only once the child has seen it run. */}
          {ran && (
            <div className="festival-row">
              <p className="festival-row__label" id="festival-outputs">
                {COPY.station.outputsLabel}
              </p>
              <div role="group" aria-labelledby="festival-outputs" className="festival-row__options festival-tiles">
                {info.offered.map((f) => (
                  <span key={f} className="festival-slot">
                    <EnergyTile info={tileInfo(f)} caption={false} selected={state.picked.includes(f)} disabled={outRight} onClick={() => dispatch({ type: 'toggleTile', form: f })} />
                    {state.wrongTile === f && <span className="mark mark--wrong">{COPY.station.notThis}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}
          {outRight && (
            <div className="festival-row">
              <p className="festival-row__label" id="festival-chains">
                {COPY.station.chainsLabel}
              </p>
              <div role="group" aria-labelledby="festival-chains" className="festival-chains">
                {info.chains.map((c, i) => {
                  const right = ready && c.kind === 'right'
                  return (
                    <span key={c.forms.join()} className="festival-slot">
                      <button
                        type="button"
                        className={`festival-chain${right ? ' festival-chain--right' : ''}`}
                        disabled={ready}
                        aria-label={c.forms.map((f) => tileInfo(f).name).join(SHARED.then)}
                        onClick={() => dispatch({ type: 'pickChain', index: i })}
                      >
                        {right && <TickIcon />}
                        {c.forms.map((f, k) => (
                          <Fragment key={k}>
                            {k > 0 && (
                              <span className="festival-chain__arrow" aria-hidden="true">
                                <ArrowIcon />
                              </span>
                            )}
                            <span className={`festival-chip festival-chip--${tileInfo(f).kind}`} style={{ '--chip': tileInfo(f).colour } as CSSProperties}>
                              {tileInfo(f).name.replace(' potential', '')}
                            </span>
                          </Fragment>
                        ))}
                      </button>
                      {state.wrongChain === i && <span className="mark mark--wrong">{COPY.station.notThis}</span>}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end festival-controls">
          <ChunkyButton size="big" className="festival-try" variant={!ran ? 'primary' : 'secondary'} disabled={state.running || ran || state.source === null} onClick={() => dispatch({ type: 'tryIt' })}>
            <PlayIcon />
            {COPY.station.tryIt}
          </ChunkyButton>
          <ChunkyButton size="big" className="festival-check" variant={ran && !outRight ? 'primary' : 'secondary'} disabled={!ran || outRight || state.picked.length === 0} onClick={() => dispatch({ type: 'checkOutputs' })}>
            {COPY.station.check}
          </ChunkyButton>
          <ChunkyButton size="big" className="festival-next" variant={ready ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'next' })}>
            {COPY.station.next}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

/** The whole green. Each station opens its step; once all are ready, the festival can start. */
function Festival({ state, dispatch, t, isSettling, onAward }: StepProps & { t: number; isSettling: () => boolean; onAward: () => void }) {
  const allReady = state.ready.length === STATION_ORDER.length
  const firstLeft = STATION_ORDER.find((s) => !state.ready.includes(s))
  const playT = state.playing ? Math.min(t / FESTIVAL_SECONDS, 1) : 1
  const states = Object.fromEntries(
    STATION_ORDER.map((s) => [s, { on: state.ready.includes(s), t: state.playing ? playT : 1, found: state.ready.includes(s), source: state.ready.includes(s) ? STATION[s].source : null }]),
  ) as Record<Station, { on: boolean; t: number; found: boolean; source: FestivalState['source'] }>
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.playing}|${state.completed}`)
  return (
    <>
      <div className="activity__scene">
        <FestivalGreen states={states} label={COPY.festival.scene(state.ready.length)} />
        <div role="group" aria-label={COPY.festival.stationsLabel}>
          {STATION_ORDER.map((s) => {
            const ready = state.ready.includes(s)
            return (
              <button
                key={s}
                type="button"
                className={`festival-spot${ready ? ' festival-spot--ready' : ''}`}
                style={{ left: GREEN_AT[s].x, top: GREEN_AT[s].y, width: 220 * GREEN_SCALE, height: 170 * GREEN_SCALE } as CSSProperties}
                aria-label={`${STATION_NAME[s]}, ${ready ? COPY.festival.readyMark : COPY.festival.notReadyMark}`}
                disabled={state.playing}
                onClick={() => dispatch({ type: 'goStep', step: s })}
              >
                <span className="festival-spot__name">
                  {ready && <TickIcon />}
                  {STATION_NAME[s]}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <div className="controls controls--end festival-controls">
          {state.completed && (
            <ChunkyButton size="big" disabled={state.playing} onClick={onAward}>
              {COPY.festival.found}
            </ChunkyButton>
          )}
          {allReady ? (
            <ChunkyButton size="big" variant={state.completed ? 'secondary' : 'primary'} disabled={state.playing} onClick={() => dispatch({ type: 'start' })}>
              <PlayIcon />
              {COPY.festival.start}
            </ChunkyButton>
          ) : (
            firstLeft && (
              <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: firstLeft })}>
                {COPY.festival.goTo(firstLeft)}
                <NextIcon />
              </ChunkyButton>
            )
          )}
          {state.completed && (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.backToLibrary}
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}

/** The title, and what the child found out in each level. A level with a case closed gets a tick. */
function Award({ saved, onClose }: { saved: Saved; onClose: () => void }) {
  const closedIn = (level: number) =>
    level === 8 || ACTIVITIES.some((a) => a.level === level && a.saved && (saved[a.saved] as { completed: boolean }).completed)
  return (
    <Dialog title={COPY.award.title} closeLabel={COPY.award.close} onClose={onClose} wide>
      <p className="award__intro">{COPY.award.intro}</p>
      <ol className="award__list">
        {FINDINGS.map((f) => (
          <li key={f.level} className="award__item">
            <span className="award__level">
              {closedIn(f.level) && (
                <span className="award__tick" aria-label={COPY.award.closedHere} role="img">
                  <TickIcon />
                </span>
              )}
              {COPY.award.level(f.level)}: {f.title}
            </span>
            <span className="award__finding">{f.finding}</span>
          </li>
        ))}
      </ol>
    </Dialog>
  )
}
