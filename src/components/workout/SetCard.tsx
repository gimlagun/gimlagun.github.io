import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatDuration, formatPace } from '@/lib/format'
import type { LoadKind } from '@/lib/exerciseRef'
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
  loadKind = 'external',
  onToggle,
  onChange,
}: {
  title: string
  name: string
  metric: Metric
  entry: SetEntry
  contextLabel: string
  showWeight?: boolean
  loadKind?: LoadKind
  onToggle: () => void
  onChange: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const metricLabel = t(`metrics.${metric}`)
  const weightLabel =
    loadKind === 'bodyweight'
      ? t('workout.addedWeightLabel', { unit })
      : t('workout.weightLabel', { unit })
  const pace =
    metric === 'distance' && entry.durationSeconds !== null
      ? formatPace(entry.durationSeconds, entry.value ?? 0)
      : null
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
        <span className="flex items-center gap-2 text-sm font-semibold">
          {title}
          {entry.rpe !== null ? (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
              {t('workout.rpe', { value: entry.rpe })}
            </span>
          ) : null}
        </span>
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
          <NumberInput
            inputMode="numeric"
            min={0}
            value={entry.value}
            onValueChange={(value) => onChange({ value })}
            aria-label={`${name} · ${contextLabel} · ${metricLabel}`}
            className="h-10 w-full rounded-lg border border-line-strong bg-surface-raised px-2 text-sm text-ink"
          />
        </label>
        {showWeight ? (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-muted">{weightLabel}</span>
            <NumberInput
              min={0}
              value={toDisplayWeight(entry.weightKg, unit)}
              onValueChange={(next) =>
                onChange({
                  weightKg: next === null ? null : Math.max(0, toKilograms(next, unit) ?? 0),
                })
              }
              aria-label={`${name} · ${contextLabel} · ${weightLabel}`}
              className="h-10 w-full rounded-lg border border-line-strong bg-surface-raised px-2 text-sm text-ink"
            />
          </label>
        ) : null}
      </div>

      {entry.durationSeconds !== null ? (
        <p className="mt-1 text-xs text-ink-muted">
          {pace ? t('workout.pace', { pace }) : formatDuration(entry.durationSeconds)}
        </p>
      ) : null}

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
