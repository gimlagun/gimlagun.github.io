import {
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  type DefaultRoutine,
} from './defaultRoutines'
import { libraryPlans, type LibraryPlan } from './libraryPlans'

const shownRoutines = 4

/** It measures, so it is not another way to train, whatever exercises it shares. */
const testsId = 'physical-tests'

/** What a routine makes one do, without repeats. */
function exerciseIds({ blocks }: DefaultRoutine): Set<string> {
  return new Set(
    blocks.flatMap((block) => {
      if (block.kind === 'interval') return [block.catalogId]
      if (block.kind === 'sets') return [block.exercise.catalogId]
      return block.exercises.map(({ catalogId }) => catalogId)
    }),
  )
}

/** How much of two lists is in both, from 0 to 1. */
function overlap(one: Iterable<string>, other: Iterable<string>): number {
  const [a, b] = [new Set(one), new Set(other)]
  const all = new Set([...a, ...b])
  return all.size === 0 ? 0 : [...a].filter((id) => b.has(id)).length / all.size
}

/** The ready-made plans that have a routine among their sessions. */
export function plansWithRoutine(id: string): LibraryPlan[] {
  return libraryPlans.filter(({ rotation }) => rotation.includes(id))
}

function sportLikeness(routine: DefaultRoutine, other: DefaultRoutine): number {
  // Two general routines are not alike for that, as two for the same sport are.
  return routine.sports.length + other.sports.length === 0
    ? 2
    : 4 * overlap(routine.sports, other.sports)
}

/** The same routine for the gym and for home, such as `ski-strength-gym` and `ski-strength-home`. */
function samePlaceApart(routine: DefaultRoutine, other: DefaultRoutine): boolean {
  const stem = (id: string) => id.replace(/-(home|gym)$/, '')
  return stem(routine.id) === stem(other.id)
}

function sharePlan(routine: DefaultRoutine, other: DefaultRoutine): boolean {
  return plansWithRoutine(routine.id).some(({ rotation }) => rotation.includes(other.id))
}

function likeness(routine: DefaultRoutine, other: DefaultRoutine): number {
  const minutesApart = Math.abs(
    defaultRoutineEstimatedMinutes(routine) - defaultRoutineEstimatedMinutes(other),
  )
  return (
    3 * overlap(exerciseIds(routine), exerciseIds(other)) +
    sportLikeness(routine, other) +
    (sharePlan(routine, other) ? 1 : 0) +
    (samePlaceApart(routine, other) ? 2 : 0) +
    (routine.category === other.category ? 1 : 0) +
    overlap(routine.equipment, other.equipment) +
    overlap(routine.levels, other.levels) -
    Math.min(minutesApart, 30) / 30
  )
}

/**
 * The library routines most like one, best first. Only those that suit a level of its own, so that
 * nobody is sent from a beginner's routine to one for advanced users.
 */
export function similarRoutines(routine: DefaultRoutine): DefaultRoutine[] {
  return defaultRoutines
    .filter(
      (other) =>
        other.id !== routine.id &&
        other.id !== testsId &&
        other.levels.some((level) => routine.levels.includes(level)),
    )
    .map((other) => ({ other, score: likeness(routine, other) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, shownRoutines)
    .map(({ other }) => other)
}
