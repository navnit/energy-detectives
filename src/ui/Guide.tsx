import type { Ref } from 'react'
import { Badger } from './Badger'
import { ChunkyButton } from './ChunkyButton'
import { SpeakerIcon, StopIcon } from './icons'

interface GuideProps {
  text: string
  /** A second, quieter line. Used by the teacher's big question. */
  sub?: string
  /** Big text for reading from the back of a classroom. */
  large?: boolean
  /** Sits across the top of the screen with a smaller badger, as in Explain. */
  compact?: boolean
  /** Set the line in the title face: for the question itself, not for feedback. */
  strong?: boolean
  badgerLabel: string
  hearLabel: string
  /** Reads the line aloud. Leave out when there is no voice to read with. */
  onHear?: () => void
  /** While the line is being read, the same button stops it. */
  speaking?: boolean
  stopLabel?: string
  onStop?: () => void
  /** The line itself, so that focus can be moved to it when the screen changes. */
  wordsRef?: Ref<HTMLDivElement>
}

/** The badger and what it says. New lines are announced to screen readers. */
export function Guide({
  text,
  sub,
  large = false,
  compact = false,
  strong = false,
  badgerLabel,
  hearLabel,
  onHear,
  speaking = false,
  stopLabel,
  onStop,
  wordsRef,
}: GuideProps) {
  const classes = ['guide', large && 'guide--large', compact && 'guide--compact', strong && 'guide--strong']
    .filter(Boolean)
    .join(' ')
  return (
    <div className={classes}>
      {!large && <Badger label={badgerLabel} size={compact ? 72 : 104} />}
      <div className="guide__bubble">
        {!large && <span className="guide__tail" aria-hidden="true" />}
        <div className="guide__words" aria-live="polite" tabIndex={-1} ref={wordsRef}>
          <p className="guide__text">{text}</p>
          {sub && <p className="guide__sub">{sub}</p>}
        </div>
        {onHear &&
          (speaking && onStop ? (
            <ChunkyButton size="icon" variant="primary" aria-label={stopLabel} onClick={onStop}>
              <StopIcon />
            </ChunkyButton>
          ) : (
            <ChunkyButton size="icon" aria-label={hearLabel} onClick={onHear}>
              <SpeakerIcon />
            </ChunkyButton>
          ))}
      </div>
    </div>
  )
}
