import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  alternativeExercises,
  localizedText,
  muscleWork,
  type CatalogExercise,
} from '@/data/exercises'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { choiceChip, primaryButton } from '@/lib/styles'
import { swapChoices } from '@/lib/swapChoices'
import { ExerciseFigure } from './ExerciseFigure'
import { ExerciseInstructions } from './ExerciseInstructions'

const chip = 'rounded-full border border-line px-2 py-0.5 text-detail font-medium text-ink-muted'

const sectionLabel = 'text-xs font-semibold tracking-wide text-ink uppercase'

/** Number of cells in a muscle bar, one per level. */
const MUSCLE_BAR_SEGMENTS = 4

/** Alternatives shown where one can be swapped in; the picker has the rest. */
const SWAP_CHOICES = 6
/** With nothing to swap, the rest of the alternatives come with "More". */
const ALTERNATIVES_SHOWN = 5

/** Lets an alternative take the place of the exercise. */
export type DetailsSwap = {
  /** What the user calls the exercise that would go. */
  name: string
  /** The user's answers, to offer only what fits them. */
  options: GeneratorOptions | null
  /** Called with the catalog id of the alternative on screen. */
  onUse: (exerciseId: string) => void
  /** Opens the picker, with every exercise. */
  onMore: () => void
}

function TextSection({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className={sectionLabel}>{label}</dt>
      <dd className="text-ink-muted">{text}</dd>
    </div>
  )
}

/**
 * One meter per trained muscle, primary first. Mobility work trains none, so
 * its muscles are only named.
 */
