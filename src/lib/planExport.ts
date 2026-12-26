import { exerciseCatalogId, exerciseName } from './exerciseRef'
import {
  normalizeExerciseQuery,
  validatePlanSource,
  type CompiledPlanSource,
  type PlanSource,
  type PlanSourceBlock,
  type PlanSourceDay,
  type PlanSourceExercise,
  type PlanSourceRoutine,
} from './planSource'
import { planSwapKey, type PlanSwaps } from './planSwaps'
import type { TrainingPlan } from './plans'
import type { Exercise, Metric, Routine, RoutineBlock, RoutineInput } from './routines'

const METRIC_FIELDS = {
  reps: 'reps',
  time: 'seconds',
  distance: 'meters',
  calories: 'calories',
} as const satisfies Record<Metric, keyof PlanSourceExercise>

function exportExercise({ ref, target }: Exercise): PlanSourceExercise {
  return {
    exercise: exerciseCatalogId(ref) ?? exerciseName(ref, 'en'),
    [METRIC_FIELDS[target.metric]]: target.value,
    ...(target.weightKg === null ? {} : { weightKg: target.weightKg }),
  }
}

function exportBlock(block: RoutineBlock): PlanSourceBlock | null {
  switch (block.kind) {
    case 'sets':
      return {
        kind: 'sets',
        ...exportExercise(block.exercise),
        sets: block.sets,
        restSeconds: block.restSeconds,
        ...(block.setDurationSeconds === null
          ? {}
          : { setDurationSeconds: block.setDurationSeconds }),
      }
    case 'circuit':
      return {
        kind: 'circuit',
        rounds: block.rounds,
        exercises: block.exercises.map(exportExercise),
        restBetweenExercisesSeconds: block.restBetweenExercisesSeconds,
        restBetweenRoundsSeconds: block.restBetweenRoundsSeconds,
        ...(block.roundDurationSeconds === null
          ? {}
          : { roundDurationSeconds: block.roundDurationSeconds }),
      }
    case 'interval':
      return {
        kind: 'interval',
        ...(block.name ? { name: block.name } : {}),
        rounds: block.rounds,
        ...(block.work.metric === 'time'
          ? { workSeconds: block.work.value }
          : { workMeters: block.work.value }),
        restSeconds: block.restSeconds,
      }
    case 'amrap':
      return {
        kind: 'amrap',
        durationSeconds: block.durationSeconds,
        exercises: block.exercises.map(exportExercise),
      }
    // The plan source has no words for these: the routine can only be named.
    case 'emom':
    case 'ladder':
    case 'forTime':
      return null
  }
}

/** A routine as a plan source, or null when one of its blocks has no equivalent there. */
export function exportRoutine(
  routine: Pick<RoutineInput, 'name' | 'description' | 'blocks'>,
): PlanSourceRoutine | null {
  const blocks = routine.blocks.map(exportBlock)
  return blocks.length > 0 && blocks.every((block) => block !== null)
    ? {
        name: routine.name,
        ...(routine.description ? { description: routine.description } : {}),
        blocks,
      }
    : null
}

/** A saved plan, for a prompt. Routines the format cannot hold are only named by their days. */
export function exportPlan(
  plan: Pick<TrainingPlan, 'name' | 'description' | 'days'>,
  routines: readonly Routine[],
): PlanSource {
  const days = plan.days.flatMap(({ weekday, routineId }) => {
    const routine = routines.find(({ id }) => id === routineId)
    return routine ? [{ weekday, routine }] : []
  })

  return {
    planSourceVersion: 1,
    name: plan.name,
    ...(plan.description ? { description: plan.description } : {}),
    days: days.map(({ weekday, routine }) => ({ weekday, routine: routine.name })),
    routines: [...new Set(days.map(({ routine }) => routine))].flatMap(
      (routine) => exportRoutine(routine) ?? [],
    ),
  }
}

/** The plan under review, with the user's edits. Untouched library days stay library days. */
export function exportReview(
  source: PlanSource,
  compiled: CompiledPlanSource,
  swaps: PlanSwaps,
): PlanSource {
  const routines = new Map<string, PlanSourceRoutine>()

  const days = source.days.map((day): PlanSourceDay => {
    const key = planSwapKey(day)
    const name = compiled.days.find(({ weekday }) => weekday === day.weekday)?.routineName ?? null
    const edited = key !== null && (swaps[key]?.length ?? 0) > 0
    if (name === null || ('library' in day && !edited)) {
      return day
    }

    const routine = compiled.routines.find(
      (entry) => normalizeExerciseQuery(entry.name) === normalizeExerciseQuery(name),
    )
    const exported = routine ? exportRoutine(routine) : null
    if (!exported) {
      return day
    }

    routines.set(name, exported)
    return { weekday: day.weekday, routine: name }
  })

  return {
    planSourceVersion: 1,
    name: compiled.plan.name,
    ...(compiled.plan.description ? { description: compiled.plan.description } : {}),
    days,
    routines: [...routines.values()],
  }
}

/** The answer without the routines it repeats as they are, so their days keep the user's own. */
export function withoutUnchangedRoutines(answer: PlanSource, current: PlanSource): PlanSource {
  // Validation writes the fields of both in the same order.
  const checked = validatePlanSource(
    current,
    current.days.flatMap((day) => ('routine' in day && day.routine ? [day.routine] : [])),
  )
  if (!checked.ok) {
    return answer
  }

  const blocksByName = new Map(
    checked.source.routines.map(({ name, blocks }) => [
      normalizeExerciseQuery(name),
      JSON.stringify(blocks),
    ]),
  )
  return {
    ...answer,
    routines: answer.routines.filter(
      ({ name, blocks }) =>
        blocksByName.get(normalizeExerciseQuery(name)) !== JSON.stringify(blocks),
    ),
  }
}
