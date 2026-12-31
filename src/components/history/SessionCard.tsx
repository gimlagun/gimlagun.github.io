import { memo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import { totalEntries } from '@/lib/blockHelpers'
import { exercisePath } from '@/lib/exercisePath'
import { formatDuration } from '@/lib/format'
import { formatDate } from '@/lib/locale'
import { exerciseKey } from '@/lib/progression'
import type { Actual, PerformedItem, WorkoutSession } from '@/lib/routines'
import { dangerButton } from '@/lib/styles'
import type { WeightUnit } from '@/lib/units'
import { NoteField } from './NoteField'
import { SetChip } from './SetChip'

type ItemGroup = {
  key: string
  exerciseName: string
  /** Where its progress is. */
  path: string
  items: PerformedItem[]
}

function groupItems(items: PerformedItem[]): ItemGroup[] {
  const groups = new Map<string, ItemGroup>()

  for (const item of items) {
    const key = `${item.blockId}:${item.exerciseName}`
    const group = groups.get(key)

    if (group) {
      group.items.push(item)
    } else {
      groups.set(key, {
        key,
        exerciseName: item.exerciseName,
        path: exercisePath(exerciseKey(item)),
        items: [item],
      })
    }
  }

  return [...groups.values()]
}

/** One finished workout. Memoized, so changing one session leaves the others alone. */
export const SessionCard = memo(function SessionCard({
  session,
  unit,
  onSaveActual,
  onSaveNotes,
  onDelete,
}: {
  session: WorkoutSession
  unit: WeightUnit
  onSaveActual: (sessionId: string, item: PerformedItem, actual: Actual) => boolean
  onSaveNotes: (sessionId: string, notes: string) => boolean
  onDelete: (sessionId: string) => void
}) {
  const { t } = useTranslation()
  const date = formatDate(session.finishedAt, { dateStyle: 'medium', timeStyle: 'short' })
  const saveNotes = useCallback(
    (notes: string) => onSaveNotes(session.id, notes),
    [onSaveNotes, session.id],
  )

  return (
    <article className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id={`session-${session.id}`}
            tabIndex={-1}
            className="text-heading font-semibold tracking-tight"
          >
            {session.routineName}
          </h3>
          <p className="text-detail text-ink-muted">{date}</p>
        </div>
        <div className="text-right text-detail text-ink-muted">
          <p className="tabular-nums">{formatDuration(session.durationSeconds)}</p>
          <p>
            {t('routines.sessionSets', {
              done: session.items.length,
              total: totalEntries(session.prescription),
            })}
          </p>
        </div>
      </div>

      <BlockTimesList session={session} className="mt-3 flex flex-col gap-1 text-detail" />

      {session.notes ? (
        <p className="mt-3 border-t border-line pt-3 text-reading text-ink-muted">
          {session.notes}
        </p>
      ) : null}

      <details className="mt-4 border-t border-line pt-3">
        <summary className="cursor-pointer text-detail font-medium text-accent">
          {t('history.details')}
          <span className="sr-only">
            {' '}
            · {session.routineName} · {date}
          </span>
        </summary>
        <NoteField note={session.notes} onSave={saveNotes} />
        <ul className="mt-3 flex flex-col gap-3">
          {groupItems(session.items).map((group) => (
            <li key={group.key}>
              <Link
                to={group.path}
                className="text-detail font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-current"
              >
                {group.exerciseName}
              </Link>
              <ul className="mt-1 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <li key={`${item.roundIndex}-${item.setIndex}-${item.completedAt}`}>
                    <SetChip
                      item={item}
                      unit={unit}
                      onSave={(actual) => onSaveActual(session.id, item, actual)}
                    />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t('history.deleteConfirm', { name: session.routineName, date }))) {
              onDelete(session.id)
            }
          }}
          aria-label={t('history.deleteSession', { name: session.routineName, date })}
          className={`${dangerButton} mt-4 border border-line`}
        >
          {t('history.delete')}
        </button>
      </details>
    </article>
  )
})
