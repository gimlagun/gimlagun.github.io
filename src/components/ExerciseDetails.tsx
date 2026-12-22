import { useTranslation } from 'react-i18next'
import { alternativeExercises, localizedText, type CatalogExercise } from '@/data/exercises'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { ExerciseFigure } from './ExerciseFigure'

const chip = 'rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted'

function TextSection({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-ink uppercase">{label}</dt>
      <dd className="text-ink-muted">{text}</dd>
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
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            {t('catalog.musclesHeading')}
          </span>
          {exercise.muscles.map((muscle) => (
            <span key={muscle} className={chip}>
              {t(`catalog.muscles.${muscle}`)}
            </span>
          ))}
        </div>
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
