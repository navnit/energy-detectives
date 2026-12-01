import type { Support } from '../lib/storage'
import { LockIcon } from '../ui/icons'
import { COPY } from './copy'

interface TeacherBarProps {
  support: Support
  hold: boolean
  onSupport: (support: Support) => void
  onHold: (hold: boolean) => void
  onReset: () => void
  /** Stops the voice. Left out when there is no voice. */
  onSkip?: () => void
}

/** The dark bar a teacher sees in demo mode, for running the activity in front of a class. */
export function TeacherBar({ support, hold, onSupport, onHold, onReset, onSkip }: TeacherBarProps) {
  const t = COPY.teacher
  return (
    <section className="teacher on-dark" aria-label={t.demo}>
      <p className="teacher__title">
        <strong>{t.demo}</strong> <span>{t.nothingSaved}</span>
      </p>
      <div className="teacher__controls">
        <div role="group" aria-label={t.support} className="teacher__support">
          <span>{t.support}</span>
          <div className="teacher__switch">
            {(['full', 'reduced'] as Support[]).map((option) => (
              <button key={option} type="button" aria-pressed={support === option} onClick={() => onSupport(option)}>
                {option === 'full' ? t.full : t.reduced}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className={`teacher__button${hold ? ' teacher__button--on' : ''}`}
          onClick={() => onHold(!hold)}
        >
          <LockIcon size={20} />
          {hold ? t.releaseHold : t.holdAtPredict}
        </button>
        <button type="button" className="teacher__button" onClick={onReset}>
          {t.reset}
        </button>
        {onSkip && (
          <button type="button" className="teacher__button" onClick={onSkip}>
            {t.skipTalking}
          </button>
        )}
        <a className="teacher__button" href="#/">
          {t.exit}
        </a>
      </div>
    </section>
  )
}
