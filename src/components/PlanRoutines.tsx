import { Fragment, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCopyRoutine } from '@/hooks/useCopyRoutine'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { daysBetween, localDateKey } from '@/lib/dateKey'
import type { Block } from '@/lib/blockModel'
import { exerciseCount } from '@/lib/blockHelpers'
import { exerciseName } from '@/lib/exerciseRef'
import { formatEstimate } from '@/lib/format'
import { isFromLibrary } from '@/lib/libraryVersion'
import { planQueue, planTurns } from '@/lib/planOrder'
import type { TrainingPlan } from '@/lib/plans'
import type { WorkoutSession } from '@/lib/routines'
import { swapExercise } from '@/lib/swapExercise'
import { routineEstimate } from '@/lib/timeEstimate'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { Chevron } from './Chevron'
import { ExerciseSwapPicker } from './ExerciseSwapPicker'
import { RoutineBlockSummary } from './RoutineBlockSummary'
import { RoutineStats } from './RoutineStats'

function PlanRoutineRow({
  plan,
  index,
  current,
  isNext,
  lastDone,
}: {
  plan: TrainingPlan
  /** Its place in the plan's order. */
  index: number
  /** Whether the plan is the one in use: a waiting plan only offers to edit. */
  current: boolean
  isNext: boolean
  /** When it was last done, in words. */
  lastDone: string
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { updatePlan, replaceRoutine } = usePlans()
  const { getRoutine, updateRoutine } = useRoutines()
  const copyRoutine = useCopyRoutine()
  const [copied, setCopied] = useState<{ id: string; original: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [swapping, setSwapping] = useState<{ blockIndex: number; exerciseIndex: number } | null>(
    null,
  )
  const [swapped, setSwapped] = useState<{
    message: string
    blockIndex: number
    routineId: string
    previous: Block[]
    written: Block[]
  } | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const routineId = plan.routineIds[index] ?? ''
  const routine = getRoutine(routineId)
  const fromLibrary = routine !== undefined && isFromLibrary(routine)
  const swapTarget =
    routine && swapping
      ? (() => {
          const block = routine.blocks[swapping.blockIndex]
          return block ? (block.exercises[swapping.exerciseIndex] ?? null) : null
        })()
      : null
  // The message only stands while the routine still holds what the swap wrote.
  const undoable =
    routine &&
    swapped &&
    swapped.routineId === routine.id &&
    JSON.stringify(routine.blocks) === JSON.stringify(swapped.written)
      ? swapped
      : null

  function swap(blockIndex: number, exerciseIndex: number, exerciseId: string) {
    const from = routine?.blocks[blockIndex]?.exercises[exerciseIndex]
    if (!routine || !from) {
      return
    }

    const blocks = swapExercise(routine.blocks, { blockIndex, exerciseIndex, exerciseId })
    updateRoutine(routine.id, { name: routine.name, description: routine.description, blocks })
    const swappedTo = blocks[blockIndex]?.exercises[exerciseIndex]
    setSwapped({
      message: t('plans.swapped', {
        from: exerciseName(from.ref, language),
        to: swappedTo ? exerciseName(swappedTo.ref, language) : '',
        routine: routine.name,
      }),
      blockIndex,
      routineId: routine.id,
      previous: routine.blocks,
      written: blocks,
    })
  }

  function undoSwap() {
    if (!routine || !undoable) {
      return
    }

    updateRoutine(routine.id, {
      name: routine.name,
      description: routine.description,
      blocks: undoable.previous,
    })
    setSwapped(null)
    panelRef.current?.focus({ preventScroll: true })
  }

  /** The user's own copy takes the place of the library routine in this plan. */
  function copyForPlan() {
    if (!routine) {
      return
    }

    const copy = copyRoutine(routine)
    replaceRoutine(plan.id, routine.id, copy.id)
    setCopied({ id: copy.id, original: routine.name })
    panelRef.current?.focus({ preventScroll: true })
  }

  function move(by: -1 | 1) {
    const routineIds = plan.routineIds.filter((id) => id !== routineId)
    routineIds.splice(index + by, 0, routineId)
    updatePlan(plan.id, { routineIds })
  }

  return (
    <li className={isNext ? 'bg-accent-soft/40' : undefined}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-current={isNext ? 'step' : undefined}
        className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-left transition-colors hover:bg-surface"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-detail font-semibold">
              {index + 1}. {routine?.name ?? t('plans.missingRoutine')}
            </span>
            {isNext ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-detail font-medium text-accent">
                {t('plans.nextUp')}
              </span>
            ) : null}
          </span>
          <span className="block text-detail text-ink-muted">{lastDone}</span>
        </span>
        <span className="flex items-center gap-2 text-detail text-ink-muted">
          {routine ? (
            <span className="tabular-nums">
              {t('plans.exerciseCount', { count: exerciseCount(routine.blocks) })} ·{' '}
              {formatEstimate(routineEstimate(routine.blocks))}
            </span>
          ) : null}
          <Chevron open={open} />
        </span>
      </button>

      {open ? (
        <div
          id={panelId}
          ref={panelRef}
          tabIndex={-1}
          className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-4 focus:outline-none"
        >
          {routine ? (
            <>
              <RoutineStats routine={routine} />
              {copied && copied.id === routine.id ? (
                <p role="status" className="text-reading text-ink-muted">
                  {t('plans.copied', { copy: routine.name, routine: copied.original })}
                </p>
              ) : null}
              {routine.blocks.map((block, blockIndex) => (
                <Fragment key={block.id}>
                  <RoutineBlockSummary
                    block={block}
                    swap={
                      current && !fromLibrary
                        ? {
                            options: plan.generator?.options ?? null,
                            onPick: (exerciseIndex) => setSwapping({ blockIndex, exerciseIndex }),
                            onUse: (exerciseIndex, exerciseId) =>
                              swap(blockIndex, exerciseIndex, exerciseId),
                          }
                        : undefined
                    }
                  />
                  {/* Next to what changed, so it is on screen in a long day. */}
                  {undoable?.blockIndex === blockIndex ? (
                    <div
                      role="status"
                      className="flex items-center justify-between gap-3 text-detail text-ink-muted"
                    >
                      <span>{undoable.message}</span>
                      <button type="button" onClick={undoSwap} className={compactButton}>
                        {t('editor.undo')}
                      </button>
                    </div>
                  ) : null}
                </Fragment>
              ))}
              <ExerciseSwapPicker
                exercise={swapTarget}
                options={plan.generator?.options ?? null}
                onClose={() => setSwapping(null)}
                onSelect={(exerciseId) => {
                  if (swapping) {
                    swap(swapping.blockIndex, swapping.exerciseIndex, exerciseId)
                  }
                }}
              />
              <div className="flex flex-wrap gap-2">
                {current ? (
                  <Link to={`/workout/${routine.id}`} className={compactPrimaryButton}>
                    {t('routines.start')}
                  </Link>
                ) : null}
                <Link to={`/routines/${routine.id}`} className={compactButton}>
                  {t('plans.openRoutine')}
                </Link>
                {fromLibrary ? (
                  current ? (
                    <button type="button" onClick={copyForPlan} className={compactButton}>
                      {t('library.makeCopy')}
                    </button>
                  ) : null
                ) : (
                  <Link
                    to={`/routines/${routine.id}/edit?plan=${plan.id}`}
                    className={compactButton}
                  >
                    {t('routines.edit')}
                  </Link>
                )}
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() => move(-1)}
                    aria-label={t('plans.moveUpLabel', { routine: routine.name })}
                    className={compactButton}
                  >
                    {t('plans.moveUp')}
                  </button>
                ) : null}
                {index < plan.routineIds.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => move(1)}
                    aria-label={t('plans.moveDownLabel', { routine: routine.name })}
                    className={compactButton}
                  >
                    {t('plans.moveDown')}
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <p className="text-reading text-ink-muted">{t('plans.missingRoutineBody')}</p>
              <Link to={`/plans/${plan.id}/edit`} className={`${compactButton} self-start`}>
                {t('plans.edit')}
              </Link>
            </>
          )}
        </div>
      ) : null}
    </li>
  )
}

