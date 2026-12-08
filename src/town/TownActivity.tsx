import { SHARED } from '../ui/shared-copy'
import { Fragment, useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { loadSaved, saveSaved, withoutActivityProgress } from '../lib/storage'
import type { Saved } from '../lib/storage'
import { ActivityHeader, GuideRow, NotebookFrame, useFocusOnGuide, useFocusStaysIn, useGuideVoice } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { ArrowIcon, NextIcon, PlayIcon, TickIcon } from '../ui/icons'
import { openOnStep } from '../ui/openOnStep'
import { useSettling } from '../ui/settle'
import { useSoundCues } from '../ui/useSoundCues'
import { tileInfo } from '../ui/tiles'
import { useClock } from '../ui/useClock'
import { townCues } from './sounds'
import { COPY, JOB_NAME, STEP_LABEL, townLine } from './copy'
import { JOB, JOB_ORDER, STEP_ORDER, chainOptions, jobOf, outcome } from './model'
import type { JobId, SourceId } from './model'
import { MAP_AT } from './layout'
import { ChoiceIcon, JobPicture, TownMap } from './Scene'
import { initialTownState, townReducer } from './state'
import type { TownAction, TownState } from './state'
import './town.css'

interface TownActivityProps {
  /** The step a link asked to open on, as in `#/town/fix`. Left out, the usual start. */
  startStep?: string
  saved?: Saved
  onSave?: (saved: Saved) => void
}

/** How long a pair that works takes to bring its place to life. */
const TRY_SECONDS = 1.8

/** Level 8: seven jobs around Spark Town. Choose a source and a device, try them, and read the energy chain. */
export function TownActivity({ startStep, saved: savedProp, onSave = saveSaved }: TownActivityProps) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [state, rawDispatch] = useReducer(townReducer, undefined, () => openOnStep(initialTownState(opened.town), townReducer, STEP_ORDER, startStep))
  const [completedBefore, setCompletedBefore] = useState(opened.town.completed)
  const [restarts, setRestarts] = useState(0)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const completed = state.completed || completedBefore

  const screenKey = [state.step, state.job, state.running, Boolean(state.working[state.job]), state.chained.length].join('|')
  const isSettling = useSettling(screenKey)
  // Sounds come from what a tap does, worked out by the same rules, so an ignored tap is silent.
  const cue = useSoundCues(state, townReducer, townCues)
  const dispatch = useCallback(
    (action: TownAction) => {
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
      fixed: state.chained,
      completed: state.completed || before.town.completed,
      clean: state.completed && !completedBefore ? state.wrongChecks === 0 : before.town.clean,
    }
    if (JSON.stringify(progress) === JSON.stringify(before.town)) return
    latest.current = { ...before, town: progress }
    onSave(latest.current)
  }, [onSave, completedBefore, state.chained, state.completed, state.wrongChecks])

  const restart = () => {
    latest.current = withoutActivityProgress(latest.current, 'town')
    onSave(latest.current)
    setCompletedBefore(false)
    rawDispatch({ type: 'reset' })
    setNotebookOpen(false)
    setRestarts((n) => n + 1)
  }

  // The end of a try is not a tap, so it is never held back.
  const onEnd = useCallback(() => rawDispatch({ type: 'tryEnded' }), [])
  const t = useClock(TRY_SECONDS, state.running, onEnd)

  const line = townLine(state)
  const voice = useGuideVoice(line, opened.readAloud)
  const guideWords = useFocusOnGuide(`${state.step}|${state.job}`, screenKey, restarts)
  const doneJobs = JOB_ORDER.filter((j) => state.chained.some((k) => jobOf(k) === j))

  return (
    <div className={`activity activity--town${opened.motion === 'calm' ? ' activity--calm' : ''}`}>
      <ActivityHeader
        title={COPY.title}
        steps={STEP_ORDER.map((id) => ({ id, label: STEP_LABEL[id] }))}
        current={state.step}
        done={completed ? STEP_ORDER : doneJobs.length > 0 ? ['town'] : []}
        onGo={(next) => dispatch({ type: 'goStep', step: next })}
        onNotebook={() => setNotebookOpen(true)}
      />
      <GuideRow line={line} strong={false} voice={voice} wordsRef={guideWords} />

      {state.step === 'town' ? <Town dispatch={dispatch} doneJobs={doneJobs} sources={Object.fromEntries(state.chained.map((k) => k.split(':'))) as Partial<Record<JobId, SourceId>>} completed={completed} isSettling={isSettling} /> : <Fix state={state} dispatch={dispatch} t={t} />}

      {notebookOpen && (
        <NotebookFrame activity={COPY.title} somethingToClear={state.chained.length > 0 || completed} onClose={() => setNotebookOpen(false)} onRestart={restart}>
          <h3 id="jobs">{COPY.notebook.jobs}</h3>
          <ul aria-labelledby="jobs" className="tries__list">
            {JOB_ORDER.map((j) => {
              const key = state.chained.find((k) => jobOf(k) === j)
              return (
                <li key={j} className={key ? 'tries__done' : undefined}>
                  {JOB_NAME[j]}: {key ? COPY.fix.source[key.split(':')[1] as keyof typeof COPY.fix.source] : COPY.notebook.notYet}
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

interface StepProps {
  state: TownState
  dispatch: (action: TownAction) => void
}

/** Step 1: the map. Every place is a button that opens its job; places that work are drawn working. */
function Town({ dispatch, doneJobs, sources, completed, isSettling }: Omit<StepProps, 'state'> & { sources: Partial<Record<JobId, SourceId>>; doneJobs: JobId[]; completed: boolean; isSettling: () => boolean }) {
  const allDone = doneJobs.length === JOB_ORDER.length
  return (
    <>
      <div className="activity__scene">
        <TownMap working={doneJobs} label={COPY.town.scene(doneJobs.length)} sources={sources} />
        <div role="group" aria-label={COPY.town.spotsLabel}>
          {JOB_ORDER.map((j) => {
            const done = doneJobs.includes(j)
            return (
              <button
                key={j}
                type="button"
                className={`town-spot${done ? ' town-spot--done' : ''}`}
                style={{ left: MAP_AT[j].x, top: MAP_AT[j].y } as CSSProperties}
                aria-label={`${JOB_NAME[j]}, ${done ? COPY.town.fixed : COPY.town.needsHelp}`}
                onClick={() => dispatch({ type: 'openJob', job: j })}
              >
                <span className="town-spot__name">
                  {done && <TickIcon />}
                  {JOB_NAME[j]}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="activity__bottom">
        <div className="controls controls--end town-controls">
          {allDone && completed ? (
            <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
              {COPY.backToLibrary}
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'goStep', step: 'fix' })}>
              {COPY.town.nextJob}
              <NextIcon />
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}

/** Step 2: one job. Choose an energy source and a device, try them, then choose the energy chain. */
function Fix({ state, dispatch, t }: StepProps & { t: number }) {
  const job = JOB[state.job]
  const key = state.working[state.job]
  const chained = key ? state.chained.includes(key) : false
  const willWork = state.source !== null && state.device !== null && outcome(state.job, state.source, state.device).works
  // While a pair that works is tried, the place comes to life; once it works it stays working.
  const working = Boolean(key) || (state.running && willWork)
  const shownT = key ? 1 : state.running ? Math.min(t / TRY_SECONDS, 1) : 1
  const wrong = state.lastTry && !state.lastTry.works ? state.lastTry.wrong : null
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${state.job}|${state.running}|${Boolean(key)}|${chained}`)
  return (
    <>
      <div className="activity__scene town-fix">
        <div className="town-fix__job">
          <div className="town-card">
            <p className="town-card__count">{COPY.fix.count(JOB_ORDER.indexOf(state.job) + 1)}</p>
            <p className="town-card__problem">{COPY.fix.problem(state.job)}</p>
          </div>
          <JobPicture id={state.job} working={working} t={shownT} label={COPY.fix.scene(state.job, working)} source={key ? (key.split(':')[1] as typeof state.source) : state.source} />
        </div>
        <div className="town-fix__choices">
          <ChoiceRow
            label={COPY.fix.sourcesLabel}
            options={job.sources.map((s) => ({ id: s, name: COPY.fix.source[s], chosen: state.source === s, wrong: wrong === 'source' && state.source === s }))}
            disabled={state.running || Boolean(key)}
            onPick={(id) => dispatch({ type: 'pickSource', source: id as typeof job.sources[number] })}
          />
          <ChoiceRow
            label={COPY.fix.devicesLabel}
            options={job.devices.map((d) => ({ id: d, name: COPY.fix.device[d], chosen: state.device === d, wrong: wrong === 'device' && state.device === d }))}
            disabled={state.running || Boolean(key)}
            onPick={(id) => dispatch({ type: 'pickDevice', device: id as typeof job.devices[number] })}
          />
          {/* The chain question appears only once the job works: it asks how it worked. */}
          {key && (
            <div className="town-chains">
              <p className="town-row__label" id="town-chains">
                {COPY.fix.chainQuestion}
              </p>
              <div role="group" aria-labelledby="town-chains" className="town-chains__list">
                {chainOptions(key).map((o, i) => {
                  const picked = state.wrongChain === i
                  const right = chained && o.right
                  return (
                    <span key={o.forms.join() + i} className="tray__slot">
                      <button
                        type="button"
                        className={`town-chain${right ? ' town-chain--right' : ''}`}
                        disabled={chained}
                        aria-label={o.forms.map((f) => tileInfo(f).name).join(SHARED.then)}
                        onClick={() => dispatch({ type: 'pickChain', index: i })}
                      >
                        {right && <TickIcon />}
                        {o.forms.map((f, k) => (
                          <Fragment key={k}>
                            {k > 0 && (
                              <span className="town-chain__arrow" aria-hidden="true">
                                <ArrowIcon />
                              </span>
                            )}
                            <span className={`town-chip town-chip--${tileInfo(f).kind}`} style={{ '--chip': tileInfo(f).colour } as CSSProperties}>
                              {tileInfo(f).name.replace(' potential', '')}
                            </span>
                          </Fragment>
                        ))}
                      </button>
                      {picked && <span className="mark mark--wrong">{COPY.fix.notThis}</span>}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <div ref={bottom} className="activity__bottom">
        <ChunkyButton onClick={() => dispatch({ type: 'goStep', step: 'town' })} disabled={state.running}>
          {COPY.fix.backToTown}
        </ChunkyButton>
        <div className="controls controls--end town-controls">
          <ChunkyButton size="big" className="town-try" variant={key ? 'secondary' : 'primary'} disabled={state.running || Boolean(key) || state.source === null || state.device === null} onClick={() => dispatch({ type: 'tryIt' })}>
            <PlayIcon />
            {COPY.fix.tryIt}
          </ChunkyButton>
          <ChunkyButton size="big" className="town-next" variant={chained ? 'primary' : 'secondary'} disabled={state.running} onClick={() => dispatch({ type: 'nextJob' })}>
            {COPY.town.nextJob}
            <NextIcon />
          </ChunkyButton>
        </div>
      </div>
    </>
  )
}

interface Option {
  id: string
  name: string
  chosen: boolean
  wrong: boolean
}

/** A labelled row of choices, each with a small picture. A wrong one is marked where it is. */
function ChoiceRow({ label, options, disabled, onPick }: { label: string; options: Option[]; disabled: boolean; onPick: (id: string) => void }) {
  const id = `town-row-${label.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <div className="town-row">
      <p className="town-row__label" id={id}>
        {label}
      </p>
      <div role="group" aria-labelledby={id} className="town-row__options">
        {options.map((o) => (
          <span key={o.id} className="tray__slot">
            <ChunkyButton selected={o.chosen} aria-pressed={o.chosen} disabled={disabled} className={o.chosen ? 'town-chosen' : undefined} onClick={() => onPick(o.id)}>
              {o.chosen && <TickIcon />}
              <ChoiceIcon id={o.id as Parameters<typeof ChoiceIcon>[0]['id']} />
              {o.name}
            </ChunkyButton>
            {o.wrong && <span className="mark mark--wrong">{COPY.fix.notThis}</span>}
          </span>
        ))}
      </div>
    </div>
  )
}
