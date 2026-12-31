import {
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  type DefaultRoutine,
  type DefaultRoutineCategoryId,
} from '@/data/defaultRoutines'
import { equipmentForPreset, type ExperienceLevel } from '@/data/planTemplates'
import {
  libraryRoutineFitsOptions,
  type GeneratorGoal,
  type GeneratorOptions,
} from './planGenerator'
import { loadGeneratorOptions } from './planGeneratorOptions'
import type { TrainingPlan } from './plans'
import { loadProfile, withProfile } from './profile'
import { createRng, hashString } from './random'
import { defaultStarterAnswers, loadStarterAnswers, type StarterAnswers } from './starter'

/** The suggestions of a day are drawn from this many best matches, so they change daily. */
const POOL_SIZE = 9

/**
 * Library routines for one purpose that nothing the user told the app can ask for, so they are never
 * suggested: whoever prepares for an entry test finds its routine in the library.
 */
const notSuggested: ReadonlySet<string> = new Set(['physical-tests'])

/** Null when any kind of training serves the goal. */
const categoryByGoal: Record<GeneratorGoal, DefaultRoutineCategoryId | null> = {
  strength: 'strength',
  muscle: 'hypertrophy',
  fitness: null,
  conditioning: 'conditioning',
  sport: 'functional',
}

/**
 * What the user told the app: the current plan's answers, the generator's last ones or the home's,
 * with the profile's over them.
 */
export function suggestionPreferences(plan: TrainingPlan | null): GeneratorOptions {
  const planOptions = plan?.generator?.options
  const starter = loadStarterAnswers() ?? defaultStarterAnswers

  return withProfile(
    planOptions ?? loadGeneratorOptions() ?? fallbackOptions(starter, 'beginner'),
    loadProfile(),
  )
}

/** What the home's answers say, and nothing about the rest. */
function fallbackOptions(
  { equipment, minutes }: StarterAnswers,
  experience: ExperienceLevel,
): GeneratorOptions {
  return {
    goal: 'fitness',
    sport: null,
    experience,
    timesPerWeek: 3,
    sessionMinutes: minutes,
    equipment: equipmentForPreset(equipment),
    easeOn: [],
  }
}

/** Lower is better: the user's sport, goal, level and usual session length. */
function mismatch(routine: DefaultRoutine, options: GeneratorOptions): number {
  const time = Math.abs(defaultRoutineEstimatedMinutes(routine) - options.sessionMinutes) / 10
  const level = routine.levels.includes(options.experience) ? 0 : 3
  const category = categoryByGoal[options.goal]
  const goal = category === null || routine.category === category ? 0 : 2
  const sport =
    routine.sports.length === 0
      ? 0
      : options.sport !== null && routine.sports.includes(options.sport)
        ? -3
        : 2

  return time + level + goal + sport
}

/**
 * Library routines the user may fancy today, whatever the plan says. They are doable with the
 * user's equipment and limitations, stay the same all day and mix categories when they can.
 */
export function suggestedRoutines({
  options,
  excludeIds,
  today,
  count = 3,
}: {
  options: GeneratorOptions
  /** Library ids the user already has, in the routine list or in a plan. */
  excludeIds: ReadonlySet<string>
  /** Local date key. */
  today: string
  count?: number
}): DefaultRoutine[] {
  const pool = defaultRoutines
    .filter(
      (routine) =>
        !excludeIds.has(routine.id) &&
        !notSuggested.has(routine.id) &&
        (options.experience === 'advanced' || routine.levels.some((id) => id !== 'advanced')) &&
        libraryRoutineFitsOptions(routine, options),
    )
    .map((routine) => ({ routine, score: mismatch(routine, options) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, POOL_SIZE)
    .map(({ routine }) => ({
      routine,
      order: createRng(hashString(`${routine.id}:${today}`)).next(),
    }))
    .sort((a, b) => a.order - b.order)
    .map(({ routine }) => routine)

  const isFirstOfCategory = (routine: DefaultRoutine) =>
    pool.find((item) => item.category === routine.category) === routine

  return [
    ...pool.filter(isFirstOfCategory),
    ...pool.filter((routine) => !isFirstOfCategory(routine)),
  ].slice(0, count)
}

/**
 * What the swap picker may assume: the current plan's answers, going easy on what the profile says
 * too; else the generator's last answers or the first-run equipment at `unknownLevel`, with the
 * profile's over them. The highest level hides nothing from who chooses, but a change the app makes
 * by itself needs a safer guess. Null when nothing at all is known.
 */
export function swapPreferences(
  plan: TrainingPlan | null,
  unknownLevel: ExperienceLevel = 'advanced',
): GeneratorOptions | null {
  const profile = loadProfile()
  const planOptions = plan?.generator?.options
  if (planOptions) {
    // The plan was built with its answers; a sore area added since still counts.
    return {
      ...planOptions,
      easeOn: [...new Set([...planOptions.easeOn, ...(profile?.easeOn ?? [])])],
    }
  }

  const starter = loadStarterAnswers()
  const known =
    loadGeneratorOptions() ??
    (starter || profile ? fallbackOptions(starter ?? defaultStarterAnswers, unknownLevel) : null)

  return known ? withProfile(known, profile) : null
}
