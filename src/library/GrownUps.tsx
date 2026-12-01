import { useEffect, useRef, useState } from 'react'
import type { Support } from '../lib/storage'
import { ChunkyButton } from '../ui/ChunkyButton'
import { Dialog } from '../ui/Dialog'
import { LockIcon } from '../ui/icons'
import type { VoiceInfo } from '../voice/voices'
import { LIBRARY } from './copy'

/** How long the button must be held, so a child's stray tap does not open the settings. */
export const HOLD_MS = 1500

interface GrownUpsProps {
  support: Support
  onSupportChange: (support: Support) => void
  voices: VoiceInfo[]
  /** The voice in use. */
  voice: string
  onVoiceChange: (voice: string) => void
}

/** The press-and-hold button for adults, and the settings it opens. */
export function GrownUps({ support, onSupportChange, voices, voice, onVoiceChange }: GrownUpsProps) {
  const [open, setOpen] = useState(false)
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const copy = LIBRARY.grownUps

  const cancel = () => {
    clearTimeout(timer.current)
    timer.current = undefined
    setHolding(false)
  }
  const begin = () => {
    if (timer.current !== undefined) return
    setHolding(true)
    timer.current = setTimeout(() => {
      cancel()
      setOpen(true)
    }, HOLD_MS)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  const isHoldKey = (key: string) => key === 'Enter' || key === ' '

  return (
    <>
      <button
        type="button"
        className={`grownups${holding ? ' grownups--holding' : ''}`}
        aria-label={copy.buttonLabel}
        onPointerDown={begin}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => isHoldKey(e.key) && !e.repeat && begin()}
        onKeyUp={(e) => isHoldKey(e.key) && cancel()}
        onBlur={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="grownups__fill" aria-hidden="true" />
        <LockIcon size={20} />
        <strong>{copy.button[0]}</strong>
        <span className="grownups__hint">· {copy.button[1]}</span>
      </button>

      {open && (
        <Dialog title={copy.title} closeLabel={copy.close} onClose={() => setOpen(false)}>
          <h3>{copy.support}</h3>
          <div role="group" aria-label={copy.support} className="support">
            {(['full', 'reduced'] as Support[]).map((option) => (
              <ChunkyButton
                key={option}
                selected={support === option}
                aria-pressed={support === option}
                onClick={() => onSupportChange(option)}
              >
                {option === 'full' ? copy.full : copy.reduced}
              </ChunkyButton>
            ))}
          </div>
          <p className="dialog__note">{support === 'full' ? copy.fullAbout : copy.reducedAbout}</p>
          {voices.length > 1 && (
            <>
              <h3>{copy.voice}</h3>
              <div role="group" aria-label={copy.voice} className="support">
                {voices.map((option) => (
                  <ChunkyButton
                    key={option.id}
                    selected={voice === option.id}
                    aria-pressed={voice === option.id}
                    onClick={() => onVoiceChange(option.id)}
                  >
                    {option.label}
                  </ChunkyButton>
                ))}
              </div>
              <p className="dialog__note">{voices.find((v) => v.id === voice)?.about}</p>
            </>
          )}
          <div className="dialog__section">
            <ChunkyButton variant="primary" href="#/ramp/demo">
              {copy.demo}
            </ChunkyButton>
            <p className="dialog__note">{copy.demoAbout}</p>
          </div>
        </Dialog>
      )}
    </>
  )
}
