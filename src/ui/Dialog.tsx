import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { ChunkyButton } from './ChunkyButton'
import { CloseIcon } from './icons'

interface DialogProps {
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
}

/**
 * A pop-up over the stage. It is a native modal dialog, so focus stays inside it and
 * Escape closes it. A modal is drawn above the page, outside the scaled stage, so its
 * styles apply the stage's scale themselves (see `--stage-scale`).
 */
export function Dialog({ title, closeLabel, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  }, [])

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onClose={onClose}>
      <div className="dialog__head">
        <h2 id={titleId}>{title}</h2>
        <ChunkyButton size="icon" aria-label={closeLabel} onClick={onClose}>
          <CloseIcon />
        </ChunkyButton>
      </div>
      {children}
    </dialog>
  )
}
