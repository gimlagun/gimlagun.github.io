import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon } from '@/components/CheckIcon'
import { choiceChip } from '@/lib/styles'

export type FilterOption<T extends string = string> = {
  id: T
  label: string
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
      <p id={labelId} className="text-detail font-medium text-ink-muted">
        {legend}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={selected.length === 0}
          onClick={onClear}
          className={choiceChip(selected.length === 0)}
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
              className={choiceChip(active)}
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
            className="rounded-full px-3 py-1 text-detail font-medium text-accent underline-offset-4 hover:underline"
          >
            {expanded ? t('common.showLess') : t('common.showAll', { count: hiddenCount })}
          </button>
        ) : null}
      </div>
    </div>
  )
}
