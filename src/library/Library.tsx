import { useState } from 'react'
import { rampStatus } from '../lib/storage'
import type { RampStatus, Saved } from '../lib/storage'
import type { VoiceInfo } from '../voice/voices'
import { LEVELS, LEVEL_3_ACTIVITIES, LIBRARY, STATUS_LABEL } from './copy'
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
}

function Status({ status }: { status: RampStatus }) {
  return (
    <span className={`status status--${status}`}>
      <span className="status__mark" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

/** The front page: every level and activity, with nothing locked. */
export function Library({ saved, onSettingsChange, voices = [], voice = '', onVoiceChange = () => {} }: LibraryProps) {
  const [levelNumber, setLevelNumber] = useState(3)
  const level = LEVELS.find((l) => l.number === levelNumber)!
  const status = rampStatus(saved)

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
        />
      </header>

      <div className="library__body">
        <nav className="levels">
          <ol aria-label={LIBRARY.levelsLabel}>
            {LEVELS.map((l) => (
              <li key={l.number}>
                <button
                  type="button"
                  className="level"
                  aria-current={l.number === levelNumber ? 'true' : undefined}
                  onClick={() => setLevelNumber(l.number)}
                >
                  <span className="level__number">{l.number}</span>
                  <span>{l.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="levels__note">{LIBRARY.levelsNote}</p>
        </nav>

        <main className="library__main">
          <p className="library__place">{LIBRARY.level(level)}</p>
          <h2>{level.title}</h2>
          {level.about && <p className="library__about">{level.about}</p>}

          {level.number === 3 ? (
            <ul className="cards" aria-label={LIBRARY.activitiesLabel}>
              {LEVEL_3_ACTIVITIES.map((activity) => {
                const body = (
                  <>
                    <span className="card__picture">
                      <ActivityPicture id={activity.id} />
                    </span>
                    <span className="card__title">{activity.title}</span>
                    <span className="card__about">{activity.about}</span>
                  </>
                )
                return (
                  <li key={activity.id}>
                    {activity.href ? (
                      <a className="card card--open" href={activity.href}>
                        {status !== 'alone' && <span className="card__next">{LIBRARY.tryNext}</span>}
                        {body}
                        <Status status={status} />
                      </a>
                    ) : (
                      <div className="card card--soon">
                        {body}
                        <span className="status status--soon">{LIBRARY.comingSoon}</span>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="library__soon">{LIBRARY.comingSoon}</p>
          )}
        </main>
      </div>
    </div>
  )
}
