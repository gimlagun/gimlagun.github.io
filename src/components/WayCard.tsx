import { Link } from 'react-router-dom'

/** Another way to create a plan or a routine, offered by its generator. */
export function WayCard({ to, title, body }: { to: string; title: string; body: string }) {
  return (
    <Link
      to={to}
      className="flex h-full flex-col gap-1 rounded-xl border border-line bg-surface-raised p-4 transition-colors hover:border-accent"
    >
      <span className="font-semibold tracking-tight">{title}</span>
      <span className="text-detail text-ink-muted">{body}</span>
    </Link>
  )
}