/** The routines of a plan in their order, expandable down to every block and exercise. */
export function PlanRoutines({
  plan,
  current,
  sessions,
  today,
}: {
  plan: TrainingPlan
  current: boolean
  sessions: WorkoutSession[]
  today: string
}) {
  const { t } = useTranslation()
  const { getRoutine } = useRoutines()
  // A copy that takes the place of a routine keeps its row, which says so and offers what comes next.
  const origins = plan.routineIds.map((id) => plan.replaced?.[id]?.[0] ?? id)
  const rowKey = (index: number) => {
    const origin = origins[index]
    return origins.filter((id) => id === origin).length === 1 ? origin : plan.routineIds[index]
  }
  const next = planQueue(plan, sessions).find(({ routineId }) => getRoutine(routineId))

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-heading font-semibold tracking-tight">{t('plans.sessionsHeading')}</h2>
        <p className="text-detail text-ink-muted">{t('plans.sessionsHint')}</p>
      </div>
      <ol className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {planTurns(plan, sessions).map(({ routineId, lastFinishedAt }, index) => (
          <PlanRoutineRow
            key={rowKey(index)}
            plan={plan}
            index={index}
            current={current}
            isNext={routineId === next?.routineId}
            lastDone={
              lastFinishedAt
                ? t('plans.lastDone', {
                    when: t('plans.daysAgo', {
                      count: daysBetween(localDateKey(new Date(lastFinishedAt)), today),
                    }),
                  })
                : t('home.neverDone')
            }
          />
        ))}
      </ol>
    </section>
  )
}
