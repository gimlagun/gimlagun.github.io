import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  exerciseCatalog,
  exerciseCategoryIds,
  localizedText,
  type CatalogExercise,
  type ExerciseCategoryId,
} from '@/data/exercises'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { inputField } from '@/lib/styles'
import { ExerciseFigure } from './ExerciseFigure'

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
  const dialogRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ExerciseCategoryId | 'all'>('all')
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    setQuery('')
    setCategory('all')
    setPreview(null)

    const previouslyFocused = document.activeElement as HTMLElement | null
    searchRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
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
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previouslyFocused?.focus()
    }
  }, [open, onClose])

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase()

    const matchesTag = (id: string, namespace: 'muscles' | 'sports') =>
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
        exercise.sports.some((sport) => matchesTag(sport, 'sports'))

      return matchesCategory && matchesQuery
    })
  }, [query, category, t])

  const previewExercise = preview
    ? exerciseCatalog.find((exercise) => exercise.id === preview)
    : undefined

  if (!open) {
    return null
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
          <h2 id={titleId} className="text-lg font-semibold">
            {t('catalog.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            {t('catalog.close')}
          </button>
        </div>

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
            {findExerciseAnimation(previewExercise.id) ? (
              <ExerciseFigure
                catalogId={previewExercise.id}
                label={localizedText(previewExercise.name, language)}
                className="mx-auto h-40 w-full"
              />
            ) : null}
            <dl className="mt-2 flex flex-col gap-2 text-sm">
              {previewExercise.benefits ? (
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-ink uppercase">
                    {t('catalog.benefits')}
                  </dt>
                  <dd className="text-ink-muted">
                    {localizedText(previewExercise.benefits, language)}
                  </dd>
                </div>
              ) : null}
              {previewExercise.risks ? (
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-ink uppercase">
                    {t('catalog.risks')}
                  </dt>
                  <dd className="text-ink-muted">
                    {localizedText(previewExercise.risks, language)}
                  </dd>
                </div>
              ) : null}
              {previewExercise.instructions ? (
                <div>
                  <dt className="text-xs font-semibold tracking-wide text-ink uppercase">
                    {t('catalog.instructions')}
                  </dt>
                  <dd className="text-ink-muted">
                    {localizedText(previewExercise.instructions, language)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        ) : null}

        <ul className="flex-1 divide-y divide-line overflow-y-auto">
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-ink-muted">{t('catalog.empty')}</li>
          ) : (
            results.map((exercise) => (
              <li key={exercise.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(exercise)
                    onClose()
                  }}
                  onMouseEnter={() => setPreview(exercise.id)}
                  onMouseLeave={() => setPreview(null)}
                  onFocus={() => setPreview(exercise.id)}
                  className="flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-surface-raised sm:px-5"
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
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
