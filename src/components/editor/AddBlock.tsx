import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Chevron } from '@/components/Chevron'
import { startingPoints, type StartingPoint } from '@/lib/blockPreset'
import { ADD_BLOCK_ID } from '@/lib/routineForm'
import { secondaryButton } from '@/lib/styles'
import { useFieldErrorProps } from './editorContext'
import { FieldError } from './fields'

/** Opens the list of block types, each with a line on what it is for. */
export function AddBlock({ onAdd }: { onAdd: (preset: StartingPoint) => void }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const listId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const errorProps = useFieldErrorProps(ADD_BLOCK_ID)

  useEffect(() => {
    if (open) {
      listRef.current?.querySelector('button')?.focus()
    }
  }, [open])

  return (
    <div
      className="flex flex-col gap-3"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          buttonRef.current?.focus()
        }
      }}
    >
      <button
        ref={buttonRef}
        id={ADD_BLOCK_ID}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        {...errorProps}
        className={`${secondaryButton} gap-2 self-start`}
      >
        {t('editor.addBlock')}
        <Chevron open={open} />
      </button>
      <FieldError fieldId={ADD_BLOCK_ID} />
      {open ? (
        <ul
          ref={listRef}
          id={listId}
          aria-label={t('editor.blockType')}
          className="grid gap-2 sm:grid-cols-2"
        >
          {startingPoints.map((kind) => (
            <li key={kind}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onAdd(kind)
                }}
                className="flex h-full min-h-11 w-full flex-col items-start gap-0.5 rounded-xl border border-line-strong bg-surface-raised px-4 py-3 text-left transition-colors hover:bg-surface"
              >
                <span className="text-detail font-semibold">{t(`editor.blockKinds.${kind}`)}</span>
                <span className="text-detail text-ink-muted">{t(`editor.blockHints.${kind}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
