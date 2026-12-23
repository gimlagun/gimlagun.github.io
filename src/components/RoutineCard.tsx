import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Routine } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'
import { RoutineStats } from './RoutineStats'

export function RoutineCard({ routine, onDelete }: { routine: Routine; onDelete: () => void }) {
  const { t } = useTranslation()
  const [toolsOpen, setToolsOpen] = useState(false)
  const toolsRef = useRef<HTMLDivElement>(null)
  const toolsButtonRef = useRef<HTMLButtonElement>(null)

  // The tools menu is a disclosure: close it when the pointer leaves or Escape is pressed.
  useEffect(() => {
    if (!toolsOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!toolsRef.current?.contains(event.target as Node)) {
        setToolsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setToolsOpen(false)
        toolsButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [toolsOpen])

  const toolsId = `routine-tools-${routine.id}`

  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold tracking-tight">
            <Link to={`/routines/${routine.id}`} className="underline-offset-4 hover:underline">
              {routine.name}
            </Link>
          </h2>

          <div ref={toolsRef} className="relative -mt-1.5 -mr-1.5 shrink-0">
            <button
              ref={toolsButtonRef}
              type="button"
              onClick={() => setToolsOpen((open) => !open)}
              aria-expanded={toolsOpen}
              aria-controls={toolsId}
              aria-label={t('routines.tools')}
              className="inline-flex size-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5 shrink-0"
              >
                <path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9" />
                <path d="m18 15 4-4" />
                <path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5" />
              </svg>
            </button>

            {toolsOpen ? (
              <div
                id={toolsId}
                className="absolute right-0 z-10 mt-1 flex min-w-44 flex-col rounded-xl border border-line bg-surface-raised p-1 shadow-lg"
              >
                <Link
                  to={`/routines/${routine.id}/edit`}
                  onClick={() => setToolsOpen(false)}
                  className="flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors hover:bg-surface"
                >
                  {t('routines.edit')}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setToolsOpen(false)
                    onDelete()
                  }}
                  className="flex min-h-10 items-center rounded-lg px-3 text-left text-sm font-medium text-danger transition-colors hover:bg-surface"
                >
                  {t('routines.delete')}
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {routine.description ? (
          <p className="text-sm text-ink-muted">
            <Link to={`/routines/${routine.id}`} className="underline-offset-4 hover:underline">
              {routine.description}
            </Link>
          </p>
        ) : null}
        <RoutineStats routine={routine} className="mt-1" />
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link to={`/workout/${routine.id}`} className={primaryButton}>
          {t('routines.start')}
        </Link>
        <Link to={`/workout/${routine.id}?adjust=1`} className={secondaryButton}>
          {t('routines.adjustLoads')}
        </Link>
      </div>
    </article>
  )
}
