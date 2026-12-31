// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createRoutineFromDefault,
  defaultRoutines,
  routineLevelIds,
  type DefaultBlock,
  type DefaultExercise,
  type DefaultRoutine,
  type RoutineLevelId,
} from './defaultRoutines'
import {
  exerciseCatalogById,
  type CatalogExercise,
  type MovementPatternId,
  type MuscleId,
} from './exercises'
import { libraryPlanRoutines, libraryPlans } from './libraryPlans'
import { jumpClimb, jumpLadder, powerIds, type ExperienceLevel } from './planTemplates'
import { MAX_WEIGHT_KG } from '@/lib/limits'
import { muscleVolume, weeklyMuscleVolume } from '@/lib/planVolume'

/**
 * Property checks over the whole library, from the criteria in docs/routine-criteria.md. Each check
 * has its exceptions, "routine id: exercise (measured value)", with the reason why each one stays.
 * The test fails for a new breach and for an exception that is gone.
 */

const levelNumber: Record<RoutineLevelId, number> = { beginner: 1, intermediate: 2, advanced: 3 }

/** The lowest level a routine lists: the one it has to be safe and doable for. */
function lowestLevel(routine: DefaultRoutine): RoutineLevelId {
  return routineLevelIds.find((level) => routine.levels.includes(level)) ?? 'beginner'
}

function blockExercises(block: DefaultBlock): DefaultExercise[] {
  switch (block.kind) {
    case 'sets':
      return [block.exercise]
    case 'interval':
      return [{ catalogId: block.catalogId }]
    default:
      return block.exercises
  }
}

function catalogOf(id: string): CatalogExercise {
  const entry = exerciseCatalogById.get(id)
  if (!entry) {
    throw new Error(`Unknown catalog exercise ${id}`)
  }
  return entry
}

function allExercises(routine: DefaultRoutine): DefaultExercise[] {
  return routine.blocks.flatMap(blockExercises)
}

const found = new Map<string, string[]>()

/** Fails for a breach without a reason and for an exception that no longer exists. */
function expectBreaches(check: string, measured: string[], exceptions: Record<string, string>) {
  const known = Object.keys(exceptions)
  found.set(check, measured)
  const knownSet = new Set(known)
  const measuredSet = new Set(measured)
  expect({
    new: measured.filter((entry) => !knownSet.has(entry)),
    gone: known.filter((entry) => !measuredSet.has(entry)),
  }).toEqual({ new: [], gone: [] })
}