function MuscleSection({ exercise }: { exercise: CatalogExercise }) {
  const { t } = useTranslation()
  const work = muscleWork(exercise)
  const trained = work.filter(({ level }) => level > 0)

  if (trained.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
          {t('catalog.musclesInvolvedHeading')}
        </span>
        {work.map(({ muscle }) => (
          <span key={muscle} className={chip}>
            {t(`catalog.muscles.${muscle}`)}
          </span>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
        {t('catalog.musclesHeading')}
      </span>
      <ul className="flex flex-col gap-1.5">
        {trained.map(({ muscle, level }) => {
          const label = t(`catalog.muscles.${muscle}`)
          const levelLabel = t(`catalog.muscleLevels.${level}`)

          return (
            <li key={muscle} className="flex items-center gap-2 text-detail">
              <span className="w-24 shrink-0 truncate text-ink-muted sm:w-28">{label}</span>
              <span
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={MUSCLE_BAR_SEGMENTS}
                aria-valuenow={level}
                aria-valuetext={levelLabel}
                className="flex h-2 min-w-0 flex-1 gap-0.5"
              >
                {Array.from({ length: MUSCLE_BAR_SEGMENTS }, (_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={`h-full flex-1 rounded-[2px] ${
                      index < level ? 'bg-effort' : 'bg-line'
                    }`}
                  />
                ))}
              </span>
              <span
                aria-hidden="true"
                className="w-18 shrink-0 text-right font-medium whitespace-nowrap text-ink-muted"
              >
                {levelLabel}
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
  swap,
  before,
  after,
}: {
  exercise: CatalogExercise
  /** When given, alternatives are handed to the caller instead of opening in place. */
  onSelectExercise?: (exercise: CatalogExercise) => void
  /** Offers to use an open alternative instead, and shows only the closest ones. */
  swap?: DetailsSwap
  /** Controls of the exercise itself: they go while an alternative is on screen. */
  before?: ReactNode
  after?: ReactNode
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const idPrefix = useId()
  const backRef = useRef<HTMLButtonElement>(null)
  const [focusId, setFocusId] = useState<string | null>(null)
  const returnFocusId = useRef<string | null>(null)
  // Alternatives open on top of the exercise the caller passed. Keeping the root
  // id in the state lets a different exercise start a fresh trail, with no effect.
  const [view, setView] = useState<{ rootId: string; trail: CatalogExercise[] }>({
    rootId: exercise.id,
    trail: [],
  })
  const trail = view.rootId === exercise.id ? view.trail : []
  const shown = trail.at(-1) ?? exercise
  /** The exercises whose alternatives are all on screen. */
  const [allFor, setAllFor] = useState<string[]>([])
  const closest = swap
    ? swapChoices(exercise, swap.options, shown).slice(0, SWAP_CHOICES)
    : alternativeExercises(shown)
  const alternatives =
    swap || allFor.includes(shown.id) ? closest : closest.slice(0, ALTERNATIVES_SHOWN)
  // Small to the eye, with a taller area to tap.
  const alternativeChip = swap
    ? `${choiceChip(false)} relative text-left after:absolute after:-inset-x-0.5 after:-inset-y-1`
    : `${chip} transition-colors hover:border-accent hover:text-accent`

  // Focus follows the panel: the way back when an alternative opens, and the
  // alternative that was open when it closes.
  useEffect(() => {
    if (trail.length > 0) {
      backRef.current?.focus()
    } else if (returnFocusId.current) {
      document.getElementById(`${idPrefix}-alternative-${returnFocusId.current}`)?.focus()
      returnFocusId.current = null
    }
  }, [trail.length, idPrefix])

  useEffect(() => {
    if (focusId) {
      document.getElementById(`${idPrefix}-alternative-${focusId}`)?.focus()
      setFocusId(null)
    }
  }, [focusId, idPrefix])

  const showAlternative = (alternative: CatalogExercise) => {
    if (onSelectExercise) {
      onSelectExercise(alternative)
      return
    }

    setView({ rootId: exercise.id, trail: [...trail, alternative] })
  }

  const showAllAlternatives = () => {
    // The pressed button goes: the first one it brings takes the focus.
    setAllFor((previous) => [...previous, shown.id])
    setFocusId(closest[ALTERNATIVES_SHOWN]?.id ?? null)
  }

  const goBack = () => {
    returnFocusId.current = trail.at(-1)?.id ?? null
    setView({ rootId: exercise.id, trail: trail.slice(0, -1) })
  }

  return (
    <div className="flex flex-col gap-3">
      {trail.length > 0 ? (
        <div className="flex min-w-0 items-center gap-2">
          <button
            ref={backRef}
            type="button"
            onClick={goBack}
            aria-label={t('catalog.back')}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <span className="truncate text-detail font-semibold">
            {localizedText(shown.name, language)}
          </span>
        </div>
      ) : (
        before
      )}

      {findExerciseAnimation(shown.id) ? (
        <ExerciseFigure
          catalogId={shown.id}
          label={localizedText(shown.name, language)}
          className="mx-auto h-40 w-full"
        />
      ) : null}

      <p className="text-reading text-ink-muted">{localizedText(shown.description, language)}</p>

      {swap && trail.length > 0 ? (
        <button
          type="button"
          onClick={() => swap.onUse(shown.id)}
          className={`${primaryButton} w-full py-2`}
        >
          {t('catalog.useInstead', { exercise: swap.name })}
        </button>
      ) : null}

      <dl className="flex flex-col gap-2 text-detail">
        <div>
          <dt className={sectionLabel}>{t('catalog.instructions')}</dt>
          <dd className="pt-1">
            <ExerciseInstructions instructions={shown.instructions} />
          </dd>
        </div>
        {shown.benefits ? (
          <TextSection
            label={t('catalog.benefits')}
            text={localizedText(shown.benefits, language)}
          />
        ) : null}
        {shown.risks ? (
          <TextSection label={t('catalog.risks')} text={localizedText(shown.risks, language)} />
        ) : null}
      </dl>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            {t('catalog.equipmentHeading')}
          </span>
          {shown.equipment.map((equipment) => (
            <span key={equipment} className={chip}>
              {t(`catalog.equipment.${equipment}`)}
            </span>
          ))}
          {shown.optionalEquipment?.map((equipment) => (
            <span key={equipment} className={chip}>
              {t('catalog.optionalEquipment', { equipment: t(`catalog.equipment.${equipment}`) })}
            </span>
          ))}
        </div>
        <MuscleSection exercise={shown} />
        {shown.sports.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('catalog.sportsHeading')}
            </span>
            {shown.sports.map((sport) => (
              <span key={sport} className={chip}>
                {t(`catalog.sports.${sport}`)}
              </span>
            ))}
          </div>
        ) : null}
        {alternatives.length > 0 || swap ? (
          <div
            role="group"
            aria-label={t('catalog.alternativesHeading')}
            className={`flex flex-wrap items-center gap-x-1.5 ${swap ? 'gap-y-2' : 'gap-y-1.5'}`}
          >
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('catalog.alternativesHeading')}
            </span>
            {alternatives.map((alternative) => {
              const name = localizedText(alternative.name, language)

              return (
                <button
                  key={alternative.id}
                  id={`${idPrefix}-alternative-${alternative.id}`}
                  type="button"
                  onClick={() => showAlternative(alternative)}
                  className={alternativeChip}
                >
                  {name}
                </button>
              )
            })}
            {swap || closest.length > alternatives.length ? (
              <button
                type="button"
                onClick={swap ? swap.onMore : showAllAlternatives}
                className="relative px-2 py-1 text-detail font-semibold text-accent underline-offset-4 after:absolute after:-inset-x-0.5 after:-inset-y-1 hover:underline"
              >
                {t('catalog.moreAlternatives')}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {trail.length > 0 ? null : after}
    </div>
  )
}
