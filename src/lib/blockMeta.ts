import type { TFunction } from 'i18next'
import { restAfterRound, targetForRound, timedRoundSeconds } from './blockHelpers'
import type { Block, Target } from './blockModel'
import { blockPreset } from './blockPreset'
import { formatTimeSpan } from './format'
import { amountWithUnit, formatAmount } from './metrics'
import { blockSets } from './swapExercise'

/** Joins the parts of a block summary, dropping the ones that do not apply. */
export function metaLine(parts: Array<string | false>): string {
  return parts.filter((part): part is string => Boolean(part)).join(' · ')
}

/** What a block asks for besides its exercises: "4 sets · New set every 3 min". */
export function blockMeta(block: Block, t: TFunction): string {
  const { format } = block
  const count = blockSets(block) ?? 0
  const time = (key: string, seconds: number) =>
    seconds > 0 && `${t(`routines.blockMeta.${key}`)}: ${formatTimeSpan(seconds)}`
  const rounds = t('routines.blockMeta.roundCount', { count })
  /**
   * The window of a set or round holds its rest too, so it reads as when the next one starts. That
   * is only true with a next one, and with no rest added after the window.
   */
  const window = (next: string, duration: string) =>
    format.kind === 'every' &&
    (count > 1 && format.restBetweenRounds === 0
      ? t(`routines.blockMeta.${next}`, { time: formatTimeSpan(format.seconds) })
      : time(duration, format.seconds))

  switch (blockPreset(block)) {
    case 'sets':
      return metaLine([
        t('progress.setCount', { count }),
        window('nextSet', 'setDuration'),
        // The clock of a hold.
        format.kind === 'timed' && time('setDuration', timedRoundSeconds(block)),
        format.kind === 'untilDone' && time('rest', format.restBetweenRounds),
        format.kind === 'every' && time('rest', format.restBetweenRounds),
        format.kind === 'timed' && time('rest', restAfterRound(format)),
      ])
    case 'circuit':
      return metaLine([
        rounds,
        format.kind === 'every' && format.per === 'exercise'
          ? t('routines.blockMeta.nextExercise', { time: formatTimeSpan(format.seconds) })
          : window('nextRound', 'roundDuration'),
        format.kind === 'timed' && time('roundDuration', timedRoundSeconds(block)),
        format.kind === 'untilDone' && time('restBetweenExercises', format.restBetweenExercises),
        format.kind === 'timed' && time('restBetweenExercises', format.restSeconds),
        format.kind !== 'amrap' &&
          format.kind !== 'forTime' &&
          time('restBetweenRounds', restAfterRound(format)),
      ])
    case 'interval': {
      const [only] = block.exercises
      const work =
        format.kind === 'timed'
          ? formatAmount('time', format.workSeconds)
          : only
            ? formatAmount(targetForRound(only, 0).metric, targetForRound(only, 0).value)
            : ''
      return metaLine([
        `${blockSets(block)} × ${work}`,
        format.kind !== 'amrap' &&
          format.kind !== 'forTime' &&
          time('rest', restAfterRound(format)),
      ])
    }
    case 'amrap':
      return format.kind === 'amrap' ? formatTimeSpan(format.seconds) : ''
    case 'emom':
      return format.kind === 'every' ? `${format.rounds} × ${formatTimeSpan(format.seconds)}` : ''
    case 'ladder':
      return amountList(block.exercises[0]?.targets ?? [], t)
    case 'forTime':
      return metaLine([
        rounds,
        format.kind === 'forTime' &&
          Boolean(format.capSeconds) &&
          `${t('workout.timeCap')}: ${formatTimeSpan(format.capSeconds ?? 0)}`,
      ])
  }
}

/** The amounts of the rounds: "21 · 15 · 9 reps", with the word once when all of them count reps. */
export function amountList(targets: readonly Target[], t: TFunction): string {
  const onlyReps = targets.every(({ metric, value }) => metric === 'reps' && value !== null)
  return targets
    .map(({ metric, value }, index) =>
      onlyReps && index < targets.length - 1
        ? formatAmount(metric, value)
        : amountWithUnit(metric, value, t),
    )
    .join(' · ')
}
