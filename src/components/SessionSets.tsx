import { useTranslation } from 'react-i18next'
import { totalEntries } from '@/lib/blockHelpers'
import type { WorkoutSession } from '@/lib/routines'

/**
 * Set summary for a session. Open formats (AMRAP) have no fixed set count, so
 * they show completed work only.
 */
export function SessionSets({ session }: { session: WorkoutSession }) {
  const { t } = useTranslation()
  const hasOpenBlock = session.prescription.some((block) => block.format.kind === 'amrap')

  if (hasOpenBlock) {
    return <>{t('routines.sessionSetsDone', { done: session.items.length })}</>
  }

  return (
    <>
      {t('routines.sessionSets', {
        done: session.items.length,
        total: totalEntries(session.prescription),
      })}
    </>
  )
}
