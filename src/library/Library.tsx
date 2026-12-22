import { useState } from 'react'
import { activityStatus } from '../lib/storage'
import type { ActivityStatus, Saved } from '../lib/storage'
import type { VoiceInfo } from '../voice/voices'
import { ACTIVITIES, CREDITS, LEVELS, LIBRARY, STATUS_LABEL } from './copy'
import { GrownUps } from './GrownUps'
import type { Settings } from './GrownUps'
import './library.css'
import { ActivityPicture } from './pictures'

interface LibraryProps {
  saved: Saved
  /** Called with the setting that was changed: support, reading aloud or movement. */
  onSettingsChange: (change: Partial<Settings>) => void
  /** The recorded voices to choose from, the one in use, and what to do when another is picked. */
  voices?: VoiceInfo[]
  voice?: string
  onVoiceChange?: (voice: string) => void
  /** Clears the tries and the notebook for the next student on this device. */
  onReset?: () => void
  /** The level to open on, such as the one the child just came back from. */
  level?: number
}

function Status({ status }: { status: ActivityStatus }) {
  return (
    <span className={`status status--${status}`}>
      <span className="status__mark" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

const BUILT = ACTIVITIES.filter((a) => a.href && a.saved)
const BUILT_LEVELS = [...new Set(BUILT.map((a) => a.level))]

/**
 * The front page. Only what can be opened looks tappable: the levels that are built
 * and their activities. Everything still to come is listed quietly, so a child is
 * not drawn to tap things that do nothing.
 */
export function Library({
  saved,
  onSettingsChange,
  voices = [],
  voice = '',
  onVoiceChange = () => {},
  onReset = () => {},
  level: openOn,
}: LibraryProps) {
  // The one activity to try next: the first, in the recommended order, not finished. A slip does not
  // send a child back while there is something new; once all are finished, those still being practised.
  const next = BUILT.find((a) => !saved[a.saved!].completed) ?? BUILT.find((a) => activityStatus(saved, a.saved!) !== 'alone')
  const [levelNumber, setLevelNumber] = useState(openOn ?? next?.level ?? BUILT_LEVELS[0])
  const level = LEVELS.find((l) => l.number === levelNumber)!
  const here = ACTIVITIES.filter((a) => a.level === levelNumber)
  const open = here.filter((a) => a.href && a.saved)
  const soon = here.filter((a) => !a.href)

  return (
    <div className="library">
      <header className="library__header">
        <h1>{LIBRARY.title}</h1>
        <p className="library__tab">{LIBRARY.heading}</p>
        <GrownUps
          settings={saved}
          onSettingsChange={onSettingsChange}
          voices={voices}
          voice={voice}
          onVoiceChange={onVoiceChange}
          onReset={onReset}
        />
      </header>

      <div className="library__body">
        <nav className="levels">
          <ol aria-label={LIBRARY.levelsLabel}>
            {LEVELS.map((l) => {
              const inside = (
                <>
                  <span className="level__number">{l.number}</span>
                  <span className="level__title">{l.title}</span>
                </>
              )
              return (
                <li key={l.number}>
                  {BUILT_LEVELS.includes(l.number) ? (
                    <button
                      type="button"
                      className="level level--open"
                      aria-current={l.number === levelNumber ? 'true' : undefined}
                      onClick={() => setLevelNumber(l.number)}
                    >
                      {inside}
                    </button>
                  ) : (
                    <span className="level">
                      {inside}
                      <span className="level__soon">{LIBRARY.soon}</span>
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
          {/* Only while a level still has nothing in it: once all are built, it would not be true. */}
          {LEVELS.some((l) => !BUILT_LEVELS.includes(l.number)) && <p className="levels__note">{LIBRARY.levelsNote}</p>}
          <a className="library__credits" href="#/credits">
            {CREDITS.link}
          </a>
        </nav>

        <main className="library__main">
          <p className="library__place">{LIBRARY.level(level)}</p>
          <h2>{level.title}</h2>
          {level.about && <p className="library__about">{level.about}</p>}

          {/* Three or more open activities do not fit side by side: smaller cards in rows of three, with what is still to come below. */}
          <div className={`library__activities${open.length > 2 ? ' library__activities--many' : ''}`}>
            <ul className="cards" aria-label={LIBRARY.activitiesLabel}>
              {open.map((activity) => {
                const status = activityStatus(saved, activity.saved!)
                return (
                  <li key={activity.id}>
                    <a className="card card--open" href={activity.href}>
                      {activity === next && <span className="card__next">{LIBRARY.tryNext}</span>}
                      <span className="card__picture">
                        <ActivityPicture id={activity.id} />
                      </span>
                      <span className="card__title">{activity.title}</span>
                      <span className="card__about">{activity.about}</span>
                      <Status status={status} />
                    </a>
                  </li>
                )
              })}
            </ul>
            {soon.length > 0 && (
              <section className="soon">
                <h3 id="soon-heading">{LIBRARY.comingSoon}</h3>
                <ul aria-labelledby="soon-heading">
                  {soon.map((activity) => (
                    <li key={activity.id}>{activity.title}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
