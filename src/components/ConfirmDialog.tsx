import { useEffect, useId, useRef } from 'react'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

export type Question = {
  message: string
  /** Names the action, such as "Delete plan": never "OK" or "Yes". */
  confirm: string
  /** What happens otherwise, such as "Keep it". */
  keep: string
  /** Nothing is lost, so the button looks like a main action and not like a delete. */
  safe?: boolean
  onConfirm: () => void
}

/** Asks before something that cannot be undone. Shown through `useConfirm`. */
export function ConfirmDialog({ question, onClose }: { question: Question; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const messageId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  /** Closing is what gives the focus back to the button that asked. */
  function close() {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={messageId}
      // Escape, and the back gesture of Android, close it without an answer.
      onClose={onClose}
      onClick={(event) => {
        // Only the backdrop: the panel covers the rest of the dialog.
        if (event.target === event.currentTarget) {
          close()
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface-raised p-0 text-ink shadow-lg backdrop:bg-black/50 display:max-w-2xl"
    >
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <p id={messageId} className="text-reading display:text-2xl">
          {question.message}
        </p>
        {/* The safe answer comes first, so it is the one that gets the focus. */}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={close} className={secondaryButton}>
            {question.keep}
          </button>
          <button
            type="button"
            onClick={() => {
              close()
              question.onConfirm()
            }}
            className={question.safe ? primaryButton : dangerButton}
          >
            {question.confirm}
          </button>
        </div>
      </div>
    </dialog>
  )
}
