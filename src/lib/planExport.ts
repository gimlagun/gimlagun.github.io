import {
  normalizeExerciseQuery,
  validatePlanSource,
  type CompiledPlanSource,
  type PlanSource,
  type PlanSourceDay,
  type PlanSourceRoutine,
} from './planSource'
import { exportFormatBlock } from './planBlock'
import { planSwapKey, type PlanSwaps } from './planSwaps'
import type { TrainingPlan } from './plans'
import type { Routine, RoutineInput } from './routines'

/** A routine as a plan source. */
export function exportRoutine(
  routine: Pick<RoutineInput, 'name' | 'description' | 'blocks'>,
): PlanSourceRoutine {
  return {
    name: routine.name,
    ...(routine.description ? { description: routine.description } : {}),
    blocks: routine.blocks.map(exportFormatBlock),
  }
}

/** A saved plan, for a prompt. A routine without blocks is only named by its days. */
export function exportPlan(
  plan: Pick<TrainingPlan, 'name' | 'description' | 'days'>,
  routines: readonly Routine[],
): PlanSource {
  const days = plan.days.flatMap(({ weekday, routineId }) => {
    const routine = routines.find(({ id }) => id === routineId)
    return routine ? [{ weekday, routine }] : []
  })

  return {
    planSourceVersion: 2,
    name: plan.name,
    ...(plan.description ? { description: plan.description } : {}),
    days: days.map(({ weekday, routine }) => ({ weekday, routine: routine.name })),
    routines: [...new Set(days.map(({ routine }) => routine))]
      .filter(({ blocks }) => blocks.length > 0)
      .map(exportRoutine),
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
    if (!routine) {
      return day
    }

    routines.set(name, exportRoutine(routine))
    return { weekday: day.weekday, routine: name }
  })

  return {
    planSourceVersion: 2,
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
