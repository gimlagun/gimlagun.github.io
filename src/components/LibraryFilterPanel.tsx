import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon } from '@/components/CheckIcon'
import { Chevron } from '@/components/Chevron'
import type { LibraryFiltersState } from '@/hooks/useLibraryFilters'
import { choiceChip, inputField } from '@/lib/styles'

/** The search, the filters that open under it and how much they leave, for a list of the library. */
export function LibraryFilterPanel({
  state,
  searchLabel,
  results,
  children,
}: {
  state: LibraryFiltersState
  searchLabel: string
  /** How many things are left, in words. */
  results: string
  /** One `FilterChips` for each facet. */
  children: ReactNode
}) {
  const { t } = useTranslation()
  const { filters, update, clear, preset, usingPreset, count } = state
  const moreFiltersId = useId()
  const [showMoreFilters, setShowMoreFilters] = useState(count > 0)

  return (
    <section
      aria-label={t('library.filters')}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
    >
      <input
        type="search"
        value={filters.query}
        onChange={(event) => update({ query: event.target.value })}
        placeholder={searchLabel}
        aria-label={searchLabel}
        className={inputField}
      />

      {preset ? (
        <div>
          <button
            type="button"
            aria-pressed={usingPreset}
            onClick={() => update({ equipment: usingPreset ? [] : preset })}
            className={choiceChip(usingPreset)}
          >
            {usingPreset ? <CheckIcon /> : null}
            {t('library.myEquipment')}
          </button>
        </div>
      ) : null}

      <div className="border-t border-line pt-3">
        <button
          type="button"
          aria-expanded={showMoreFilters}
          aria-controls={moreFiltersId}
          onClick={() => setShowMoreFilters((value) => !value)}
          className="flex w-full items-center justify-between gap-2 text-detail font-medium"
        >
          <span className="flex items-center gap-2">
            {t('library.moreFilters')}
            {count > 0 ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-detail font-semibold text-accent">
                {count}
              </span>
            ) : null}
          </span>
          <Chevron open={showMoreFilters} />
        </button>

        <div id={moreFiltersId} className={showMoreFilters ? 'mt-4 flex flex-col gap-4' : 'hidden'}>
          {children}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p aria-live="polite" className="text-reading text-ink-muted">
          {results}
        </p>
        {filters.query.trim().length > 0 || count > 0 ? (
          <button
            type="button"
            onClick={clear}
            className="text-detail font-medium text-accent underline-offset-4 hover:underline"
          >
            {t('library.clearFilters')}
          </button>
        ) : null}
      </div>
    </section>
  )
}
