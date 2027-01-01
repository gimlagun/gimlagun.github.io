import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { bottomBar, compactButton } from '@/lib/styles'

/**
 * Says what was just deleted and takes it back. It goes last on the page, where it stays in reach at any
 * point of a long list. Give it a key for each thing deleted, so that the button gets the focus again.
 */
export function UndoNotice({ message, onUndo }: { message: string; onUndo: () => void }) {
  const { t } = useTranslation()
  const undoRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    undoRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <div
      data-bottom-bar
      role="status"
      className={`${bottomBar} justify-between text-detail font-medium`}
    >
      <span className="min-w-0 flex-1">{message}</span>
      <button ref={undoRef} type="button" onClick={onUndo} className={compactButton}>
        {t('editor.undo')}
      </button>
    </div>
  )
}
