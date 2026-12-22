import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { speak, stopSpeaking, useSpeaking, useSpeechAvailable } from '../lib/speech'
import type { ReadAloud } from '../lib/storage'
import '../styles/activity.css'
import { ChunkyButton } from './ChunkyButton'
import { Dialog } from './Dialog'
import { Guide } from './Guide'
import { AgainIcon, BackIcon, LensIcon, NotebookIcon } from './icons'
import { SHARED } from './shared-copy'
import { StepPills } from './StepPills'

/**
 * The furniture every activity shares: the header with its steps, the guide's row and
 * voice, where focus goes when the screen changes, and the notebook's frame.
 * An activity supplies its own rules, pictures and controls.
 */

export interface GuideVoice {
  /** Reads the line. Undefined where there is no voice at all. */
  hear: (() => void) | undefined
  speaking: boolean
  stop: () => void
}

/**
 * Reads each new line aloud, unless this device is set to read only when asked.
 * The line can always be heard again, and stopped while it is being read.
 */
export function useGuideVoice(spoken: string, readAloud: ReadAloud): GuideVoice {
  const canSpeak = useSpeechAvailable()
  const speaking = useSpeaking()
  useEffect(() => {
    if (canSpeak && readAloud === 'auto') speak(spoken)
  }, [canSpeak, readAloud, spoken])
  useEffect(() => stopSpeaking, [])
  return { hear: canSpeak ? () => speak(spoken) : undefined, speaking, stop: stopSpeaking }
}

/**
 * Keeps keyboard and screen-reader users in place. Moving to another part of the activity
 * (`place`) puts focus on the guide's line; so does any change of screen (`screenKey`) that
 * removed the button that was pressed. `bump` is for changes that alter neither, such as
 * starting again from the notebook: in a real browser focus would otherwise be left on nothing.
 */
export function useFocusOnGuide(place: string, screenKey: string, bump = 0): RefObject<HTMLDivElement | null> {
  const words = useRef<HTMLDivElement>(null)
  const lastPlace = useRef(place)
  useEffect(() => {
    const moved = lastPlace.current !== place
    lastPlace.current = place
    const lost = document.activeElement === null || document.activeElement === document.body
    if (moved || lost) words.current?.focus({ preventScroll: true })
  }, [place, screenKey, bump])
  return words
}

/**
 * Tapping a tile can disable the very button that had focus (a tile once placed), and the
 * browser then drops focus to the page. Whenever `key` changes and focus was dropped, it moves
 * to the first button that can still be pressed in `area`, so a keyboard user stays in place.
 */
export function useFocusStaysIn(area: RefObject<HTMLElement | null>, key: string): void {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    // Chrome can still report the disabled button as focused at this point, and drop it later.
    const now = document.activeElement
    const dropped = now === null || now === document.body || (now instanceof HTMLButtonElement && now.disabled)
    if (!dropped) return
    area.current?.querySelector<HTMLElement>('button:not(:disabled), a[href]')?.focus()
  }, [area, key])
}

interface ActivityHeaderProps<S extends string> {
  title: string
  steps: { id: S; label: string; icon?: ReactNode }[]
  current: S
  done: S[]
  onGo: (step: S) => void
  onNotebook: () => void
}

/** Back to the library, the activity's name, its steps (all open, always), and the notebook. */
export function ActivityHeader<S extends string>({ title, steps, current, done, onGo, onNotebook }: ActivityHeaderProps<S>) {
  return (
    <header className="activity__header">
      <div className="activity__title">
        <a className="back" href="#/" aria-label={SHARED.back}>
          <BackIcon />
        </a>
        <h1>{title}</h1>
      </div>
      <StepPills label={SHARED.stepsLabel} steps={steps} current={current} done={done} onGo={onGo} />
      <ChunkyButton className="notebook-button" onClick={onNotebook}>
        <NotebookIcon />
        {SHARED.notebook}
      </ChunkyButton>
    </header>
  )
}

interface GuideRowProps {
  line: string
  sub?: string
  large?: boolean
  strong?: boolean
  voice: GuideVoice
  wordsRef: RefObject<HTMLDivElement | null>
}

/** The guide and its line: always straight under the header, the same on every step. */
export function GuideRow({ line, sub, large, strong, voice, wordsRef }: GuideRowProps) {
  return (
    <div className="activity__guide">
      <Guide
        wordsRef={wordsRef}
        text={line}
        sub={sub}
        large={large}
        compact
        strong={strong}
        badgerLabel={SHARED.guideAlt}
        hearLabel={SHARED.hearAgain}
        onHear={voice.hear}
        speaking={voice.speaking}
        stopLabel={SHARED.stopTalking}
        onStop={voice.stop}
      />
    </div>
  )
}

interface NotebookFrameProps {
  /** The activity's name, for the question asked before clearing. */
  activity: string
  /** Whether there is anything to clear. With nothing, "start again" is not offered. */
  somethingToClear: boolean
  onClose: () => void
  /** Clears this activity. Left out where there is nothing to keep, as in a demo. */
  onRestart?: () => void
  children: ReactNode
}

/** The detective notebook's frame: what the activity has to show, and "Start this activity again". */
export function NotebookFrame({ activity, somethingToClear, onClose, onRestart, children }: NotebookFrameProps) {
  const [asking, setAsking] = useState(false)
  return (
    <Dialog title={SHARED.notebookTitle} closeLabel={SHARED.close} onClose={onClose}>
      {children}
      {onRestart && somethingToClear && (
        <div className="dialog__section">
          {asking ? (
            // It cannot be undone, so it asks first.
            <>
              <p className="dialog__ask">{SHARED.restartConfirm(activity)}</p>
              <div className="support">
                <ChunkyButton variant="primary" onClick={onRestart}>
                  {SHARED.restartYes}
                </ChunkyButton>
                <ChunkyButton onClick={() => setAsking(false)}>{SHARED.restartNo}</ChunkyButton>
              </div>
            </>
          ) : (
            <ChunkyButton onClick={() => setAsking(true)}>{SHARED.restart}</ChunkyButton>
          )}
        </div>
      )}
    </Dialog>
  )
}

/**
 * Shown when every question is answered but the experiment itself has not been done: answering
 * alone does not close a case. Written where it can be read, not only said.
 */
export function NearlyNote({ text }: { text: string }) {
  return <p className="nearly">{text}</p>
}

/** Over a lens that shows energy as blocks: they are a way to think about it, not a measurement. */
export function LensModelNote() {
  return (
    <p className="lens-model">
      <LensIcon />
      {SHARED.lensModel}
    </p>
  )
}

interface ClosedButtonsProps {
  backLabel: string
  onPlayAgain: () => void
  /** True just after the screen changed: a double tap on the last answer must not press these. */
  isSettling: () => boolean
}

/** What a closed case offers: the same case again, or back to the library, which stays the main one. */
export function ClosedButtons({ backLabel, onPlayAgain, isSettling }: ClosedButtonsProps) {
  return (
    <>
      <ChunkyButton size="big" onClick={() => !isSettling() && onPlayAgain()}>
        <AgainIcon />
        {SHARED.playAgain}
      </ChunkyButton>
      <ChunkyButton size="big" variant="primary" href="#/" onClick={(e) => isSettling() && e.preventDefault()}>
        {backLabel}
      </ChunkyButton>
    </>
  )
}
