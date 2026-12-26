import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { stageButton } from '@/lib/styles'

/** Before this it may still be a tap, or a finger going up or down. */
const DRAG_START = 8
/** How far the notice has to be swept, in pixels, for it to go. */
const SWEEP_DISTANCE = 80
const LEAVE_MS = 150

/**
 * Tells how many sets the clock logged while nobody was looking. Seen and right, it is swept out
 * to either side or closed; wrong, Undo takes the sets back.
 */
export function AwayNotice({
  sets,
  onUndo,
  onDismiss,
}: {
  sets: number
  onUndo: () => void
  onDismiss: () => void
}) {
  const { t } = useTranslation()
  const gesture = useRef<{ x: number; y: number; dragging: boolean } | null>(null)
  const [offset, setOffset] = useState(0)
  const [phase, setPhase] = useState<'still' | 'dragging' | 'leaving'>('still')
  const message = t('workout.loggedAway', { n: sets })

  const dismissRef = useRef(onDismiss)
  useEffect(() => {
    dismissRef.current = onDismiss
  })
  useEffect(() => {
    if (phase !== 'leaving') {
      return
    }
    const timer = window.setTimeout(() => dismissRef.current(), LEAVE_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current
    if (!start) {
      return
    }

    const x = event.clientX - start.x
    if (!start.dragging) {
      const y = event.clientY - start.y
      if (Math.abs(x) < DRAG_START || Math.abs(x) < Math.abs(y)) {
        return
      }
      start.dragging = true
      // From here on the finger moves the notice: letting go over a button does not press it.
      event.currentTarget.setPointerCapture?.(event.pointerId)
      setPhase('dragging')
    }
    setOffset(x)
  }

  function handleEnd(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current
    gesture.current = null
    if (!start?.dragging) {
      return
    }

    const x = event.clientX - start.x
    if (event.type === 'pointerup' && Math.abs(x) >= SWEEP_DISTANCE) {
      setOffset(Math.sign(x) * window.innerWidth)
      setPhase('leaving')
    } else {
      setOffset(0)
      setPhase('still')
    }
  }

  return (
    <div className="overflow-hidden">
      <div
        data-away-notice
        onPointerDown={(event) => {
          if (phase === 'still') {
            gesture.current = { x: event.clientX, y: event.clientY, dragging: false }
          }
        }}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerCancel={handleEnd}
        style={{
          transform: offset === 0 ? undefined : `translateX(${offset}px)`,
          opacity: Math.max(0.2, 1 - Math.abs(offset) / 400),
        }}
        className={`flex touch-pan-y items-center gap-2 bg-accent-soft py-1 pr-2 pl-4 select-none display:px-8 ${
          phase === 'dragging' ? '' : 'transition duration-150 motion-reduce:transition-none'
        }`}
      >
        <p className="min-w-0 flex-1 text-sm leading-tight font-medium roomy:text-lg display:text-xl">
          {message}
        </p>
        <button
          type="button"
          onClick={onUndo}
          aria-label={`${message} · ${t('workout.undoSet')}`}
          className={`${stageButton} shrink-0`}
        >
          {t('workout.undoSet')}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`${message} · ${t('workout.closeEdit')}`}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-surface-raised display:size-16"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="size-5 display:size-8"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  )
}
