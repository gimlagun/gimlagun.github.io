import { useTranslation } from 'react-i18next'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { plansUsingRoutine } from '@/lib/plans'
import type { Block } from '@/lib/blockModel'
import type { Routine } from '@/lib/routines'
import { TailorBlocks } from './TailorBlocks'

/** The blocks of a saved routine, changed in place: every change is written at once. */
export function SavedRoutineBlocks({ routine }: { routine: Routine }) {
  const { t } = useTranslation()
  const { updateRoutine } = useRoutines()
  const { activePlans } = usePlans()
  const active = useActiveWorkout()
  const planCount = plansUsingRoutine(activePlans, routine.id).length
  // A workout that has started runs on its own copy of the routine.
  const inProgress = active?.startedAt != null && active.routine.id === routine.id

  function write(blocks: Block[]) {
    updateRoutine(routine.id, {
      name: routine.name,
      description: routine.description,
      blocks,
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {inProgress ? (
        <p
          role="status"
          className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm"
        >
          {t('editor.inProgressNotice')}
        </p>
      ) : null}
      {planCount > 0 ? (
        <p className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm">
          {t('tailor.usedInPlans', { count: planCount })}
        </p>
      ) : null}
      <TailorBlocks
        name={routine.name}
        blocks={routine.blocks}
        onChange={write}
        aiPath={`/routines/import?change=${encodeURIComponent(routine.id)}`}
      />
    </div>
  )
}
