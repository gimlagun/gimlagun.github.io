import type { TFunction } from 'i18next'
import type { Exercise } from '@/lib/blockModel'
import { entryPosition, targetForRound } from '@/lib/blockHelpers'
import type { Run } from '@/lib/runState'
import { blockOfSegment, currentSegment, needsClock } from '@/lib/runTimeline'
import type { WeightUnit } from '@/lib/units'
import { targetText } from '@/lib/workoutStage'

/**
 * A hold the user started: a clock or a stopwatch of one exercise that they end with Done, which
 * keeps the seconds held. Windows of the clock, lists and AMRAPs have their own screens.
 */
export function holdingNow(run: Run): boolean {
  const segment = currentSegment(run)
  const position = run.position
  if (
    !segment ||
    !position ||
    segment.role !== 'work' ||
    position.startedAt === null ||
    !needsClock(segment)
  ) {
    return false
  }

  const block = blockOfSegment(run, segment)
  const log = segment.logs[0]
  const exercise = block?.exercises.find((item) => item.id === log?.exerciseId)
  if (!block || block.format.kind !== 'untilDone' || !log || !exercise) {
    return false
  }

  const { metric } = targetForRound(exercise, entryPosition(block, exercise, log.index).round)
  return segment.ends.by === 'clock' || metric === 'time'
}

/** What an exercise asks for in a round, with "Max" for an open amount that has no clock. */
export function targetLine(
  exercise: Exercise,
  t: TFunction,
  unit: WeightUnit,
  options: Parameters<typeof targetText>[3] = {},
): string {
  const text = targetText(exercise, t, unit, options)
  const target = targetForRound(exercise, options.round ?? 0)
  const open = target.value === null && target.metric !== 'time' && !options.hideValue
  return [open ? t('workout.openTarget') : null, text].filter(Boolean).join(' · ')
}
