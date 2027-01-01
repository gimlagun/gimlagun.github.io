import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useCopyRoutine } from '@/hooks/useCopyRoutine'
import { isFromLibrary } from '@/lib/libraryVersion'
import type { Routine } from '@/lib/routines'
import { compactButton } from '@/lib/styles'
import { RoutineFigure } from './RoutineFigure'
import { RoutineStats } from './RoutineStats'

/** A saved routine in the list of the home. */
export function RoutineRow({ routine, onDelete }: { routine: Routine; onDelete: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const copyRoutine = useCopyRoutine()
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

  function handleCopy() {
    setToolsOpen(false)
    const copy = copyRoutine(routine)
    void navigate(`/routines/${copy.id}`, { state: { added: true } })
  }

  const toolsId = `routine-tools-${routine.id}`

  return (
    <article className="flex items-center gap-3 py-2.5 pr-1 pl-3 sm:pl-4">
      <RoutineFigure routine={routine} className="size-12" />
      <div className="min-w-0 flex-1">
        <h3
          id={`routine-${routine.id}`}
          tabIndex={-1}
          className="text-reading font-medium break-words"
        >
          <Link to={`/routines/${routine.id}`} className="underline-offset-4 hover:underline">
            {routine.name}
          </Link>
        </h3>
        <RoutineStats routine={routine} withSets={false} />
      </div>
      <div className="flex shrink-0 items-center">
        <Link
          to={`/workout/${routine.id}`}
          aria-label={t('home.startRoutine', { routine: routine.name })}
          className={`${compactButton} max-sm:w-10 max-sm:px-0`}
        >
          {/* The word leaves no room for the name on a phone. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-4 sm:hidden"
          >
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
          <span className="max-sm:hidden">{t('routines.start')}</span>
        </Link>
        <div ref={toolsRef} className="relative shrink-0">
          <button
            ref={toolsButtonRef}
            type="button"
            onClick={() => setToolsOpen((open) => !open)}
            aria-expanded={toolsOpen}
            aria-controls={toolsId}
            aria-label={`${t('routines.moreOptions')} · ${routine.name}`}
            className="inline-flex size-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="size-5 shrink-0"
            >
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </button>

          {toolsOpen ? (
            <div
              id={toolsId}
              className="absolute right-0 z-10 mt-1 flex min-w-44 flex-col rounded-xl border border-line bg-surface-raised p-1 shadow-lg"
            >
              {/* A library routine is changed through a copy. */}
              {isFromLibrary(routine) ? null : (
                <Link
                  to={`/routines/${routine.id}/edit`}
                  onClick={() => setToolsOpen(false)}
                  className="flex min-h-10 items-center rounded-lg px-3 text-detail font-medium transition-colors hover:bg-surface"
                >
                  {t('routines.edit')}
                </Link>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="flex min-h-10 items-center rounded-lg px-3 text-left text-detail font-medium transition-colors hover:bg-surface"
              >
                {t('library.makeCopy')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setToolsOpen(false)
                  onDelete()
                }}
                className="flex min-h-10 items-center rounded-lg px-3 text-left text-detail font-medium text-danger transition-colors hover:bg-surface"
              >
                {t('routines.delete')}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
}
