import { rampStatus } from '../lib/storage'
import type { RampStatus, Saved } from '../lib/storage'
import type { VoiceInfo } from '../voice/voices'
import { LEVELS, LEVEL_3_ACTIVITIES, LIBRARY, STATUS_LABEL } from './copy'
import { GrownUps } from './GrownUps'
import type { Settings } from './GrownUps'
import './library.css'
import { ActivityPicture } from './pictures'

/** The one level that has anything in it so far. */
const BUILT_LEVEL = 3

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
}

function Status({ status }: { status: RampStatus }) {
  return (
    <span className={`status status--${status}`}>
      <span className="status__mark" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

/**
 * The front page. Only what can be opened looks tappable: the level that is built
 * and its one activity. Everything still to come is listed quietly, so a child is
 * not drawn to tap things that do nothing.
 */
export function Library({
  saved,
  onSettingsChange,
  voices = [],
  voice = '',
  onVoiceChange = () => {},
  onReset = () => {},
}: LibraryProps) {
  const level = LEVELS.find((l) => l.number === BUILT_LEVEL)!
  const status = rampStatus(saved)
  const open = LEVEL_3_ACTIVITIES.filter((a) => a.href)
  const soon = LEVEL_3_ACTIVITIES.filter((a) => !a.href)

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
            {LEVELS.map((l) => (
              <li key={l.number} className="level" aria-current={l.number === BUILT_LEVEL ? 'true' : undefined}>
                <span className="level__number">{l.number}</span>
                <span className="level__title">{l.title}</span>
                {l.number !== BUILT_LEVEL && <span className="level__soon">{LIBRARY.soon}</span>}
              </li>
            ))}
          </ol>
          <p className="levels__note">{LIBRARY.levelsNote}</p>
        </nav>

        <main className="library__main">
          <p className="library__place">{LIBRARY.level(level)}</p>
          <h2>{level.title}</h2>
          {level.about && <p className="library__about">{level.about}</p>}

          <div className="library__activities">
            <ul className="cards" aria-label={LIBRARY.activitiesLabel}>
              {open.map((activity) => (
                <li key={activity.id}>
                  <a className="card card--open" href={activity.href}>
                    {status !== 'alone' && <span className="card__next">{LIBRARY.tryNext}</span>}
                    <span className="card__picture">
                      <ActivityPicture id={activity.id} />
                    </span>
                    <span className="card__title">{activity.title}</span>
                    <span className="card__about">{activity.about}</span>
                    <Status status={status} />
                  </a>
                </li>
              ))}
            </ul>
            <section className="soon">
              <h3 id="soon-heading">{LIBRARY.comingSoon}</h3>
              <ul aria-labelledby="soon-heading">
                {soon.map((activity) => (
                  <li key={activity.id}>{activity.title}</li>
                ))}
              </ul>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}
