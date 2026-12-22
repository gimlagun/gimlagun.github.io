import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '@/lib/format'
import { playCue } from '@/lib/sounds'

export function RoundCountdown({
  seconds,
  endsAt,
  onStart,
  onComplete,
}: {
  seconds: number
  endsAt: number | null
  onStart: (endsAt: number) => void
  onComplete: () => void
}) {
  const [remaining, setRemaining] = useState(seconds)
  const endsAtRef = useRef(endsAt ?? Date.now() + seconds * 1000)
  const onStartRef = useRef(onStart)
  const onCompleteRef = useRef(onComplete)
  onStartRef.current = onStart
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (endsAt === null) {
      onStartRef.current(endsAtRef.current)
    }
  }, [endsAt])

  useEffect(() => {
    let done = false

    const tick = () => {
      if (done) {
        return
      }

      const next = Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000))
      setRemaining(next)

      if (next === 0) {
        done = true
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(200)
        }
        playCue('done')
        onCompleteRef.current()
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [])

  return (
    <div className="rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
      <p className="font-mono text-2xl font-semibold tabular-nums">{formatDuration(remaining)}</p>
    </div>
  )
}
