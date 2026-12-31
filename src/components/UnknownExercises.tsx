import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseCatalog, exerciseCatalogById, localizedText } from '@/data/exercises'
import {
  resolveCatalogExercise,
  suggestCatalogExercises,
  type ExerciseOverride,
} from '@/lib/planSource'
import { compactButton, inputField } from '@/lib/styles'
import { ExerciseCatalogPicker } from './ExerciseCatalogPicker'

/** The exercises an AI named and the catalog does not settle by itself, each with its choice. */
export function UnknownExercises({
  names,
  choices,
  onChoose,
}: {
  names: readonly string[]
  /** By name; one without a choice stays as it is written. */
  choices: Record<string, ExerciseOverride>
  onChoose: (name: string, choice: ExerciseOverride) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  /** The AI's name of the exercise being looked up in the whole catalog. */
  const [searching, setSearching] = useState<string | null>(null)

  if (names.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-detail font-semibold">{t('planImport.exercisesTitle')}</h3>
      <ul className="flex flex-col gap-2">
        {names.map((name) => {
          const choice = choices[name] ?? 'free'
          const chosen = exerciseCatalogById.get(choice)
          const resolution = resolveCatalogExercise(exerciseCatalog, name)
          const suggestions =
            resolution.kind === 'ambiguous'
              ? resolution.candidates
              : suggestCatalogExercises(exerciseCatalog, name)
          const candidates =
            chosen && !suggestions.includes(chosen) ? [chosen, ...suggestions] : suggestions

          return (
            <li
              key={name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-detail font-medium">{name}</p>
                <p className="text-detail text-ink-muted">
                  {chosen ? t('planImport.matchedHint') : t('planImport.unknownHint')}
                </p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <select
                  aria-label={t('planImport.chooseExercise', { exercise: name })}
                  value={choice}
                  onChange={(event) => onChoose(name, event.target.value)}
                  className={`${inputField} min-w-0 flex-1 sm:w-64 sm:flex-none`}
                >
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {localizedText(candidate.name, language)}
                    </option>
                  ))}
                  <option value="free">{t('planImport.keepFreeText')}</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSearching(name)}
                  aria-label={t('planImport.searchExercise', { exercise: name })}
                  className={compactButton}
                >
                  {t('planImport.search')}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <ExerciseCatalogPicker
        open={searching !== null}
        title={searching ? t('planImport.chooseExercise', { exercise: searching }) : undefined}
        onClose={() => setSearching(null)}
        onSelect={(entry) => {
          if (searching) {
            onChoose(searching, entry.id)
          }
        }}
      />
    </div>
  )
}
