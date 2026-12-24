import { useTranslation } from 'react-i18next'
import { lastBlockTime, sessionBlockTimes } from '@/lib/blockTimes'
import { formatDuration } from '@/lib/format'
import type { WorkoutSession } from '@/lib/routines'

/**
 * One line per timed block of a session: "For time · 12:34". With earlier sessions it adds
 * "Last time 13:10" when one timed the same work.
 */
export function BlockTimesList({
  session,
  earlier,
  className,
}: {
  session: WorkoutSession
  earlier?: WorkoutSession[]
  className?: string
}) {
  const { t } = useTranslation()
  const times = sessionBlockTimes(session)
  if (times.length === 0) {
    return null
  }

  return (
    <ul className={className}>
      {times.map(({ block, seconds }) => {
        const last = earlier ? lastBlockTime(earlier, session.routineId, block) : null
        return (
          <li key={block.id}>
            <span className="font-medium">
              {t(block.kind === 'ladder' ? 'workout.ladder' : 'workout.forTime')}
            </span>{' '}
            · <span className="font-mono tabular-nums">{formatDuration(seconds)}</span>
            {last !== null ? (
              <span className="text-ink-muted">
                {' '}
                · {t('workout.lastTime')}{' '}
                <span className="font-mono tabular-nums">{formatDuration(last)}</span>
              </span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
