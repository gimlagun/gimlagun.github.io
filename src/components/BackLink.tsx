import type { MouseEventHandler, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

/** The way back to the list a page belongs to. Goes above the page's title. */
export function BackLink({
  to,
  onClick,
  children,
}: {
  to: LinkProps['to']
  onClick?: MouseEventHandler<HTMLAnchorElement>
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="mb-2 inline-flex min-h-11 items-center gap-1 text-detail font-medium text-accent underline-offset-4 hover:underline"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="-ml-1 size-5 shrink-0"
      >
        <path d="m15 6-6 6 6 6" />
      </svg>
      {children}
    </Link>
  )
}
