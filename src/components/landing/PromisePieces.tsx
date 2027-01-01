import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseInstructions } from '@/components/ExerciseInstructions'
import { ExerciseThumbnail } from '@/components/ExerciseThumbnail'
import { TrendLine } from '@/components/history/TrendLine'
import { RoutineFigure } from '@/components/RoutineFigure'
import {
  createRoutineFromDefault,
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
} from '@/data/defaultRoutines'
import { exerciseCatalogById, localizedText } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatEstimate } from '@/lib/format'
import { formatLoad } from '@/lib/progressText'
import { trendShape } from '@/lib/trendShape'

/**
 * Pieces of the app with an example in them, next to what the landing page promises. They are
 * pictures: nothing in them can be pressed, and the text beside each one says what it shows.
 */
const pieceCard = 'w-full rounded-2xl border border-line bg-surface p-4 sm:p-5'

const EXERCISE = exerciseCatalogById.get('goblet-squat')
const STEPS_SHOWN = 3
const PLAN_ROUTINES = ['full-body-a', 'full-body-b'].flatMap(
  (id) => defaultRoutines.find((routine) => routine.id === id) ?? [],
)
const SETS = 3
const REPS = 10
const WEIGHTS = [
  { at: '2026-01-05', value: 10 },
  { at: '2026-01-14', value: 10 },
  { at: '2026-01-23', value: 12 },
  { at: '2026-02-02', value: 14 },
  { at: '2026-02-11', value: 14 },
  { at: '2026-02-20', value: 16 },
]
const FIRST_KG = 10
const LATEST_KG = 16
const NEXT_KG = 18

/** How an exercise is done, as its instructions say it. */
export function InstructionsPiece() {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  if (!EXERCISE) {
    return null
  }

  return (
    <div aria-hidden="true" className={`${pieceCard} flex items-start gap-4`}>
      <ExerciseThumbnail catalogId={EXERCISE.id} className="h-36 w-20 sm:h-40 sm:w-32" />
      <div className="min-w-0 text-detail">
        <p className="mb-1 text-reading font-semibold">{localizedText(EXERCISE.name, language)}</p>
        <ExerciseInstructions
          instructions={{ steps: EXERCISE.instructions.steps.slice(0, STEPS_SHOWN) }}
        />
      </div>
    </div>
  )
}

/** The next session of a plan, as the home shows it. */
export function NextSessionPiece() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const [last, next] = PLAN_ROUTINES
  const routine = useMemo(() => next && createRoutineFromDefault(next, language), [next, language])
  if (!last || !next || !routine) {
    return null
  }

  return (
    <div aria-hidden="true" className={`${pieceCard} flex items-center gap-4`}>
      <RoutineFigure routine={routine} className="size-20 sm:size-24" />
      <div className="min-w-0">
        <p className="text-detail font-medium text-ink-muted">{t('plans.nextUp')}</p>
        <p className="text-heading font-semibold tracking-tight">
          {localizedText(next.name, language)}
          <span className="text-detail font-medium tracking-normal whitespace-nowrap tabular-nums">
            {' · '}
            {formatEstimate(defaultRoutineEstimatedMinutes(next) * 60)}
          </span>
        </p>
        <p className="mt-1 text-detail text-ink-muted">
          {t('plans.lastTime', {
            routine: localizedText(last.name, language),
            when: t('plans.daysAgo', { count: 2 }),
          })}
        </p>
      </div>
    </div>
  )
}

/** The line of an exercise, and the next weight with its reason. */
export function ProgressPiece() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  if (!EXERCISE) {
    return null
  }

  return (
    <div aria-hidden="true" className={`${pieceCard} flex flex-col gap-4`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-reading font-semibold">{localizedText(EXERCISE.name, language)}</p>
        <p className="shrink-0 text-detail font-semibold text-effort-strong tabular-nums">
          +{formatLoad(LATEST_KG - FIRST_KG, unit)}
        </p>
      </div>
      <div className="flex items-stretch gap-3 text-detail tabular-nums">
        <span className="self-end text-ink-muted">{formatLoad(FIRST_KG, unit)}</span>
        <TrendLine points={trendShape(WEIGHTS).points} className="my-2 h-20 min-w-0 flex-1" />
        <span className="font-semibold">{formatLoad(LATEST_KG, unit)}</span>
      </div>
      <p className="rounded-lg bg-accent-soft px-3 py-2 text-detail">
        {t('workout.nextStep.allSets', { count: SETS, reps: REPS })}:{' '}
        <span className="font-semibold">
          {t('workout.nextStep.load', { weight: formatLoad(NEXT_KG, unit) })}
        </span>
      </p>
    </div>
  )
}
