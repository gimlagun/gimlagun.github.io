import { useTranslation } from 'react-i18next'
import type { Exercise, SetEntry } from '@/lib/routines'
import { SetCard } from './SetCard'

export function RoundsList({
  rounds,
  exercises,
  entries,
  restAfterExercise,
  onToggle,
  onUpdate,
}: {
  rounds: number
  exercises: Exercise[]
  entries: Record<string, SetEntry[]>
  restAfterExercise: (exerciseIndex: number, roundIndex: number) => number
  onToggle: (exercise: Exercise, roundIndex: number, restSeconds: number) => void
  onUpdate: (
    exerciseId: string,
    roundIndex: number,
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) => void
}) {
  const { t } = useTranslation()

  return (
    <ol className="mt-3 flex flex-col gap-3">
      {Array.from({ length: rounds }, (_, roundIndex) => (
        <li key={roundIndex}>
          <div className="rounded-xl border border-line p-3">
            <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('workout.round')} {roundIndex + 1}
            </p>

            <ul className="mt-2 flex flex-col gap-2">
              {exercises.map((exercise, exerciseIndex) => {
                const entry = entries[exercise.id]?.[roundIndex]
                if (!entry) {
                  return null
                }

                return (
                  <li key={exercise.id}>
                    <SetCard
                      title={exercise.name}
                      name={exercise.name}
                      metric={exercise.target.metric}
                      entry={entry}
                      contextLabel={`${t('workout.round')} ${roundIndex + 1}`}
                      onToggle={() =>
                        onToggle(exercise, roundIndex, restAfterExercise(exerciseIndex, roundIndex))
                      }
                      onChange={(patch) => onUpdate(exercise.id, roundIndex, patch)}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  )
}
