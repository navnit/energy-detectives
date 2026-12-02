import { useId, useState } from 'react'
import { ChunkyButton } from '../ui/ChunkyButton'
import { Dialog } from '../ui/Dialog'
import { COPY, START_LABEL, tryOutcome } from './copy'
import { START_ORDER } from './model'
import type { StartId } from './model'

interface NotebookProps {
  tested: StartId[]
  /** The energy story is written in only once the child has worked it out. */
  completed: boolean
  onClose: () => void
  /** Clears this activity's tries and finding. Left out where there is nothing to keep, as in a demo. */
  onRestart?: () => void
}

/** The detective notebook: what has been tried and, once explained, what was found. */
export function Notebook({ tested, completed, onClose, onRestart }: NotebookProps) {
  const tries = useId()
  const [asking, setAsking] = useState(false)
  const copy = COPY.notebookDialog
  const somethingToClear = tested.length > 0 || completed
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
      {onRestart && somethingToClear && (
        <div className="dialog__section">
          {asking ? (
            // It cannot be undone, so it asks first.
            <>
              <p className="dialog__ask">{copy.restartConfirm}</p>
              <div className="support">
                <ChunkyButton variant="primary" onClick={onRestart}>
                  {copy.restartYes}
                </ChunkyButton>
                <ChunkyButton onClick={() => setAsking(false)}>{copy.restartNo}</ChunkyButton>
              </div>
            </>
          ) : (
            <ChunkyButton onClick={() => setAsking(true)}>{copy.restart}</ChunkyButton>
          )}
        </div>
      )}
    </Dialog>
  )
}
