import { useTranslation } from 'react-i18next'
import { useNow } from '@/hooks/useNow'
import { exerciseName } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import { phaseAt, type RoundPhase } from '@/lib/roundPhases'
import type { ActiveWorkout } from '@/lib/routines'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { activityRemaining } from '@/lib/workoutClock'

/** The exercise to do right now inside a round, or the next one while changing over. */
function PhaseCall({ phases, elapsedSeconds }: { phases: RoundPhase[]; elapsedSeconds: number }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { index, working, changesAt } = phaseAt(phases, elapsedSeconds)
  const phase = working ? phases[index] : phases[index + 1]

  const label = ({ exercise, side }: RoundPhase) =>
    `${exerciseName(exercise.ref, language)}${side ? ` · ${t(`workout.sides.${side}`)}` : ''}`

  if (!phase || changesAt === null) {
    return (
      <p aria-live="polite" className="text-xl font-semibold display:text-[4rem]">
        {t('workout.rest')}
      </p>
    )
  }

  const { exercise } = phase
  const next = working ? phases[index + 1] : undefined

  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="min-w-0">
        <p
          aria-live="polite"
          className="text-xl font-semibold display:text-[4rem] display:leading-tight"
        >
          {working ? '' : `${t('workout.next')}: `}
          {label(phase)} · {formatMetricValue(exercise.target.metric, exercise.target.value)}
          {exercise.perSide && !phase.side ? ` ${t('routines.perSide')}` : ''}
        </p>
        {next ? (
          <p className="text-sm text-ink-muted display:text-2xl">
            {t('workout.next')}: {label(next)}
          </p>
        ) : null}
      </div>
      <p className="font-mono text-3xl font-semibold tabular-nums display:text-[5rem]">
        {formatDuration(Math.ceil(changesAt - elapsedSeconds))}
      </p>
    </div>
  )
}

/** The clock of one timed round: idle until Start, then the workout's activity. */
export function RoundCountdown({
  workout,
  blockId,
  roundIndex,
  seconds,
  phases,
  onStart,
  onRestart,
}: {
  workout: ActiveWorkout
  blockId: string
  roundIndex: number
  seconds: number
  /** Exercises called out by the clock; null when the round runs at the user's pace. */
  phases: RoundPhase[] | null
  onStart: () => void
  onRestart: () => void
}) {
  const { t } = useTranslation()
  const now = useNow()
  const activity = workout.activity
  const active =
    activity?.kind === 'round' && activity.blockId === blockId && activity.roundIndex === roundIndex

  const remaining = active ? (activityRemaining(workout, now) ?? seconds) : seconds
  const elapsedSeconds = Math.max(0, seconds - remaining)

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3 py-2">
      {phases ? <PhaseCall phases={phases} elapsedSeconds={elapsedSeconds} /> : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className={
            phases
              ? 'text-sm text-ink-muted tabular-nums display:text-2xl'
              : 'font-mono text-2xl font-semibold tabular-nums display:text-[5rem]'
          }
        >
          {phases ? `${t('workout.round')}: ` : ''}
          {formatDuration(Math.ceil(remaining))}
        </p>
        <div className="flex items-center gap-2">
          {active ? (
            <button type="button" onClick={onRestart} className={compactButton}>
              {t('workout.restartRound')}
            </button>
          ) : (
            <button
              type="button"
              onClick={onStart}
              aria-label={`${t('workout.now')} · ${t('workout.startTimer')}`}
              className={compactPrimaryButton}
            >
              {t('workout.startTimer')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
