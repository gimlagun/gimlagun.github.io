import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useCopyRoutine } from '@/hooks/useCopyRoutine'
import { isFromLibrary } from '@/lib/libraryVersion'
import type { Routine } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'
import { RoutineStats } from './RoutineStats'

export function RoutineCard({ routine, onDelete }: { routine: Routine; onDelete: () => void }) {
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
    <article className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 text-lg font-semibold tracking-tight">
            <Link to={`/routines/${routine.id}`} className="underline-offset-4 hover:underline">
              {routine.name}
            </Link>
          </h3>

          <div ref={toolsRef} className="relative -mt-2.5 -mr-2.5 shrink-0">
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
                    className="flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors hover:bg-surface"
                  >
                    {t('routines.edit')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex min-h-10 items-center rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-surface"
                >
                  {t('library.makeCopy')}
                </button>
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
