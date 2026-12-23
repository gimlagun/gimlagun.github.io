import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

export type FilterOption<T extends string = string> = {
  id: T
  label: string
}

function chipClass(active: boolean): string {
  return `inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
    active
      ? 'border-accent bg-accent-soft text-accent'
      : 'border-line-strong text-ink-muted hover:border-accent hover:text-accent'
  }`
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3"
    >
      <path d="M2 6.5 4.5 9 10 3.5" />
    </svg>
  )
}

/**
 * Multi-select filter chips for one facet. Selecting several chips widens the
 * facet (OR); an empty selection means "everything". Combine facets to narrow
 * the results.
 */
export function FilterChips<T extends string>({
  legend,
  options,
  selected,
  onToggle,
  onClear,
  allLabel,
  visibleLimit,
}: {
  legend: string
  options: readonly FilterOption<T>[]
  selected: readonly T[]
  onToggle: (id: T) => void
  onClear: () => void
  allLabel: string
  /** When set, only this many chips show until "Show all" is pressed. */
  visibleLimit?: number
}) {
  const { t } = useTranslation()
  const labelId = useId()
  const [expanded, setExpanded] = useState(false)
  const shown =
    visibleLimit === undefined || expanded
      ? options
      : options.filter((option, index) => index < visibleLimit || selected.includes(option.id))
  const hiddenCount = options.length - shown.length

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2">
      <p id={labelId} className="text-xs font-medium text-ink-muted">
        {legend}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={selected.length === 0}
          onClick={onClear}
          className={chipClass(selected.length === 0)}
        >
          {allLabel}
        </button>
        {shown.map((option) => {
          const active = selected.includes(option.id)

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(option.id)}
              className={chipClass(active)}
            >
              {active ? <CheckIcon /> : null}
              {option.label}
            </button>
          )
        })}
        {visibleLimit !== undefined && (hiddenCount > 0 || expanded) ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="rounded-full px-3 py-1 text-xs font-medium text-accent underline-offset-4 hover:underline"
          >
            {expanded ? t('common.showLess') : t('common.showAll', { count: hiddenCount })}
          </button>
        ) : null}
      </div>
    </div>
  )
}
