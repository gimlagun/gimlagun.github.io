import type { ReactNode } from 'react'
import { Chevron } from './Chevron'

/** Something that opens in place. Without `open` the browser keeps its state. */
export function Disclosure({
  summary,
  children,
  boxed = false,
  row = false,
  action,
  open,
  onToggle,
  className = '',
  summaryClassName = 'min-h-11 text-detail font-medium',
}: {
  summary: ReactNode
  children: ReactNode
  /** With a border around it, and the chevron at the far end. */
  boxed?: boolean
  /** The whole line of a list, with the chevron at the far end. */
  row?: boolean
  /** What opening it is for, before the chevron. Goes once it is open. */
  action?: string
  open?: boolean
  onToggle?: (open: boolean) => void
  className?: string
  /** Replaces the size of the line that is always there. */
  summaryClassName?: string
}) {
  return (
    <details
      open={open}
      onToggle={onToggle ? (event) => onToggle(event.currentTarget.open) : undefined}
      className={`${boxed ? 'rounded-xl border border-line px-3' : ''} ${className}`}
    >
      <summary
        className={`flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden ${
          boxed ? 'justify-between py-3' : row ? 'justify-between' : 'w-fit'
        } ${summaryClassName}`}
      >
        <span className={`min-w-0 ${row ? 'flex-1' : ''}`}>{summary}</span>
        {action ? (
          <span className="ml-auto shrink-0 font-medium text-accent [details[open]>summary>&]:hidden">
            {action}
          </span>
        ) : null}
        <span className="transition-transform [details[open]>summary>&]:rotate-180">
          <Chevron open={false} />
        </span>
      </summary>
      {boxed ? <div className="pb-3">{children}</div> : children}
    </details>
  )
}
