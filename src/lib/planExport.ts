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
  plan: Pick<TrainingPlan, 'name' | 'description' | 'routineIds' | 'timesPerWeek'>,
  routines: readonly Routine[],
): PlanSource {
  const own = plan.routineIds.flatMap((routineId) => {
    const routine = routines.find(({ id }) => id === routineId)
    return routine ? [routine] : []
  })

  return {
    planSourceVersion: 2,
    name: plan.name,
    ...(plan.description ? { description: plan.description } : {}),
    timesPerWeek: plan.timesPerWeek,
    days: own.map(({ name }) => ({ routine: name })),
    routines: own.filter(({ blocks }) => blocks.length > 0).map(exportRoutine),
  }
}

/** The plan under review, with the user's edits. Untouched library days stay library days. */
export function exportReview(
  source: PlanSource,
  compiled: CompiledPlanSource,
  swaps: PlanSwaps,
): PlanSource {
  const routines = new Map<string, PlanSourceRoutine>()

  const days = source.days.map((day, index): PlanSourceDay => {
    const key = planSwapKey(day)
    const name = compiled.days[index]?.routineName ?? null
    const edited = (swaps[key]?.length ?? 0) > 0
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
    return { routine: name }
  })

  return {
    planSourceVersion: 2,
    name: compiled.plan.name,
    ...(compiled.plan.description ? { description: compiled.plan.description } : {}),
    timesPerWeek: source.timesPerWeek,
    days,
    routines: [...routines.values()],
  }
}

/** The answer without the routines it repeats as they are, so their days keep the user's own. */
export function withoutUnchangedRoutines(answer: PlanSource, current: PlanSource): PlanSource {
  // Validation writes the fields of both in the same order.
  const checked = validatePlanSource(
    current,
    current.days.flatMap((day) => ('routine' in day ? [day.routine] : [])),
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
