import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type TransitionEvent as ReactTransitionEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  exerciseCatalog,
  exerciseCatalogById,
  exerciseCategoryIds,
  localizedText,
  type CatalogExercise,
  type ExerciseCategoryId,
} from '@/data/exercises'
import { useVirtualRows } from '@/hooks/useVirtualRows'
import { exerciseSearchIndex, searchExercises } from '@/lib/exerciseSearch'
import { toggleSelection } from '@/lib/filter'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { ExerciseDetails } from './ExerciseDetails'
import { FilterChips } from './FilterChips'

/** Horizontal travel, in pixels, that counts as a sweep. */
const SWIPE_THRESHOLD = 48
/** How long the strip takes to settle after a sweep. */
const SWIPE_SETTLE_MS = 200
/** Fixed height of a row, headings too, so the list can be windowed. */
const EXERCISE_ROW_HEIGHT = 64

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

export function ExerciseCatalogPicker({
  open,
  onClose,
  onSelect,
  onSelectCustom,
  title,
  suggested,
  excludeId,
  fits,
  focusSearch = true,
}: {
  open: boolean
  onClose: () => void
  onSelect: (exercise: CatalogExercise) => void
  /** Uses the search text as a free-text exercise when nothing matches. */
  onSelectCustom?: (name: string) => void
  /** Replaces the dialog title. */
  title?: string
  /** Shown first, under a heading, until the user searches or picks a category. */
  suggested?: readonly CatalogExercise[]
  /** Leaves out one exercise, such as the one being replaced. */
  excludeId?: string
  /** Offers a switch, on by default, that hides the exercises that do not fit. */
  fits?: (exercise: CatalogExercise) => boolean
  /** False when the list already starts with good choices: a phone keeps its keyboard closed. */
  focusSearch?: boolean
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const titleId = useId()
  const idPrefix = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const detailsRef = useRef<HTMLDivElement>(null)
  const detailsScrollRef = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    startX: number
    startY: number
    axis: 'horizontal' | 'vertical' | null
  } | null>(null)
  const settleTarget = useRef<string | null>(null)
  const focusedDetail = useRef(false)
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState<ExerciseCategoryId[]>([])
  const [onlyFitting, setOnlyFitting] = useState(true)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [focusOnReturn, setFocusOnReturn] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [settling, setSettling] = useState<'prev' | 'next' | 'back' | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    setQuery('')
    setCategories([])
    setOnlyFitting(true)
    setDetailId(null)
    setFocusOnReturn(null)
    focusedDetail.current = false

    const previouslyFocused = document.activeElement as HTMLElement | null
    if (focusSearch) {
      searchRef.current?.focus()
    } else {
      dialogRef.current?.focus()
    }

    return () => previouslyFocused?.focus()
    // Only how it opened counts: a later change must not move the focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

      const { activeElement } = document
      if (event.shiftKey && (activeElement === first || activeElement === dialogRef.current)) {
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

  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // The catalog covers the screen, so Back closes it instead of leaving the page:
  // it gets its own history entry, which goes away again when it closes any other way.
  useEffect(() => {
    if (!open) {
      return
    }

    const isCatalogEntry = () =>
      (window.history.state as { exerciseCatalog?: boolean } | null)?.exerciseCatalog === true

    // The page stays where it is under the catalog. Restoring its old position on the way back would
    // undo the scroll to what the choice changed.
    const { scrollRestoration } = window.history
    const restoreScrolling = () => {
      window.history.scrollRestoration = scrollRestoration
    }
    window.history.scrollRestoration = 'manual'

    // The router's own state is kept, so it sees the same location.
    window.history.pushState({ ...window.history.state, exerciseCatalog: true }, '')

    const handlePopState = () => {
      if (!isCatalogEntry()) {
        onCloseRef.current()
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => {
      window.removeEventListener('popstate', handlePopState)
      if (isCatalogEntry()) {
        window.addEventListener('popstate', restoreScrolling, { once: true })
        window.history.back()
      } else {
        restoreScrolling()
      }
    }
  }, [open])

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

  // Each exercise starts at the top of the details, not where the last one was left.
  useEffect(() => {
    if (detailsScrollRef.current) {
      detailsScrollRef.current.scrollTop = 0
    }
  }, [detailId])

  const searchIndex = useMemo(() => exerciseSearchIndex(language, t), [language, t])
  const { results, related } = useMemo(() => {
    const found = searchExercises(searchIndex, query, categories).filter(
      (exercise) => exercise.id !== excludeId && (!fits || !onlyFitting || fits(exercise)),
    )
    if (!suggested?.length || query.trim() || categories.length > 0) {
      return { results: found, related: 0 }
    }

    const ids = new Set(suggested.map((exercise) => exercise.id))
    return {
      results: [...suggested, ...found.filter((exercise) => !ids.has(exercise.id))],
      related: suggested.length,
    }
  }, [searchIndex, query, categories, excludeId, fits, onlyFitting, suggested])

  // The headings are rows like the others, so the list still counts in one height.
  const rows = useMemo(() => {
    const exercises = results.map((exercise, index) => ({ exercise, index }))
    return related === 0
      ? exercises
      : [
          { heading: 'related' as const },
          ...exercises.slice(0, related),
          ...(results.length > related ? [{ heading: 'allExercises' as const }] : []),
          ...exercises.slice(related),
        ]
  }, [results, related])

  // Only the rows around the viewport are mounted, however big the catalog is.
  const {
    ref: listRef,
    range,
    onScroll,
  } = useVirtualRows<HTMLUListElement>(rows.length, EXERCISE_ROW_HEIGHT, {
    resetKey: `${query}\u0000${categories.join(',')}\u0000${onlyFitting}`,
  })

  const detailExercise = detailId ? exerciseCatalogById.get(detailId) : undefined

  // Sweeping follows the list the reader came from; an exercise reached through
  // the alternatives of another one is not in it, so fall back to the catalog.
  const detailList =
    detailExercise && results.some((exercise) => exercise.id === detailExercise.id)
      ? results
      : exerciseCatalog
  const detailIndex = detailExercise
    ? detailList.findIndex((exercise) => exercise.id === detailExercise.id)
    : -1
  const previousExercise = detailIndex > 0 ? detailList[detailIndex - 1] : undefined
  const nextExercise =
    detailIndex >= 0 && detailIndex < detailList.length - 1
      ? detailList[detailIndex + 1]
      : undefined

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (settling) {
      return
    }

    gesture.current = { startX: event.clientX, startY: event.clientY, axis: null }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current
    if (!current || settling) {
      return
    }

    const deltaX = event.clientX - current.startX
    const deltaY = event.clientY - current.startY

    if (!current.axis) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) {
        return
      }
      current.axis = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical'
    }
    if (current.axis !== 'horizontal') {
      return
    }

    // Resist when there is nothing to sweep to in that direction.
    const blocked = (deltaX > 0 && !previousExercise) || (deltaX < 0 && !nextExercise)
    setDragOffset(blocked ? deltaX / 3 : deltaX)
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current
    gesture.current = null
    if (!current) {
      return
    }

    if (current.axis !== 'horizontal') {
      setDragOffset(0)
      return
    }

    const deltaX = event.clientX - current.startX
    const direction =
      deltaX <= -SWIPE_THRESHOLD && nextExercise
        ? 'next'
        : deltaX >= SWIPE_THRESHOLD && previousExercise
          ? 'prev'
          : 'back'

    if (direction === 'back' && dragOffset === 0) {
      return
    }

    const width = detailsRef.current?.clientWidth ?? 0
    settleTarget.current =
      direction === 'next'
        ? (nextExercise?.id ?? null)
        : direction === 'prev'
          ? (previousExercise?.id ?? null)
          : null
    setSettling(direction)
    setDragOffset(direction === 'next' ? -width : direction === 'prev' ? width : 0)
  }

  const handlePointerCancel = () => {
    gesture.current = null
    setDragOffset(0)
  }

  const handleTransitionEnd = (event: ReactTransitionEvent<HTMLDivElement>) => {
    if (!settling || event.propertyName !== 'transform') {
      return
    }

    const target = settleTarget.current
    settleTarget.current = null
    setSettling(null)
    setDragOffset(0)
    if (target) {
      setDetailId(target)
    }
  }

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
      className="fixed inset-0 z-30 flex justify-center bg-black/40 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="flex h-dvh w-full flex-col overflow-hidden bg-surface focus:outline-none sm:h-[85dvh] sm:max-w-xl sm:rounded-2xl sm:border sm:border-line"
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
            <h2 id={titleId} className="truncate text-heading font-semibold">
              {detailExercise
                ? localizedText(detailExercise.name, language)
                : (title ?? t('catalog.title'))}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 text-detail font-medium text-ink-muted transition-colors hover:text-ink"
          >
            {t('catalog.close')}
          </button>
        </div>

        {detailExercise ? (
          <>
            <div
              ref={detailsRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onTransitionEnd={handleTransitionEnd}
              className="flex-1 touch-pan-y overflow-hidden"
            >
              <div
                className="flex h-full"
                style={{
                  transform: `translateX(calc(-100% + ${dragOffset}px))`,
                  transition: settling ? `transform ${SWIPE_SETTLE_MS}ms ease-out` : 'none',
                }}
              >
                {[previousExercise, detailExercise, nextExercise].map((panel, index) => {
                  const isCurrent = index === 1
                  const visible =
                    isCurrent || (index === 0 && dragOffset > 0) || (index === 2 && dragOffset < 0)

                  return (
                    <div
                      key={index}
                      ref={isCurrent ? detailsScrollRef : undefined}
                      inert={!isCurrent}
                      aria-hidden={isCurrent ? undefined : true}
                      className="h-full w-full shrink-0 touch-pan-y overflow-y-auto px-4 py-3 sm:px-5"
                    >
                      {panel && visible ? (
                        <ExerciseDetails
                          exercise={panel}
                          onSelectExercise={(exercise) => setDetailId(exercise.id)}
                        />
                      ) : null}
                    </div>
                  )
                })}
              </div>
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
                onKeyDown={(event) => {
                  // The picker opens inside forms: Enter must not save them.
                  if (event.key === 'Enter') {
                    event.preventDefault()
                  }
                }}
                placeholder={t('catalog.search')}
                aria-label={t('catalog.search')}
                className={inputField}
              />
              <FilterChips
                legend={t('catalog.category')}
                allLabel={t('catalog.all')}
                options={exerciseCategoryIds.map((id) => ({
                  id,
                  label: t(`catalog.categories.${id}`),
                }))}
                selected={categories}
                onToggle={(id) => setCategories((previous) => toggleSelection(previous, id))}
                onClear={() => setCategories([])}
              />
              {fits ? (
                <label className="flex min-h-11 items-center gap-2 text-detail font-medium">
                  <input
                    type="checkbox"
                    checked={onlyFitting}
                    onChange={(event) => setOnlyFitting(event.target.checked)}
                    className="size-4 accent-accent"
                  />
                  {t('catalog.onlyFitting')}
                </label>
              ) : null}
            </div>

            <ul
              ref={listRef}
              onScroll={onScroll}
              aria-label={t('catalog.title')}
              className="flex-1 overflow-y-auto"
            >
              {results.length === 0 ? (
                <li className="px-4 py-8 text-center text-detail text-ink-muted">
                  <p>{t('catalog.empty')}</p>
                  {onSelectCustom && query.trim() ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCustom(query.trim())
                        onClose()
                      }}
                      className={`${secondaryButton} mt-4`}
                    >
                      {t('catalog.useCustom', { name: query.trim() })}
                    </button>
                  ) : null}
                </li>
              ) : (
                <>
                  {range.start > 0 ? (
                    <li aria-hidden="true" style={{ height: range.start * EXERCISE_ROW_HEIGHT }} />
                  ) : null}
                  {rows.slice(range.start, range.end).map((row) => {
                    if ('heading' in row) {
                      return (
                        <li
                          key={row.heading}
                          style={{ height: EXERCISE_ROW_HEIGHT }}
                          className="flex items-end border-b border-line px-4 pb-2 sm:px-5"
                        >
                          <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                            {t(`catalog.${row.heading}`)}
                          </h3>
                        </li>
                      )
                    }

                    const { exercise, index } = row

                    return (
                      <li
                        key={exercise.id}
                        aria-posinset={index + 1}
                        aria-setsize={results.length}
                        style={{ height: EXERCISE_ROW_HEIGHT }}
                        className="flex items-stretch border-b border-line"
                      >
                        <button
                          type="button"
                          onClick={() => choose(exercise)}
                          className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 overflow-hidden px-4 text-left transition-colors hover:bg-surface-raised sm:px-5"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-detail font-semibold">
                              {localizedText(exercise.name, language)}
                            </span>
                            <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-detail font-medium text-ink-muted">
                              {t(`catalog.categories.${exercise.category}`)}
                            </span>
                          </span>
                          <span className="truncate text-detail text-ink-muted">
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
                    )
                  })}
                  {range.end < rows.length ? (
                    <li
                      aria-hidden="true"
                      style={{ height: (rows.length - range.end) * EXERCISE_ROW_HEIGHT }}
                    />
                  ) : null}
                </>
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
