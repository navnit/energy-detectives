import { useEffect, useRef, useState } from 'react'
import type { Saved } from '../lib/storage'
import { ChunkyButton } from '../ui/ChunkyButton'
import { Dialog } from '../ui/Dialog'
import { LockIcon } from '../ui/icons'
import type { VoiceInfo } from '../voice/voices'
import { LIBRARY } from './copy'

/** How long the button must be held, so a child's stray tap does not open the settings. */
export const HOLD_MS = 1500

/** The device settings an adult can change: how much help, reading aloud, and movement. */
export type Settings = Pick<Saved, 'support' | 'readAloud' | 'motion' | 'sounds'>

interface GrownUpsProps {
  settings: Settings
  onSettingsChange: (change: Partial<Settings>) => void
  voices: VoiceInfo[]
  /** The voice in use. */
  voice: string
  onVoiceChange: (voice: string) => void
  /** Clears the tries and the notebook for the next student. */
  onReset: () => void
}

interface ChoiceProps<T extends string> {
  label: string
  options: [value: T, label: string][]
  value: T
  onChange: (value: T) => void
  about?: string
  /** Takes the panel's full width, so its buttons fit on one line. */
  wide?: boolean
}

/** One setting: a heading, its options as buttons, and a line saying what the chosen one does. */
function Choice<T extends string>({ label, options, value, onChange, about, wide = false }: ChoiceProps<T>) {
  return (
    <section className={wide ? 'setting setting--wide' : 'setting'}>
      <h3>{label}</h3>
      <div role="group" aria-label={label} className="support">
        {options.map(([option, text]) => (
          <ChunkyButton key={option} selected={value === option} aria-pressed={value === option} onClick={() => onChange(option)}>
            {text}
          </ChunkyButton>
        ))}
      </div>
      {about && <p className="dialog__note">{about}</p>}
    </section>
  )
}

/** The press-and-hold button for adults, and the settings it opens. */
/**
 * Clearing a student's work, for a device that several students share.
 * It asks first, because it cannot be undone.
 */
function NewStudent({ onReset }: { onReset: () => void }) {
  const [stage, setStage] = useState<'idle' | 'asking' | 'done'>('idle')
  const copy = LIBRARY.grownUps
  return (
    <section className="setting">
      <h3>{copy.newStudent}</h3>
      {stage === 'asking' ? (
        <>
          <p className="dialog__ask">{copy.resetConfirm}</p>
          <div className="support">
            <ChunkyButton
              variant="primary"
              onClick={() => {
                onReset()
                setStage('done')
              }}
            >
              {copy.resetYes}
            </ChunkyButton>
            <ChunkyButton onClick={() => setStage('idle')}>{copy.resetNo}</ChunkyButton>
          </div>
        </>
      ) : (
        <>
          <ChunkyButton onClick={() => setStage('asking')}>{copy.reset}</ChunkyButton>
          <p className="dialog__note" aria-live="polite">
            {stage === 'done' ? copy.resetDone : copy.resetAbout}
          </p>
        </>
      )}
    </section>
  )
}

export function GrownUps({ settings, onSettingsChange, voices, voice, onVoiceChange, onReset }: GrownUpsProps) {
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
        <Dialog title={copy.title} closeLabel={copy.close} onClose={() => setOpen(false)} wide>
          <div className="settings">
            <Choice
              label={copy.support}
              options={[
                ['full', copy.full],
                ['reduced', copy.reduced],
              ]}
              value={settings.support}
              onChange={(support) => onSettingsChange({ support })}
              about={settings.support === 'full' ? copy.fullAbout : copy.reducedAbout}
            />
            <Choice
              label={copy.readAloud}
              options={[
                ['auto', copy.everyLine],
                ['ask', copy.whenAsked],
              ]}
              value={settings.readAloud}
              onChange={(readAloud) => onSettingsChange({ readAloud })}
              about={copy.readAloudAbout}
            />
            <Choice
              label={copy.motion}
              options={[
                ['full', copy.motionOn],
                ['calm', copy.motionCalm],
              ]}
              value={settings.motion}
              onChange={(motion) => onSettingsChange({ motion })}
              about={copy.motionAbout}
            />
            <Choice
              label={copy.sounds}
              options={[
                ['on', copy.soundsOn],
                ['off', copy.soundsOff],
              ]}
              value={settings.sounds}
              onChange={(sounds) => onSettingsChange({ sounds })}
              about={copy.soundsAbout}
            />
            {voices.length > 1 && (
              <Choice
                label={copy.voice}
                options={voices.map((v) => [v.id, v.label])}
                value={voice}
                onChange={onVoiceChange}
                about={voices.find((v) => v.id === voice)?.about}
              />
            )}
          </div>
          <div className="dialog__section settings">
            <section className="setting">
              <h3>{copy.teacherDemo}</h3>
              <ChunkyButton variant="primary" href="#/ramp/demo">
                {copy.demo}
              </ChunkyButton>
              <p className="dialog__note">{copy.demoAbout}</p>
            </section>
            <section className="setting">
              <h3>{copy.lessons}</h3>
              <ChunkyButton href="#/lessons">{copy.lessonsOpen}</ChunkyButton>
              <p className="dialog__note">{copy.lessonsAbout}</p>
            </section>
            <NewStudent onReset={onReset} />
          </div>
        </Dialog>
      )}
    </>
  )
}
