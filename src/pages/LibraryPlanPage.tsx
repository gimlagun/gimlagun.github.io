import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import {
  libraryPlanById,
  libraryPlanEquipment,
  libraryPlanLongestMinutes,
  libraryPlanRoutines,
} from '@/data/libraryPlans'
import { defaultRoutineEstimatedMinutes } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { formatEstimate } from '@/lib/format'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { defaultWeekdays, mapRotation } from '@/lib/planDays'
import type { PlanSource } from '@/lib/planSource'
import { hashString } from '@/lib/random'
import { primaryButton, secondaryButton } from '@/lib/styles'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

export function LibraryPlanPage() {
  const { t, i18n } = useTranslation()
  const { libraryPlanId } = useParams()
  const language = i18n.resolvedLanguage ?? i18n.language

  const plan = libraryPlanId ? libraryPlanById(libraryPlanId) : undefined
  const [weekdays, setWeekdays] = useState<number[]>(() =>
    defaultWeekdays(Math.min(...(plan?.dayCounts ?? [3]))),
  )

  if (!plan) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('library.planNotFound')}</h1>
        <Link to="/library" className={primaryButton}>
          {t('library.backToLibrary')}
        </Link>
      </div>
    )
  }

  const routines = libraryPlanRoutines(plan)
  const longestMinutes = libraryPlanLongestMinutes(plan)
  const equipment = libraryPlanEquipment(plan)

  const source: PlanSource = {
    planSourceVersion: 1,
    name: localizedText(plan.name, language),
    description: localizedText(plan.description, language),
    days: mapRotation(plan.rotation, weekdays).map(({ weekday, item }) => ({
      weekday,
      library: item,
    })),
    routines: [],
  }

  const generatorOptions: GeneratorOptions = {
    goal: plan.goals[0] ?? 'fitness',
    sport: null,
    experience: plan.levels[0] ?? 'beginner',
    weekdays,
    sessionMinutes: longestMinutes,
    equipment,
    easeOn: [],
  }

  function toggleWeekday(weekday: number) {
    setWeekdays((previous) =>
      previous.includes(weekday)
        ? previous.length > 1
          ? previous.filter((entry) => entry !== weekday)
          : previous
        : [...previous, weekday].sort((a, b) => a - b),
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {localizedText(plan.name, language)}
          </h1>
          <p className="mt-2 text-ink-muted">{localizedText(plan.description, language)}</p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium text-ink-muted">
            {plan.goals.map((goal) => (
              <span key={goal} className="rounded-full border border-line px-2.5 py-0.5">
                {t(`planGenerator.goals.${goal}`)}
              </span>
            ))}
            {plan.levels.map((level) => (
              <span key={level} className="rounded-full border border-line px-2.5 py-0.5">
                {t(`library.levels.${level}`)}
              </span>
            ))}
            {equipment.map((item) => (
              <span key={item} className="rounded-full border border-line px-2.5 py-0.5">
                {t(`catalog.equipment.${item}`)}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/library" className={secondaryButton}>
            {t('library.backToLibrary')}
          </Link>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('library.planRotation')}</h2>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
          {routines.map((routine) => (
            <li
              key={routine.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <Link
                to={`/library/${routine.id}`}
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                {localizedText(routine.name, language)}
              </Link>
              <span className="text-xs text-ink-muted tabular-nums">
                {formatEstimate(defaultRoutineEstimatedMinutes(routine) * 60)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          {t('library.planLongest', { minutes: longestMinutes })}
        </p>
      </section>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-xl font-semibold tracking-tight">
          {t('library.planWeekdays')}
        </legend>
        <p className="text-sm text-ink-muted">{t('library.planWeekdaysHint')}</p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((weekday) => {
            const selected = weekdays.includes(weekday)

            return (
              <button
                key={weekday}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleWeekday(weekday)}
                className={
                  selected
                    ? 'rounded-full bg-accent px-3 py-1.5 text-sm font-medium text-on-accent'
                    : 'rounded-full border border-line px-3 py-1.5 text-sm font-medium text-ink-muted'
                }
              >
                {t(`planWeek.weekdays.${weekday}`)}
              </button>
            )
          })}
        </div>
      </fieldset>

      <PlanSourcePreview
        source={source}
        targetMinutes={longestMinutes}
        generator={{ options: generatorOptions, seed: hashString(plan.id) }}
        renderDayAction={(_, day) =>
          'library' in day ? (
            <p className="text-xs text-ink-muted">
              {t('library.planDayFromLibrary')}{' '}
              <Link
                to={`/library/${day.library}`}
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                {day.library}
              </Link>
            </p>
          ) : null
        }
      />
    </div>
  )
}
