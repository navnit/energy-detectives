import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { ChunkyButton } from './ChunkyButton'
import { CloseIcon } from './icons'

interface DialogProps {
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
  /** A wider panel, for one with many settings side by side (the Grown-ups panel). */
  wide?: boolean
}

/**
 * A pop-up over the stage. It is a native modal dialog, so focus stays inside it and
 * Escape closes it. A modal is drawn above the page, outside the scaled stage, so its
 * styles apply the stage's scale themselves (see `--stage-scale`).
 */
export function Dialog({ title, closeLabel, onClose, children, wide = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    }
    // Start on the title, not on Close: a key still held down from opening the
    // dialog (the grown-ups hold) would otherwise press Close and shut it again.
    titleRef.current?.focus()
  }, [])

  const closedRef = useRef(false)
  const handleClose = () => {
    if (closedRef.current) return
    closedRef.current = true
    onClose()
  }

  // Closing through the dialog itself lets the browser hand focus back to the button that opened it.
  // Guarded so onClose runs once even when a browser fires the native close event synchronously.
  const close = () => {
    const dialog = ref.current
    if (dialog?.open && typeof dialog.close === 'function') dialog.close()
    handleClose()
  }

  return (
    <dialog ref={ref} className={wide ? 'dialog dialog--wide' : 'dialog'} aria-labelledby={titleId} onClose={handleClose}>
      <div className="dialog__head">
        <h2 id={titleId} ref={titleRef} tabIndex={-1}>
          {title}
        </h2>
        <ChunkyButton size="icon" aria-label={closeLabel} onClick={close}>
          <CloseIcon />
        </ChunkyButton>
      </div>
      {children}
    </dialog>
  )
}
