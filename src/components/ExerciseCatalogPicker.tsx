import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  exerciseCatalog,
  exerciseCategoryIds,
  localizedText,
  type CatalogExercise,
  type ExerciseCategoryId,
} from '@/data/exercises'
import { inputField, primaryButton } from '@/lib/styles'
import { ExerciseDetails } from './ExerciseDetails'

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 shrink-0 ${direction === 'left' ? 'rotate-180' : ''}`}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        active
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-line text-ink-muted hover:bg-surface-raised'
      }`}
    >
      {children}
    </button>
  )
}

export function ExerciseCatalogPicker({
  open,
  onClose,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  onSelect: (exercise: CatalogExercise) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const titleId = useId()
  const idPrefix = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const focusedDetail = useRef(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ExerciseCategoryId | 'all'>('all')
  const [preview, setPreview] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [focusOnReturn, setFocusOnReturn] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    setQuery('')
    setCategory('all')
    setPreview(null)
    setDetailId(null)
    setFocusOnReturn(null)
    focusedDetail.current = false

    const previouslyFocused = document.activeElement as HTMLElement | null
    searchRef.current?.focus()

    return () => previouslyFocused?.focus()
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (detailId) {
          setFocusOnReturn(detailId)
          setDetailId(null)
        } else {
          onClose()
        }
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return
      }

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) {
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) {
        return
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, detailId, onClose])

  // Keep focus inside the view that is showing: the details' back button when it
  // opens, and the row that opened it when it closes.
  useEffect(() => {
    if (!open) {
      return
    }

    if (detailId) {
      if (!focusedDetail.current) {
        backRef.current?.focus()
      }
      focusedDetail.current = true
      return
    }

    focusedDetail.current = false
    if (focusOnReturn) {
      document.getElementById(`${idPrefix}-details-${focusOnReturn}`)?.focus()
      setFocusOnReturn(null)
    }
  }, [open, detailId, focusOnReturn, idPrefix])

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase()

    const matchesTag = (id: string, namespace: 'muscles' | 'sports' | 'equipment') =>
      id.includes(normalized) || t(`catalog.${namespace}.${id}`).toLowerCase().includes(normalized)

    return exerciseCatalog.filter((exercise) => {
      const matchesCategory = category === 'all' || exercise.category === category
      const matchesQuery =
        normalized.length === 0 ||
        Object.values(exercise.name).some((name) => name.toLowerCase().includes(normalized)) ||
        Object.values(exercise.description).some((description) =>
          description.toLowerCase().includes(normalized),
        ) ||
        exercise.muscles.some((muscle) => matchesTag(muscle, 'muscles')) ||
        exercise.sports.some((sport) => matchesTag(sport, 'sports')) ||
        exercise.equipment.some((equipment) => matchesTag(equipment, 'equipment'))

      return matchesCategory && matchesQuery
    })
  }, [query, category, t])

  const previewExercise = preview
    ? exerciseCatalog.find((exercise) => exercise.id === preview)
    : undefined
  const detailExercise = detailId
    ? exerciseCatalog.find((exercise) => exercise.id === detailId)
    : undefined

  if (!open) {
    return null
  }

  const choose = (exercise: CatalogExercise) => {
    onSelect(exercise)
    onClose()
  }

  const closeDetails = () => {
    setFocusOnReturn(detailId)
    setDetailId(null)
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-line bg-surface sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {detailExercise ? (
              <button
                ref={backRef}
                type="button"
                onClick={closeDetails}
                aria-label={t('catalog.back')}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
              >
                <Chevron direction="left" />
              </button>
            ) : null}
            <h2 id={titleId} className="truncate text-lg font-semibold">
              {detailExercise ? localizedText(detailExercise.name, language) : t('catalog.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            {t('catalog.close')}
          </button>
        </div>

        {detailExercise ? (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-5">
              <ExerciseDetails
                exercise={detailExercise}
                onSelectExercise={(exercise) => setDetailId(exercise.id)}
              />
            </div>
            <div className="border-t border-line px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => choose(detailExercise)}
                className={`${primaryButton} w-full`}
              >
                {t('catalog.choose')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:px-5">
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('catalog.search')}
                aria-label={t('catalog.search')}
                className={inputField}
              />
              <div className="flex flex-wrap gap-1.5">
                <CategoryChip active={category === 'all'} onClick={() => setCategory('all')}>
                  {t('catalog.all')}
                </CategoryChip>
                {exerciseCategoryIds.map((id) => (
                  <CategoryChip key={id} active={category === id} onClick={() => setCategory(id)}>
                    {t(`catalog.categories.${id}`)}
                  </CategoryChip>
                ))}
              </div>
            </div>

            {previewExercise ? (
              <div className="max-h-72 overflow-y-auto border-b border-line px-4 py-3 sm:px-5">
                <ExerciseDetails
                  exercise={previewExercise}
                  onSelectExercise={(exercise) => setPreview(exercise.id)}
                />
              </div>
            ) : null}

            <ul className="flex-1 divide-y divide-line overflow-y-auto">
              {results.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-ink-muted">
                  {t('catalog.empty')}
                </li>
              ) : (
                results.map((exercise) => (
                  <li key={exercise.id} className="flex items-stretch">
                    <button
                      type="button"
                      onClick={() => choose(exercise)}
                      onMouseEnter={() => setPreview(exercise.id)}
                      onMouseLeave={() => setPreview(null)}
                      onFocus={() => setPreview(exercise.id)}
                      className="flex min-w-0 flex-1 flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-surface-raised sm:px-5"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">
                          {localizedText(exercise.name, language)}
                        </span>
                        <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                          {t(`catalog.categories.${exercise.category}`)}
                        </span>
                      </span>
                      <span className="text-xs text-ink-muted">
                        {localizedText(exercise.description, language)}
                      </span>
                    </button>
                    <button
                      type="button"
                      id={`${idPrefix}-details-${exercise.id}`}
                      onClick={() => setDetailId(exercise.id)}
                      aria-label={t('catalog.viewDetails', {
                        name: localizedText(exercise.name, language),
                      })}
                      className="flex w-12 shrink-0 items-center justify-center border-l border-line text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
                    >
                      <Chevron direction="right" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
