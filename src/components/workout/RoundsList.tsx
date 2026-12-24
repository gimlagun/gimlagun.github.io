import { useTranslation } from 'react-i18next'
import { entrySide, exerciseSides } from '@/lib/blocks'
import { exerciseLoadKind, exerciseName, exerciseTakesWeight } from '@/lib/exerciseRef'
import type { Exercise, SetEntry } from '@/lib/routines'
import { SetCard } from './SetCard'

export function RoundsList({
  rounds,
  exercises,
  entries,
  holdOf,
  onToggle,
  onUpdate,
  onStartHold,
  onResetHold,
}: {
  rounds: number
  exercises: Exercise[]
  entries: Record<string, SetEntry[]>
  /** The running hold of a set, if it is the one on the clock. */
  holdOf: (key: string, index: number) => { remaining: number } | null
  onToggle: (exercise: Exercise, entryIndex: number) => void
  onStartHold: (key: string, index: number) => void
  onResetHold: () => void
  onUpdate: (
    exerciseId: string,
    entryIndex: number,
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language

  return (
    <ol className="mt-3 flex flex-col gap-3">
      {Array.from({ length: rounds }, (_, roundIndex) => (
        <li key={roundIndex}>
          <div className="rounded-xl border border-line p-3">
            <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('workout.round')} {roundIndex + 1}
            </p>

            <ul className="mt-2 flex flex-col gap-2">
              {exercises.map((exercise) => {
                const sides = exerciseSides(exercise)
                const name = exerciseName(exercise.ref, language)

                return Array.from({ length: sides }, (_, sideIndex) => {
                  const entryIndex = roundIndex * sides + sideIndex
                  const entry = entries[exercise.id]?.[entryIndex]
                  const side = entrySide(exercise, sideIndex)

                  if (!entry) {
                    return null
                  }

                  return (
                    <li
                      key={`${exercise.id}-${sideIndex}`}
                      data-step={`${exercise.id}:${entryIndex}`}
                    >
                      <SetCard
                        title={`${name}${side ? ` · ${t(`workout.sides.${side}`)}` : ''}`}
                        name={name}
                        metric={exercise.target.metric}
                        entry={entry}
                        contextLabel={`${t('workout.round')} ${roundIndex + 1}`}
                        loadKind={exerciseLoadKind(exercise.ref)}
                        showWeight={exerciseTakesWeight(exercise.ref, entry.weightKg)}
                        hold={holdOf(exercise.id, entryIndex)}
                        onStartHold={() => onStartHold(exercise.id, entryIndex)}
                        onResetHold={onResetHold}
                        onToggle={() => onToggle(exercise, entryIndex)}
                        onChange={(patch) => onUpdate(exercise.id, entryIndex, patch)}
                      />
                    </li>
                  )
                })
              })}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  )
}
