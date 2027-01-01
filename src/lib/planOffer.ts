import { materializeLibraryRoutine } from '@/data/defaultRoutines'
import {
  libraryPlanEquipment,
  libraryPlanLongestMinutes,
  libraryPlanRoutines,
  libraryPlans,
  libraryPlanSports,
  type LibraryPlan,
} from '@/data/libraryPlans'
import { libraryRoutineFitsOptions, type GeneratorOptions } from './planGenerator'
import type { PlanGeneratorConfig, TrainingPlan } from './plans'
import { hashString } from './random'
import type { Routine, RoutineInput } from './routines'

/** What a ready-made plan answers to the generator's questions, for Refresh and suggestions. */
export function libraryPlanConfig(plan: LibraryPlan, timesPerWeek: number): PlanGeneratorConfig {
  const goal = plan.goals[0] ?? 'fitness'
  return {
    options: {
      goal,
      sport: goal === 'sport' ? (libraryPlanSports(plan)[0] ?? null) : null,
      experience: plan.levels[0] ?? 'beginner',
      timesPerWeek,
      sessionMinutes: libraryPlanLongestMinutes(plan),
      equipment: libraryPlanEquipment(plan),
      easeOn: [],
    },
    seed: hashString(plan.id),
    custom: false,
  }
}

/** The fewest times a week a ready-made plan is meant for. */
export function libraryPlanTimes(plan: LibraryPlan): number {
  return Math.min(...plan.dayCounts)
}

export type PlanOffer =
  /** One the user has and does not follow now. */
  { kind: 'saved'; plan: TrainingPlan } | { kind: 'ready-made'; plan: LibraryPlan }

/**
 * The plan to offer after a workout: one of the user's own with that routine, else the ready-made
 * one that suits their answers best, as long as they can do every session of it.
 */
export function planOfferFor(
  routine: Pick<Routine, 'id' | 'libraryRoutineId'>,
  plans: readonly TrainingPlan[],
  options: GeneratorOptions,
): PlanOffer | null {
  const saved = plans.findLast(({ routineIds }) => routineIds.includes(routine.id))
  if (saved) {
    return { kind: 'saved', plan: saved }
  }

  const { libraryRoutineId } = routine
  if (!libraryRoutineId) {
    return null
  }

  const mismatch = (plan: LibraryPlan) =>
    (plan.levels.includes(options.experience) ? 0 : 3) +
    (plan.onlyByChoice ? 3 : 0) +
    Math.abs(libraryPlanLongestMinutes(plan) - options.sessionMinutes) / 10
  const [best] = libraryPlans
    .filter(
      (plan) =>
        plan.rotation.includes(libraryRoutineId) &&
        libraryPlanRoutines(plan).every((item) => libraryRoutineFitsOptions(item, options)),
    )
    .sort((a, b) => mismatch(a) - mismatch(b))

  return best ? { kind: 'ready-made', plan: best } : null
}

/** The user's routines for a ready-made plan, in order, adding the ones they do not have yet. */
export function routinesForLibraryPlan(
  plan: LibraryPlan,
  routines: Routine[],
  language: string,
  create: (input: RoutineInput) => Routine,
): string[] {
  return plan.rotation.flatMap((libraryId) => {
    const found = materializeLibraryRoutine(libraryId, routines, language)
    if (!found) {
      return []
    }
    return [found.kind === 'existing' ? found.routine.id : create(found.routine).id]
  })
}
