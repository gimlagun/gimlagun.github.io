import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { alternativeExercises } from '@/data/exercises'
import { catalogExercise, exerciseName } from '@/lib/exerciseRef'
import { exerciseFitsOptions, swapFitsOptions, type GeneratorOptions } from '@/lib/planGenerator'
import type { Exercise } from '@/lib/blockModel'
import { ExerciseCatalogPicker } from './ExerciseCatalogPicker'

/** Picks a replacement: the closest alternatives first, then the rest of the catalog. */
export function ExerciseSwapPicker({
  exercise,
  options = null,
  onClose,
  onSelect,
}: {
  /** The exercise to replace; null keeps the picker closed. */
  exercise: Exercise | null
  /** The plan's answers, to offer only what fits the equipment, level and limits. */
  options?: GeneratorOptions | null
  onClose: () => void
  /** Called with the catalog id, just before `onClose`. */
  onSelect: (exerciseId: string) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const current = exercise ? catalogExercise(exercise.ref) : undefined
  const suggested = useMemo(
    () =>
      current
        ? alternativeExercises(current).filter(
            (entry) => !options || swapFitsOptions(current, entry, options),
          )
        : [],
    [current, options],
  )
  const fits = useMemo(
    () =>
      options
        ? (entry: Parameters<typeof exerciseFitsOptions>[0]) => exerciseFitsOptions(entry, options)
        : undefined,
    [options],
  )

  return (
    <ExerciseCatalogPicker
      open={exercise !== null}
      title={
        exercise
          ? t('planImport.swapExercise', { exercise: exerciseName(exercise.ref, language) })
          : undefined
      }
      suggested={suggested}
      excludeId={current?.id}
      fits={fits}
      onClose={onClose}
      onSelect={(entry) => onSelect(entry.id)}
    />
  )
}
