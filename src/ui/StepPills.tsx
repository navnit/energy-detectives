import type { ReactNode } from 'react'

interface StepPillsProps<S extends string> {
  label: string
  steps: { id: S; label: string; icon?: ReactNode }[]
  current: S
  /** Steps the child has already worked in. They read darker than untouched ones. */
  done?: S[]
  onGo: (step: S) => void
}

/** The row of steps. Every step can be opened at any time: nothing is locked. */
export function StepPills<S extends string>({ label, steps, current, done = [], onGo }: StepPillsProps<S>) {
  return (
    <ol className="pills" aria-label={label}>
      {steps.map((step) => (
        <li key={step.id}>
          <button
            type="button"
            className={`pill${done.includes(step.id) ? ' pill--done' : ''}`}
            aria-current={step.id === current ? 'step' : undefined}
            onClick={() => onGo(step.id)}
          >
            {step.icon}
            {step.label}
          </button>
        </li>
      ))}
    </ol>
  )
}
