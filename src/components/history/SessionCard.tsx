import { memo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SessionSets } from '@/components/SessionSets'
import { BlockTimesList } from '@/components/workout/BlockTimesList'
import { exercisePath } from '@/lib/exercisePath'
import { formatTotalTime } from '@/lib/format'
import { formatDate } from '@/lib/locale'
import { exerciseKey } from '@/lib/progression'
import type { Actual, PerformedItem, WorkoutSession } from '@/lib/routines'
import { dangerButton } from '@/lib/styles'
import type { WeightUnit } from '@/lib/units'
import { ActivityRow } from './ActivityRow'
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
    <ActivityRow
      id={`session-${session.id}`}
      at={session.finishedAt}
      name={session.routineName}
      detail={session.notes}
      value={formatTotalTime(session.durationSeconds)}
    >
      <p className="text-detail text-ink-muted">
        {date} · <SessionSets session={session} />
      </p>
      <BlockTimesList session={session} className="mt-2 flex flex-col gap-1 text-detail" />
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
        onClick={() => onDelete(session.id)}
        aria-label={t('history.deleteSession', { name: session.routineName, date })}
        className={`${dangerButton} mt-4`}
      >
        {t('history.delete')}
      </button>
    </ActivityRow>
  )
})
