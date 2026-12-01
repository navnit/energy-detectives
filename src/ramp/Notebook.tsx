import { useEffect, useId, useRef } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { CloseIcon } from '../ui/icons'
import { COPY, START_LABEL, tryOutcome } from './copy'
import { START_ORDER } from './model'
import type { StartId } from './model'

interface NotebookProps {
  tested: StartId[]
  /** The energy story is written in only once the child has worked it out. */
  completed: boolean
  onClose: () => void
}

/** The detective notebook: what has been tried and, once explained, what was found. */
export function Notebook({ tested, completed, onClose }: NotebookProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  const tries = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    // showModal traps focus and makes Escape close it. Older browsers fall back to a plain open dialog.
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  }, [])

  return (
    <dialog ref={ref} className="notebook" aria-labelledby={title} onClose={onClose}>
      <div className="notebook__head">
        <h2 id={title}>{COPY.notebookDialog.title}</h2>
        <ChunkyButton size="icon" aria-label={COPY.notebookDialog.close} onClick={onClose}>
          <CloseIcon />
        </ChunkyButton>
      </div>
      <h3 id={tries}>{COPY.test.tries}</h3>
      <ul aria-labelledby={tries} className="tries__list">
        {START_ORDER.map((start) => (
          <li key={start} className={tested.includes(start) ? 'tries__done' : undefined}>
            {START_LABEL[start]}: {tryOutcome(start, tested)}
          </li>
        ))}
      </ul>
      {completed && (
        <div className="notebook__found">
          <p>{COPY.notebookDialog.story}</p>
          <p>
            <strong>{COPY.notebookDialog.rule}</strong>
          </p>
        </div>
      )}
    </dialog>
  )
}
