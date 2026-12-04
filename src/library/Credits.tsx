import { BackIcon } from '../ui/icons'
import { CREDITS } from './copy'
import './library.css'

/** Who and what made the game: the maker, the fonts (whose licence asks for credit), the voices and the tools. */
export function Credits() {
  return (
    <div className="library credits">
      <header className="library__header">
        <a className="back" href="#/" aria-label={CREDITS.back}>
          <BackIcon />
        </a>
        <h1>{CREDITS.title}</h1>
      </header>
      <main className="credits__body">
        <p className="credits__maker">{CREDITS.madeBy}</p>
        <div className="credits__sections">
          {CREDITS.sections.map((section) => (
            <section key={section.heading} className="credits__section">
              <h2>{section.heading}</h2>
              {section.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
