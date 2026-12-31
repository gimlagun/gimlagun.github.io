import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { defaultRoutineEstimatedMinutes, defaultRoutines } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import type { EquipmentPresetId } from '@/data/planTemplates'
import { useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import { formatEstimate } from '@/lib/format'
import { isStandalone } from '@/lib/installPrompt'
import {
  defaultStarterAnswers,
  loadStarterAnswers,
  saveStarterAnswers,
  starterMinutes,
  starterRoutines,
  type StarterAnswers,
} from '@/lib/starter'
import { choiceChip, primaryButton, secondaryButton } from '@/lib/styles'

const EQUIPMENT_ORDER = ['full-gym', 'home', 'none'] as const satisfies readonly EquipmentPresetId[]

const linkClass = 'text-detail font-medium text-accent underline-offset-4 hover:underline'

/** First-run home: two answers, preselected, and three routines to start with one tap. */
export function StarterPicker() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const start = useStartLibraryRoutine()
  const [answers, setAnswers] = useState<StarterAnswers>(
    () => loadStarterAnswers() ?? defaultStarterAnswers,
  )
  const matches = starterRoutines(answers)

  function update(next: StarterAnswers) {
    setAnswers(next)
    saveStarterAnswers(next)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-detail font-semibold">{t('home.equipment')}</legend>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={answers.equipment === id}
                onClick={() => update({ ...answers, equipment: id })}
                className={choiceChip(answers.equipment === id)}
              >
                {t(`home.equipmentPresets.${id}`)}
              </button>
            ))}
          </div>
          <p className="text-detail text-ink-muted">
            {t(`home.equipmentHint.${answers.equipment}`)}
          </p>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-detail font-semibold">{t('home.time')}</legend>
          <div className="flex flex-wrap gap-2">
            {starterMinutes.map((minutes) => (
              <button
                key={minutes}
                type="button"
                aria-pressed={answers.minutes === minutes}
                onClick={() => update({ ...answers, minutes })}
                className={choiceChip(answers.minutes === minutes)}
              >
                {t('planGenerator.minutes', { count: minutes })}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <section aria-labelledby="starter-matches" className="flex flex-col gap-3">
        <h2 id="starter-matches" className="text-heading font-semibold tracking-tight">
          {t('home.matches')}
        </h2>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {matches.map((routine) => {
            const name = localizedText(routine.name, language)
            return (
              <li key={routine.id}>
                <article className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-4">
                  <h3 className="text-reading font-semibold tracking-tight">{name}</h3>
                  <p className="text-reading text-ink-muted">
                    {localizedText(routine.purpose, language)}
                  </p>
                  <p className="text-detail font-medium">
                    {routine.levels.map((level) => t(`library.levels.${level}`)).join(', ')}
                    {' · '}
                    {formatEstimate(defaultRoutineEstimatedMinutes(routine) * 60)}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => start(routine.id)}
                      aria-label={t('home.startRoutine', { routine: name })}
                      className={primaryButton}
                    >
                      {t('routines.start')}
                    </button>
                    <Link to={`/library/${routine.id}`} className={secondaryButton}>
                      {t('home.seeExercises')}
                    </Link>
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      </section>

      <p className="flex flex-wrap gap-x-5 gap-y-2">
        <Link to="/library" className={linkClass}>
          {t('home.seeAll', { count: defaultRoutines.length })}
        </Link>
        <Link to="/routines/generate" className={linkClass}>
          {t('routineGenerator.page.title')}
        </Link>
        <Link to="/routines/new" className={linkClass}>
          {t('home.createOwn')}
        </Link>
        <Link to="/plans/generate" className={linkClass}>
          {t('home.planWeek')}
        </Link>
        {isStandalone() ? (
          <Link to="/shared" className={linkClass}>
            {t('sharedRoutine.pasteLink')}
          </Link>
        ) : null}
      </p>
    </div>
  )
}
