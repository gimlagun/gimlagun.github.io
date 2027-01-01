import type { ReactNode } from 'react'
import { Disclosure } from '@/components/Disclosure'
import { formatDate } from '@/lib/locale'

/** One line of Activity, under the heading of its month. It opens in place. */
export function ActivityRow({
  id,
  at,
  name,
  detail,
  value,
  children,
}: {
  id: string
  at: string
  name: string
  /** A second line, cut to what fits. */
  detail?: string
  value?: string
  children: ReactNode
}) {
  return (
    <article>
      <Disclosure
        row
        summaryClassName="min-h-12 px-4 py-2.5 -outline-offset-2"
        summary={
          <span className="flex items-baseline gap-3">
            <span className="w-14 shrink-0 text-detail text-ink-muted tabular-nums">
              {formatDate(at, { weekday: 'short' })} {formatDate(at, { day: 'numeric' })}
            </span>
            <span className="min-w-0 flex-1">
              <h3 id={id} tabIndex={-1} className="text-reading font-medium break-words">
                {name}
              </h3>
              {detail ? (
                <span className="block truncate text-detail text-ink-muted">{detail}</span>
              ) : null}
            </span>
            {value ? <span className="shrink-0 text-detail tabular-nums">{value}</span> : null}
          </span>
        }
      >
        <div className="px-4 pb-4">{children}</div>
      </Disclosure>
    </article>
  )
}
