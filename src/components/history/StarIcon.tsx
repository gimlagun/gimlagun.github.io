export function StarIcon({ filled, className }: { filled: boolean; className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
      className={`${className} ${filled ? 'fill-current' : 'fill-none'}`}
    >
      <path d="m12 3.6 2.6 5.2 5.8.9-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.9z" />
    </svg>
  )
}