describe('routine quality', () => {
  it('has no jump above the top step of the lowest level (1)', () => {
    const measured = defaultRoutines.flatMap((routine) => {
      const level = lowestLevel(routine) as ExperienceLevel
      const last = jumpClimb[level].last
      return [...new Set(allExercises(routine).map((exercise) => exercise.catalogId))].flatMap(
        (id) => {
          const step = jumpLadder[id]?.step
          return step !== undefined && step > last
            ? [`${routine.id}: ${id} (step ${step}, ${level} allows ${last})`]
            : []
        },
      )
    })
    expectBreaches('1-jumps', measured, {})
  })

  /** Level 2 in the catalog, but with light dumbbells they are the first presses a beginner learns. */
  const lightLifts = new Set(['dumbbell-bench-press', 'dumbbell-shoulder-press'])

  it('has no exercise above the lowest level of its routine (2)', () => {
    const measured = defaultRoutines.flatMap((routine) => {
      const level = levelNumber[lowestLevel(routine)]
      return [...new Set(allExercises(routine).map((exercise) => exercise.catalogId))].flatMap(
        (id) =>
          catalogOf(id).level > level && !lightLifts.has(id)
            ? [`${routine.id}: ${id} (level ${catalogOf(id).level}, routine ${level})`]
            : [],
      )
    })
    expectBreaches('2-exercise-level', measured, {
      'barbell-basics: back-squat (level 2, routine 1)':
        'It teaches the four lifts, with the empty bar and a rack',
      'barbell-basics: bench-press (level 2, routine 1)':
        'It teaches the four lifts, with the empty bar and a rack',
      'barbell-basics: barbell-row (level 2, routine 1)':
        'It teaches the four lifts, with the empty bar and a rack',
      'barbell-basics: deadlift (level 2, routine 1)':
        'It teaches the four lifts, with the empty bar and a rack',
      'group-circuit: mountain-climber (level 2, routine 1)':
        'The text gives an easier way: one slow step at a time',
      'first-pull-up: hollow-hold (level 2, routine 1)':
        'Its instructions give an easier way: bend the knees',
      'power-basics: medicine-ball-rotational-throw (level 2, routine 1)':
        'A 3 kg ball: it is level 2 only for the turn',
      'cycling-strength-home: hamstring-walkout (level 2, routine 1)':
        'The text gives an easier way: shorter walks',
      'football-strength-home: hamstring-walkout (level 2, routine 1)':
        'The text gives an easier way: shorter walks',
    })
  })

  const powerSet = new Set([...powerIds, ...Object.keys(jumpLadder)])
  const compoundPatterns = new Set<MovementPatternId>([
    'squat',
    'lunge',
    'hinge',
    'h-push',
    'v-push',
    'h-pull',
    'v-pull',
  ])

  /** Main strength: a block of a compound lift that is not power work. */
  function isStrengthBlock(block: DefaultBlock): boolean {
    return (
      block.kind === 'sets' &&
      !powerSet.has(block.exercise.catalogId) &&
      compoundPatterns.has(catalogOf(block.exercise.catalogId).pattern) &&
      catalogOf(block.exercise.catalogId).level >= 1
    )
  }

  /** Hard cardio: an interval block, or any block of a cardio exercise that is not a plain set. */
  function isHardCardioBlock(block: DefaultBlock): boolean {
    return (
      block.kind === 'interval' ||
      (block.kind !== 'sets' &&
        blockExercises(block).some(
          (exercise) => catalogOf(exercise.catalogId).pattern === 'cardio',
        ) &&
        !blockExercises(block).some((exercise) => powerSet.has(exercise.catalogId)))
    )
  }

  it('puts jumps and power work before main strength and hard cardio (3)', () => {
    const measured = defaultRoutines.flatMap((routine) => {
      let heavy: string | null = null
      return routine.blocks.flatMap((block) => {
        const exercises = blockExercises(block)
        const power = exercises.find((exercise) => powerSet.has(exercise.catalogId))
        const late = heavy && power ? [`${routine.id}: ${power.catalogId} (after ${heavy})`] : []
        if (!heavy && block.kind === 'sets' && isStrengthBlock(block)) {
          heavy = block.exercise.catalogId
        } else if (!heavy && isHardCardioBlock(block)) {
          heavy = `cardio ${exercises[0]?.catalogId}`
        }
        return late
      })
    })
    expectBreaches('3-power-order', measured, {})
  })

  /**
   * Sets a muscle group may get in one session, by level. Counted as `planVolume` does (a full set
   * for a muscle trained at level 3 or 4, half for level 2). Beginners recover from fewer sets, and
   * about 10 to 12 hard sets for a muscle in one session is where extra sets pay back little.
   */
  const sessionSetCeiling: Record<RoutineLevelId, number> = {
    beginner: 8,
    intermediate: 12,
    advanced: 16,
  }
  /** Squats, hinges and swings all count in full for the glutes, so their ceilings are higher. */
  const gluteSetCeiling: Record<RoutineLevelId, number> = {
    beginner: 10,
    intermediate: 15,
    advanced: 18,
  }
  const largeMuscles: MuscleId[] = ['chest', 'lats', 'upper-back', 'quads', 'hamstrings', 'glutes']

  it('keeps hard sets per large muscle group within the ceiling of the level (4)', () => {
    const measured = defaultRoutines.flatMap((routine) => {
      const level = lowestLevel(routine)
      const { blocks } = createRoutineFromDefault(routine, 'en')
      const ceilingOf = (muscle: MuscleId) =>
        (muscle === 'glutes' ? gluteSetCeiling : sessionSetCeiling)[level]
      return weeklyMuscleVolume([{ blocks }], 1)
        .filter(({ muscle, sets }) => largeMuscles.includes(muscle) && sets > ceilingOf(muscle))
        .map(
          ({ muscle, sets }) =>
            `${routine.id}: ${muscle} (${sets} sets, ${level} ceiling ${ceilingOf(muscle)})`,
        )
    })
    expectBreaches('4-session-sets', measured, {
      'first-pull-up: lats (9 sets, beginner ceiling 8)':
        'Its goal is one pull-up, and the sets are scapular pulls, negatives and assisted reps',
    })
  })

  /**
   * Heaviest starting load, in kg, that an average untrained woman can do for the sets of the
   * routine; the weight of a dumbbell is the one of each hand. Without an entry the ceiling of the
   * equipment applies.
   */
  const beginnerCeilingKg: Record<string, number> = {
    'back-squat': 30,
    'bench-press': 25,
    'barbell-row': 25,
    deadlift: 40,
    'barbell-curl': 12,
    'dumbbell-bench-press': 8,
    'dumbbell-floor-press': 8,
    'dumbbell-shoulder-press': 6,
    'half-kneeling-dumbbell-press': 6,
    'dumbbell-romanian-deadlift': 12,
    'goblet-squat': 10,
    'reverse-lunge': 8,
    'single-arm-dumbbell-row': 8,
    'hammer-curl': 5,
    'lateral-raise': 3,
    'overhead-triceps-extension': 6,
    'skull-crusher': 8,
    'suitcase-carry': 12,
    'leg-press': 60,
    'standing-calf-raise': 20,
  }
  const equipmentCeilingKg = { barbell: 30, dumbbell: 8, kettlebell: 12, other: 30 }

  function ceilingKg(id: string): number {
    const entry = catalogOf(id)
    const equipment = entry.equipment.includes('barbell')
      ? 'barbell'
      : entry.equipment.includes('dumbbell')
        ? 'dumbbell'
        : entry.equipment.includes('kettlebell')
          ? 'kettlebell'
          : entry.equipment.some((item) => item === 'machine' || item === 'cable')
            ? 'other'
            : 'dumbbell'
    return beginnerCeilingKg[id] ?? equipmentCeilingKg[equipment]
  }

  it('starts routines open to beginners at a load an untrained woman can use (5)', () => {
    const measured = defaultRoutines
      .filter((routine) => routine.levels.includes('beginner'))
      .flatMap((routine) => {
        const heaviest = new Map<string, number>()
        for (const block of routine.blocks) {
          for (const exercise of blockExercises(block)) {
            const weight = exercise.target?.weightKg
            if (weight && !catalogOf(exercise.catalogId).assisted) {
              heaviest.set(
                exercise.catalogId,
                Math.max(heaviest.get(exercise.catalogId) ?? 0, weight),
              )
            }
          }
        }
        return [...heaviest].flatMap(([id, weight]) =>
          weight > ceilingKg(id)
            ? [`${routine.id}: ${id} (${weight} kg, ceiling ${ceilingKg(id)})`]
            : [],
        )
      })
    expect(MAX_WEIGHT_KG).toBeGreaterThan(0)
    expectBreaches('5-beginner-load', measured, {
      'beginner-upper: hammer-curl (6 kg, ceiling 5)':
        'One kilo over, and many racks go from 4 to 6',
      'home-upper: hammer-curl (6 kg, ceiling 5)':
        'The same pair as the kneeling press and the triceps',
    })
  })

  it('has a squat or lunge, a hinge, a push and a pull in every full-body routine (6)', () => {
    const fullBody = /full[- ]body|whole[- ]body|all over/i
    const measured = defaultRoutines
      .filter((routine) => fullBody.test(`${routine.name.en} ${routine.purpose.en}`))
      .flatMap((routine) => {
        const patterns = new Set(
          allExercises(routine).map((exercise) => catalogOf(exercise.catalogId).pattern),
        )
        const missing = [
          ['squat or lunge', ['squat', 'lunge']],
          ['hinge', ['hinge']],
          ['push', ['h-push', 'v-push']],
          ['pull', ['h-pull', 'v-pull']],
        ].filter(
          ([, options]) =>
            !(options as string[]).some((pattern) => patterns.has(pattern as MovementPatternId)),
        )
        return missing.map(([label]) => `${routine.id}: ${label as string} (missing)`)
      })
    expectBreaches('6-full-body', measured, {
      'full-body-stretch: squat or lunge (missing)': 'It is stretching, not strength',
      'full-body-stretch: hinge (missing)': 'It is stretching, not strength',
      'full-body-stretch: push (missing)': 'It is stretching, not strength',
      'full-body-stretch: pull (missing)': 'It is stretching, not strength',
    })
  })

  it('warms up the first heavy barbell lift (7)', () => {
    const measured = defaultRoutines.flatMap((routine) => {
      for (const block of routine.blocks) {
        for (const exercise of blockExercises(block)) {
          const entry = catalogOf(exercise.catalogId)
          const reps =
            (exercise.target?.metric ?? entry.metric) === 'reps'
              ? (exercise.target?.value ?? entry.defaultValue)
              : null
          if (
            entry.equipment.includes('barbell') &&
            compoundPatterns.has(entry.pattern) &&
            reps !== null &&
            reps <= 6
          ) {
            const warm = block.kind === 'sets' ? (block.warmup?.length ?? 0) : 0
            return warm > 0
              ? []
              : [
                  `${routine.id}: ${exercise.catalogId} (${reps} reps, ${warm} warm-up sets, ${block.kind})`,
                ]
          }
        }
      }
      return []
    })
    expectBreaches('7-warmup', measured, {
      'barbell-basics: back-squat (5 reps, 0 warm-up sets, sets)':
        'The work sets are already the empty bar',
      'strength-express: front-squat (4 reps, 0 warm-up sets, circuit)':
        'A circuit cannot hold warm-up sets: the text says to do the first round lighter',
    })
  })

  /**
   * Weekly hard sets for a large muscle group, at the fewest and most days of a plan. Below 4 a
   * muscle is only kept busy (a third of what keeps muscle, 10 or so); past 20 the extra sets pay back
   * little and recovery runs short. The minimum is for plans that train strength, muscle or fitness: a
   * plan for a sport or for conditioning may leave a group aside, but never goes past the maximum.
   * The glutes have a higher one, because squats, hinges and swings all count in full for them.
   */
  const weeklySetsRange = { min: 4, max: 20, maxGlutes: 28 }
  const strengthGoals = ['strength', 'muscle', 'fitness']

  it('keeps weekly sets of large muscle groups in a range in every plan (8)', () => {
    const measured = libraryPlans.flatMap((plan) => {
      const routines = libraryPlanRoutines(plan).map((routine) => ({
        blocks: createRoutineFromDefault(routine, 'en').blocks,
      }))
      const days = [Math.min(...plan.dayCounts), Math.max(...plan.dayCounts)]
      return [...new Set(days)].flatMap((day) => {
        const volume = new Map(
          weeklyMuscleVolume(routines, day).map((item) => [item.muscle, item.sets]),
        )
        return largeMuscles.flatMap((muscle) => {
          const sets = volume.get(muscle) ?? 0
          const max = muscle === 'glutes' ? weeklySetsRange.maxGlutes : weeklySetsRange.max
          const needsMinimum = plan.goals.some((goal) => strengthGoals.includes(goal))
          return (needsMinimum && sets < weeklySetsRange.min) || sets > max
            ? [`${plan.id}: ${muscle} at ${day} days (${sets} weekly sets)`]
            : []
        })
      })
    })
    expectBreaches('8-weekly-sets', measured, {
      'beginner-full-body: chest at 2 days (3 weekly sets)':
        'Two beginner days: a set short of the minimum, and the third day covers it',
      'beginner-full-body: hamstrings at 2 days (3 weekly sets)':
        'Two beginner days: a set short of the minimum, and the third day covers it',
      'machine-start: chest at 2 days (3 weekly sets)':
        'Two beginner days: a set short of the minimum, and the third day covers it',
      'machine-start: hamstrings at 2 days (3 weekly sets)':
        'Two beginner days: a set short of the minimum, and the third day covers it',
      'bodyweight-start: lats at 2 days (3 weekly sets)':
        'Two beginner days: a set short of the minimum, and the third day covers it',
      'band-anywhere: chest at 2 days (3 weekly sets)':
        'Two beginner days: a set short of the minimum, and the third day covers it',
      'barbell-5x5: hamstrings at 3 days (1.5 weekly sets)':
        '5×5 as it is known: squats three times a week and one heavy deadlift set',
      'home-dumbbells: lats at 4 days (3 weekly sets)':
        'No bar at home: the back works in rows, which count for the upper back',
      'bodyweight-start: hamstrings at 2 days (1.5 weekly sets)':
        'Without weights the hinge is a bridge, which the count gives to the glutes',
      'bodyweight-start: hamstrings at 3 days (2.5 weekly sets)':
        'Without weights the hinge is a bridge, which the count gives to the glutes',
      'band-anywhere: hamstrings at 2 days (1 weekly sets)':
        'The band good morning is level 2 and the plan is open to beginners: the hinge is a bridge',
      'band-anywhere: hamstrings at 3 days (1.5 weekly sets)':
        'The band good morning is level 2 and the plan is open to beginners: the hinge is a bridge',
      'push-pull-legs: upper-back at 6 days (23 weekly sets)':
        'Each group is trained twice in six days, and the face pulls are light',
      'heavy-and-volume: upper-back at 4 days (21 weekly sets)':
        'One set over, for experienced lifters, and the face pulls are light',
      'one-kettlebell: chest at 2 days (3 weekly sets)':
        'One kettlebell trains the hips more than the chest',
      'one-kettlebell: hamstrings at 3 days (26.5 weekly sets)':
        'Each minute of swings counts as a hard set, and it is not one',
      'one-kettlebell: glutes at 3 days (37.5 weekly sets)':
        'Each minute of swings counts as a hard set, and it is not one',
      'ski-preseason: quads at 3 days (25 weekly sets)':
        'It builds the thighs for the season, and bodyweight and balance sets count as hard ones. Some are squats without weight in the warm-ups',
    })
  })

  it('checks something: the library has power work and strength to order', () => {
    const withPower = defaultRoutines.filter((routine) =>
      allExercises(routine).some((exercise) => powerSet.has(exercise.catalogId)),
    )
    expect(withPower.length).toBeGreaterThan(5)
    expect(withPower.some((routine) => routine.blocks.some(isStrengthBlock))).toBe(true)
    expect(muscleVolume([]).length).toBe(0)
    expect(found.size).toBeGreaterThan(0)
  })
})
