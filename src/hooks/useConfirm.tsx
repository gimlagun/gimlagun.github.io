import { useState, type ReactNode } from 'react'
import { ConfirmDialog, type Question } from '@/components/ConfirmDialog'

/**
 * Asks with the dialog of the app. Render `confirmDialog` on the page and call `ask`, which does not stop
 * the code: the page goes on behind the dialog, so `onConfirm` must read again what may have changed.
 */
export function useConfirm(): {
  ask: (question: Question) => void
  confirmDialog: ReactNode
} {
  const [question, setQuestion] = useState<Question | null>(null)

  return {
    ask: setQuestion,
    confirmDialog: question ? (
      <ConfirmDialog question={question} onClose={() => setQuestion(null)} />
    ) : null,
  }
}
