import { useEffect, useRef } from 'react'
import { iconButton } from '@/lib/styles'

function ArrowIcon({ up = false }: { up?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`size-5 ${up ? '' : 'rotate-180'}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  )
}

/** Moves one thing of a list up or down. Its row needs a key of its own, not its position. */
export function MoveButtons({
  index,
  count,
  upLabel,
  downLabel,
  onMove,
}: {
  index: number
  count: number
  /** These say what moves: every row has the same buttons. */
  upLabel: string
  downLabel: string
  onMove: (direction: -1 | 1) => void
}) {
  const upRef = useRef<HTMLButtonElement>(null)
  const downRef = useRef<HTMLButtonElement>(null)
  const pressed = useRef<-1 | 1 | null>(null)

  // A row that moves loses the focus, and at either end the pressed arrow is disabled: then the other gets it.
  useEffect(() => {
    if (pressed.current === null) {
      return
    }

    const up = index === 0 ? false : index === count - 1 ? true : pressed.current === -1
    pressed.current = null
    ;(up ? upRef : downRef).current?.focus()
  }, [index, count])

  function move(direction: -1 | 1) {
    pressed.current = direction
    onMove(direction)
  }

  return (
    <div className="flex shrink-0 gap-1.5">
      <button
        ref={upRef}
        type="button"
        onClick={() => move(-1)}
        disabled={index === 0}
        aria-label={upLabel}
        className={iconButton}
      >
        <ArrowIcon up />
      </button>
      <button
        ref={downRef}
        type="button"
        onClick={() => move(1)}
        disabled={index === count - 1}
        aria-label={downLabel}
        className={iconButton}
      >
        <ArrowIcon />
      </button>
    </div>
  )
}
