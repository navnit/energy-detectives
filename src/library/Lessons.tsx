import { STEP_LABEL as CAR } from '../car/copy'
import { STEP_LABEL as CHAIN } from '../chain/copy'
import { STEP_LABEL as EVIDENCE } from '../evidence/copy'
import { STEP_LABEL as FOLLOW } from '../follow/copy'
import { STEP_LABEL as FUEL } from '../fuel/copy'
import { STEP_LABEL as LAUNCHER } from '../launcher/copy'
import { ACTIVITY_STEPS, stepHref } from '../lib/route'
import type { ActivityScreen } from '../lib/route'
import { STEP_LABEL as RAMP } from '../ramp/copy'
import { STEP_LABEL as SCAN } from '../scan/copy'
import { STEP_LABEL as SHIFT } from '../shift/copy'
import { STEP_LABEL as SORT } from '../sort/copy'
import '../styles/activity.css'
import { STEP_LABEL as TORCH } from '../torch/copy'
import { STEP_LABEL as TOKENS } from '../tokens/copy'
import { STEP_LABEL as TOWN } from '../town/copy'
import { STEP_LABEL as FESTIVAL } from '../festival/copy'
import { BackIcon } from '../ui/icons'
import { STEP_LABEL as WINDUP } from '../windup/copy'
import { ACTIVITIES, LESSONS } from './copy'
import './library.css'

/** Each activity's step names, as its own header shows them. */
const LABELS: Record<ActivityScreen, Record<string, string>> = {
  evidence: EVIDENCE,
  kitchen: EVIDENCE,
  scan: SCAN,
  sort: SORT,
  ramp: RAMP,
  launcher: LAUNCHER,
  windup: WINDUP,
  torch: TORCH,
  fuel: FUEL,
  follow: FOLLOW,
  shift: SHIFT,
  chain: CHAIN,
  car: CAR,
  tokens: TOKENS,
  town: TOWN,
  festival: FESTIVAL,
}

const isScreen = (id: string): id is ActivityScreen => Object.hasOwn(ACTIVITY_STEPS, id)
const ROWS = ACTIVITIES.filter((a) => a.href && isScreen(a.id))

/**
 * For grown-ups planning a lesson: every step of every activity, each a link that opens the
 * activity on that step. Reached from the Grown-ups panel, never from anything a child taps.
 */
export function Lessons() {
  return (
    <div className="library lessons">
      <header className="library__header">
        <a className="back" href="#/" aria-label={LESSONS.back}>
          <BackIcon />
        </a>
        <h1>{LESSONS.title}</h1>
      </header>
      <main className="lessons__body">
        <p className="lessons__about">{LESSONS.about}</p>
        <div className="lessons__rows">
          {ROWS.map((a, i) => {
            const screen = a.id as ActivityScreen
            const firstOfLevel = i === 0 || ROWS[i - 1].level !== a.level
            return (
              <div className="lessons__row" key={a.id}>
                <p className="lessons__name">
                  {firstOfLevel && <span className="lessons__level">{LESSONS.level(a.level)}</span>}
                  <span className="lessons__title" id={`lessons-${a.id}`}>
                    {a.title}
                  </span>
                </p>
                <ul className="lessons__steps" aria-labelledby={`lessons-${a.id}`}>
                  {ACTIVITY_STEPS[screen].map((step) => (
                    <li key={step}>
                      <a className="pill pill--done" href={stepHref(screen, step)}>
                        {LABELS[screen][step]}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
