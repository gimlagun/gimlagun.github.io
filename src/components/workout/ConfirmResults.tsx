import type { TFunction } from 'i18next'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SetFields } from '@/components/workout/SetFields'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseName, exerciseTakesWeight } from '@/lib/exerciseRef'
import { formatMetricValue } from '@/lib/metrics'
import type { PerformedItem, WorkoutSession } from '@/lib/routines'
import type { RunEntry } from '@/lib/runState'
import { compactPrimaryButton, secondaryButton } from '@/lib/styles'
import { formatWeight, type WeightUnit } from '@/lib/units'

/** Rows shown before "Show all". */
const VISIBLE_ROWS = 6

type Row = { id: string; name: string; indexes: number[] }

/** A set with no number is not confirmed until the user gives it one. */
const isConfirmed = (item: PerformedItem | undefined): boolean =>
  item?.confirmed !== false && item?.actual.value !== null

/** One row per exercise of a block with sets the clock logged as planned, in session order. */
function pendingRows(session: WorkoutSession): Row[] {
  const rows = new Map<string, Row>()
  session.items.forEach((item, index) => {
    if (item.confirmed !== false) {
      return
    }

    const id = `${item.blockId}:${item.exerciseName}`
    const row = rows.get(id)
    if (row) {
      row.indexes.push(index)
    } else {
      rows.set(id, { id, name: item.exerciseName, indexes: [index] })
    }
  })

  return [...rows.values()]
}

/** "10 · 10 · 10 reps, 60 kg". */
function resultText(items: PerformedItem[], t: TFunction, unit: WeightUnit): string {
  const [first] = items
  if (!first) {
    return ''
  }

  const { metric } = first.target
  const values = items.map((item) => item.actual.value)
  const amounts =
    metric === 'reps'
      ? [
          ...values.slice(0, -1).map((value) => formatMetricValue(metric, value)),
          t('workout.repCount', { count: values.at(-1) ?? 0 }),
        ]
      : values.map((value) => formatMetricValue(metric, value))
  const weights = [
    ...new Set(
      items.flatMap((item) => (item.actual.weightKg === null ? [] : [item.actual.weightKg])),
    ),
  ].map((kg) => `${formatWeight(kg, unit)} ${unit}`)

  return [amounts.join(' · '), weights.join(' · ')].filter(Boolean).join(', ')
}

/**
 * On the finish screen: sets the clock logged as planned, for the user to confirm or correct.
 * It never blocks anything. The rows are the ones that were pending when the screen opened, so
 * a row stays under the user's hands while it is corrected.
 */
export function ConfirmResults({
  session,
  language,
  onChange,
}: {
  session: WorkoutSession
  language: string
  /** Receives the session with the confirmed sets; the caller saves it. */
  onChange: (session: WorkoutSession) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const [rows] = useState(() => pendingRows(session))
  const [showAll, setShowAll] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const pending = rows.flatMap((row) => row.indexes)
  const confirmed = pending.every((index) => isConfirmed(session.items[index]))
  const settled = confirmed && editing === null
  const wasSettled = useRef(settled)
  useEffect(() => {
    // The list gives way to the news that it is done: the focus goes with it.
    if (settled && !wasSettled.current) {
      statusRef.current?.focus()
    }
    wasSettled.current = settled
  }, [settled])

  if (rows.length === 0) {
    return null
  }

  /** Confirms the sets, with one of them corrected when `edit` says so. */
  function confirm(
    indexes: number[],
    edit?: { index: number; patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>> },
  ) {
    onChange({
      ...session,
      items: session.items.map((item, index) => {
        if (!indexes.includes(index)) {
          return item
        }

        const actual = edit?.index === index ? { ...item.actual, ...edit.patch } : item.actual
        return { ...item, actual, confirmed: actual.value !== null }
      }),
    })
  }

  if (settled) {
    return (
      <section className="w-full max-w-md rounded-2xl border border-line bg-surface-raised p-4 text-left">
        <p ref={statusRef} role="status" tabIndex={-1} className="text-sm font-medium outline-none">
          {t('workout.resultsConfirmed')}
        </p>
      </section>
    )
  }

  const shown = showAll ? rows : rows.slice(0, VISIBLE_ROWS)

  return (
    <section
      aria-labelledby="confirm-results"
      className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 text-left"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="confirm-results"
          ref={headingRef}
          tabIndex={-1}
          className="text-base font-semibold outline-none"
        >
          {t('workout.confirmTitle')}
        </h2>
        <p className="text-sm text-ink-muted">{t('workout.confirmHelp')}</p>
      </div>

      <ul className="flex flex-col gap-2">
        {shown.map((row) => {
          const items = row.indexes.flatMap((index) => {
            const item = session.items[index]
            return item ? [item] : []
          })
          const open = editing === row.id
          const done = items.every((item) => isConfirmed(item))

          return (
            <li
              key={row.id}
              className="flex flex-col gap-2 border-t border-line pt-2 first:border-t-0 first:pt-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="min-w-0 text-sm">
                  <span className="font-semibold">{row.name}</span>
                  <span className="text-ink-muted"> · {resultText(items, t, unit)}</span>
                  {done ? (
                    <>
                      <span aria-hidden="true" className="text-accent">
                        {' '}
                        ✓
                      </span>
                      <span className="sr-only"> · {t('workout.resultsConfirmed')}</span>
                    </>
                  ) : null}
                </p>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={`${row.name} · ${open ? t('workout.closeEdit') : t('workout.editLogged')}`}
                  onClick={() => setEditing(open ? null : row.id)}
                  className={secondaryButton}
                >
                  {open ? t('workout.closeEdit') : t('workout.editLogged')}
                </button>
              </div>
              {open ? (
                <div className="flex flex-col gap-2">
                  {row.indexes.map((index, position) => {
                    const item = session.items[index]
                    if (!item) {
                      return null
                    }

                    const ref = refOf(session, item, language)

                    return (
                      <SetFields
                        key={index}
                        context={`${row.name} ${position + 1}`}
                        metric={item.target.metric}
                        entry={entryOf(item)}
                        exerciseRef={ref}
                        showWeight={
                          ref
                            ? exerciseTakesWeight(ref, item.actual.weightKg)
                            : item.actual.weightKg !== null
                        }
                        onChange={(patch) => confirm(row.indexes, { index, patch })}
                      />
                    )
                  })}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => confirm(pending)} className={compactPrimaryButton}>
          {t('workout.confirmAll')}
        </button>
        {rows.length > VISIBLE_ROWS ? (
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className={secondaryButton}
          >
            {showAll
              ? t('common.showLess')
              : t('common.showAll', { count: rows.length - VISIBLE_ROWS })}
          </button>
        ) : null}
      </div>
    </section>
  )
}

/** The fields edit a live entry: the item has the same numbers. */
function entryOf(item: PerformedItem): RunEntry {
  return {
    value: item.actual.value,
    weightKg: item.actual.weightKg,
    done: true,
    completedAt: null,
    side: item.side,
    rpe: item.actual.rpe,
    durationSeconds: item.actual.durationSeconds,
    confirmed: item.confirmed === true,
  }
}

/** The reference of the exercise, for the label and steps of its weight; found by name. */
function refOf(session: WorkoutSession, item: PerformedItem, language: string) {
  const block = session.prescription.find((candidate) => candidate.id === item.blockId)
  return block
    ? block.exercises.find((exercise) => exerciseName(exercise.ref, language) === item.exerciseName)
        ?.ref
    : undefined
}
