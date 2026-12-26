const speaker = 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z'

const paths = {
  howTo:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8h.01',
  restart: 'M4 4v5h5M4.6 9A8 8 0 1 1 4 13.5',
  off: `${speaker}M16 9.5l5 5M21 9.5l-5 5`,
  beeps: `${speaker}M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10`,
  // The speaker with a speech bubble: it talks as well.
  voice: `${speaker}M15 5h7v6h-3.5L16.5 13v-2H15Z`,
} as const

export type StageIconName = keyof typeof paths

export function StageIcon({ name }: { name: StageIconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 shrink-0 display:size-8"
    >
      <path d={paths[name]} />
    </svg>
  )
}
