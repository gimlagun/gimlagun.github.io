import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatDuration } from '@/lib/format'
import type { Metric, SetEntry } from '@/lib/routines'
import { playCue, primeSounds } from '@/lib/sounds'
import { compactButton } from '@/lib/styles'
import { toDisplayWeight, toKilograms } from '@/lib/units'

export function SetCard({
  title,
  name,
  metric,
  entry,
  contextLabel,
  showWeight = true,
  onToggle,
  onChange,
}: {
  title: string
  name: string
  metric: Metric
  entry: SetEntry
  contextLabel: string
  showWeight?: boolean
  onToggle: () => void
  onChange: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const metricLabel = t(`metrics.${metric}`)
  const timed = metric === 'time'
  const target = timed && entry.value !== null && entry.value > 0 ? entry.value : null
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null)
  const [timerElapsed, setTimerElapsed] = useState(0)
  const completedRef = useRef(false)
  const onToggleRef = useRef(onToggle)
  onToggleRef.current = onToggle
  const entryDoneRef = useRef(entry.done)
  entryDoneRef.current = entry.done

  useEffect(() => {
    if (timerStartedAt === null || target === null) {
      return
    }

    const tick = () => {
      const next = Math.floor((Date.now() - timerStartedAt) / 1000)
      setTimerElapsed(next)

      if (next >= target && !completedRef.current) {
        completedRef.current = true
        setTimerStartedAt(null)
        playCue('done')
        if (!entryDoneRef.current) {
          onToggleRef.current()
        }
      }
    }
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [timerStartedAt, target])

  function resetTimer() {
    setTimerStartedAt(null)
    setTimerElapsed(0)
    completedRef.current = false
  }

  const remaining =
    target === null ? null : entry.done ? target : Math.max(0, target - timerElapsed)

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        entry.done ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">{title}</span>
        {timed ? (
          <span className="font-mono text-sm font-semibold tabular-nums">
            {remaining === null ? '--:--' : formatDuration(remaining)}
          </span>
        ) : (
          <input
            type="checkbox"
            checked={entry.done}
            onChange={onToggle}
            aria-label={`${name} · ${contextLabel}`}
            className="size-6 shrink-0 accent-accent"
          />
        )}
      </div>

      <div className={`mt-2 grid gap-2 ${showWeight ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted">{metricLabel}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={entry.value ?? ''}
            onChange={(event) => {
              const parsed = Number.parseFloat(event.target.value)
              onChange({ value: Number.isNaN(parsed) ? null : parsed })
            }}
            aria-label={`${name} · ${contextLabel} · ${metricLabel}`}
            className="h-10 w-full rounded-lg border border-line bg-surface-raised px-2 text-sm text-ink"
          />
        </label>
        {showWeight ? (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-muted">
              {t('workout.weightLabel', { unit })}
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={unit === 'kg' ? 0.5 : 1}
              value={toDisplayWeight(entry.weightKg, unit) ?? ''}
              onChange={(event) => {
                const parsed = Number.parseFloat(event.target.value)
                onChange({
                  weightKg: Number.isNaN(parsed)
                    ? null
                    : Math.max(0, toKilograms(parsed, unit) ?? 0),
                })
              }}
              aria-label={`${name} · ${contextLabel} · ${t('workout.weightLabel', { unit })}`}
              className="h-10 w-full rounded-lg border border-line bg-surface-raised px-2 text-sm text-ink"
            />
          </label>
        ) : null}
      </div>

      {timed ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {entry.done ? (
            <button
              type="button"
              onClick={() => {
                resetTimer()
                onToggle()
              }}
              aria-label={`${name} · ${contextLabel} · ${t('workout.undoSet')}`}
              className={compactButton}
            >
              {t('workout.undoSet')}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={target === null}
                onClick={() => {
                  if (timerStartedAt === null) {
                    primeSounds()
                    setTimerStartedAt(Date.now() - timerElapsed * 1000)
                  } else {
                    setTimerStartedAt(null)
                  }
                }}
                aria-label={`${name} · ${contextLabel} · ${
                  timerStartedAt === null ? t('workout.startTimer') : t('workout.pauseTimer')
                }`}
                className={compactButton}
              >
                {timerStartedAt === null ? t('workout.startTimer') : t('workout.pauseTimer')}
              </button>
              {timerElapsed > 0 ? (
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label={`${name} · ${contextLabel} · ${t('workout.resetTimer')}`}
                  className={compactButton}
                >
                  {t('workout.resetTimer')}
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
