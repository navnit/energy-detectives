import { Badger } from './Badger'
import { ChunkyButton } from './ChunkyButton'
import { SpeakerIcon } from './icons'

interface GuideProps {
  text: string
  /** A second, quieter line. Used by the teacher's big question. */
  sub?: string
  /** Big text for reading from the back of a classroom. */
  large?: boolean
  badgerLabel: string
  hearLabel: string
  /** Reads the line aloud. Leave out when there is no voice to read with. */
  onHear?: () => void
}

/** The badger and what it says. New lines are announced to screen readers. */
export function Guide({ text, sub, large = false, badgerLabel, hearLabel, onHear }: GuideProps) {
  return (
    <div className={`guide${large ? ' guide--large' : ''}`}>
      <Badger label={badgerLabel} />
      <div className="guide__bubble">
        <span className="guide__tail" aria-hidden="true" />
        <div className="guide__words" aria-live="polite">
          <p className="guide__text">{text}</p>
          {sub && <p className="guide__sub">{sub}</p>}
        </div>
        {onHear && (
          <ChunkyButton size="icon" aria-label={hearLabel} onClick={onHear}>
            <SpeakerIcon />
          </ChunkyButton>
        )}
      </div>
    </div>
  )
}
