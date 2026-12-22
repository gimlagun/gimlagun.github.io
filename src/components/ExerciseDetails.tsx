import { useTranslation } from 'react-i18next'
import {
  alternativeExercises,
  localizedText,
  muscleWork,
  type CatalogExercise,
  type MuscleId,
} from '@/data/exercises'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { ExerciseFigure } from './ExerciseFigure'

const chip = 'rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted'

/** Number of cells in a muscle bar. */
const MUSCLE_BAR_SEGMENTS = 10

function TextSection({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-ink uppercase">{label}</dt>
      <dd className="text-ink-muted">{text}</dd>
    </div>
  )
}

/** Game-style stat bars: one meter per worked muscle, primary first. */
function MuscleBars({ muscles }: { muscles: MuscleId[] }) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
        {t('catalog.musclesHeading')}
      </span>
      <ul className="flex flex-col gap-1.5">
        {muscleWork(muscles).map(({ muscle, level }) => {
          const label = t(`catalog.muscles.${muscle}`)
          const filled = Math.round((level / 100) * MUSCLE_BAR_SEGMENTS)

          return (
            <li key={muscle} className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 truncate text-ink-muted sm:w-28">{label}</span>
              <span
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={level}
                className="flex h-2 min-w-0 flex-1 gap-0.5"
              >
                {Array.from({ length: MUSCLE_BAR_SEGMENTS }, (_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={`h-full flex-1 rounded-[2px] ${
                      index < filled ? 'bg-accent' : 'bg-line'
                    }`}
                  />
                ))}
              </span>
              <span className="w-6 shrink-0 text-right font-medium text-ink-muted tabular-nums">
                {level}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Everything the catalog knows about one exercise: figure, text and tags. */
export function ExerciseDetails({
  exercise,
  onSelectExercise,
}: {
  exercise: CatalogExercise
  /** When given, alternatives become buttons that open that exercise. */
  onSelectExercise?: (exercise: CatalogExercise) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const alternatives = alternativeExercises(exercise)

  return (
    <div className="flex flex-col gap-3">
      {findExerciseAnimation(exercise.id) ? (
        <ExerciseFigure
          catalogId={exercise.id}
          label={localizedText(exercise.name, language)}
          className="mx-auto h-40 w-full"
        />
      ) : null}

      <p className="text-sm text-ink-muted">{localizedText(exercise.description, language)}</p>

      <dl className="flex flex-col gap-2 text-sm">
        {exercise.benefits ? (
          <TextSection
            label={t('catalog.benefits')}
            text={localizedText(exercise.benefits, language)}
          />
        ) : null}
        {exercise.risks ? (
          <TextSection label={t('catalog.risks')} text={localizedText(exercise.risks, language)} />
        ) : null}
        {exercise.instructions ? (
          <TextSection
            label={t('catalog.instructions')}
            text={localizedText(exercise.instructions, language)}
          />
        ) : null}
      </dl>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            {t('catalog.equipmentHeading')}
          </span>
          {exercise.equipment.map((equipment) => (
            <span key={equipment} className={chip}>
              {t(`catalog.equipment.${equipment}`)}
            </span>
          ))}
        </div>
        <MuscleBars muscles={exercise.muscles} />
        {exercise.sports.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('catalog.sportsHeading')}
            </span>
            {exercise.sports.map((sport) => (
              <span key={sport} className={chip}>
                {t(`catalog.sports.${sport}`)}
              </span>
            ))}
          </div>
        ) : null}
        {alternatives.length > 0 ? (
          <div
            role="group"
            aria-label={t('catalog.alternativesHeading')}
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('catalog.alternativesHeading')}
            </span>
            {alternatives.map((alternative) => {
              const name = localizedText(alternative.name, language)

              return onSelectExercise ? (
                <button
                  key={alternative.id}
                  type="button"
                  onClick={() => onSelectExercise(alternative)}
                  className={`${chip} transition-colors hover:border-accent hover:text-accent`}
                >
                  {name}
                </button>
              ) : (
                <span key={alternative.id} className={chip}>
                  {name}
                </span>
              )
            })}
          </div>
        ) : null}
      </div>
    </div>
  )
}
