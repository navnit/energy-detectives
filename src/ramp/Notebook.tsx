import { useId } from 'react'
import { Dialog } from '../ui/Dialog'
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
  const tries = useId()
  return (
    <Dialog title={COPY.notebookDialog.title} closeLabel={COPY.notebookDialog.close} onClose={onClose}>
      <h3 id={tries}>{COPY.test.tries}</h3>
      <ul aria-labelledby={tries} className="tries__list">
        {START_ORDER.map((start) => (
          <li key={start} className={tested.includes(start) ? 'tries__done' : undefined}>
            {START_LABEL[start]}: {tryOutcome(start, tested)}
          </li>
        ))}
      </ul>
      {completed && (
        <div className="dialog__section">
          <p>{COPY.notebookDialog.story}</p>
          <p>
            <strong>{COPY.notebookDialog.rule}</strong>
          </p>
        </div>
      )}
    </Dialog>
  )
}
