// @vitest-environment node
import { describe, expect, it } from 'vitest'
import en from '@/i18n/locales/en.json'
import {
  equipmentIds,
  exerciseCatalog,
  exerciseCatalogById,
  type EquipmentId,
} from '@/data/exercises'
import {
  equipmentPresets,
  heavyLiftIds,
  limitationRules,
  prescriptions,
  steadyCardioIds,
  type GeneratorGoal,
} from '@/data/planTemplates'
import { blockRoundPhases } from '@/lib/roundPhases'
import {
  blockEstimatedSeconds,
  blockExercises,
  blockOccurrences,
  routineEstimatedSeconds,
} from '@/lib/blocks'
import { catalogExercise, exerciseCatalogId } from '@/lib/exerciseRef'
import {
  compilePlanSource,
  validatePlanSource,
  type PlanSource,
  type PlanSourceRoutine,
} from '@/lib/planSource'
import {
  generatePlan,
  generatorGoalIds,
  experienceLevelIds,
  sessionBudgetSeconds,
  swapFitsOptions,
  type GeneratorContext,
  type GeneratorOptions,
} from './planGenerator'

function translate(key: string, params: Record<string, unknown> = {}): string {
  const value = key
    .split('.')
    .reduce<unknown>(
      (current, part) =>
        current && typeof current === 'object'
          ? (current as Record<string, unknown>)[part]
          : undefined,
      en,
    )

  if (typeof value !== 'string') {
    return key
  }

  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(params[name] ?? `{{${name}}}`))
}

const context: GeneratorContext = {
  seed: 42,
  t: translate,
  language: 'en',
  favoriteKeys: [],
  performedCatalogIds: [],
  useLibrary: false,
}

function options(overrides: Partial<GeneratorOptions> = {}): GeneratorOptions {
  return {
    goal: 'fitness',
    sport: null,
    experience: 'beginner',
    weekdays: [1, 3, 5],
    sessionMinutes: 45,
    equipment: [...equipmentIds],
    easeOn: [],
    ...overrides,
  }
}

function generate(overrides: Partial<GeneratorOptions> = {}, seed = 42, libs = false) {
  return generatePlan(options(overrides), { ...context, seed, useLibrary: libs })
}

function blockExerciseIds(routine: PlanSourceRoutine): string[] {
  return routine.blocks.flatMap((block) => {
    if (block.kind === 'sets') {
      return [block.exercise]
    }
    if (block.kind === 'interval') {
      return []
    }
    return block.exercises.map((exercise) => exercise.exercise)
  })
}

function sourceExerciseIds(source: PlanSource): string[] {
  return source.routines.flatMap(blockExerciseIds)
}

function compiledRoutines(source: PlanSource): ReturnType<typeof compilePlanSource>['routines'] {
  return compilePlanSource(source, {
    catalog: exerciseCatalog,
    existingRoutines: [],
    today: '2026-01-05',
    language: 'en',
  }).routines
}

function available(equipment: readonly EquipmentId[]): Set<EquipmentId> {
  return new Set<EquipmentId>(['bodyweight', ...equipment])
}

function patternSets(source: PlanSource, patterns: string[]): number {
  return compiledRoutines(source).reduce(
    (total, routine) =>
      total +
      routine.blocks.reduce((blockTotal, block) => {
        const occurrences = blockOccurrences(block)
        return (
          blockTotal +
          blockExercises(block).reduce((exerciseTotal, exercise) => {
            const entry = catalogExercise(exercise.ref)
            return entry && patterns.includes(entry.pattern)
              ? exerciseTotal + occurrences
              : exerciseTotal
          }, 0)
        )
      }, 0),
    0,
  )
}

function isBlocked(id: string, areas: GeneratorOptions['easeOn']): boolean {
  const entry = exerciseCatalogById.get(id)
  if (!entry) {
    return false
  }

  return areas.some((area) => {
    const rule = limitationRules[area]
    return (
      rule.excludeIds.includes(id) ||
      (rule.patternCaps?.[entry.pattern] !== undefined &&
        entry.level > (rule.patternCaps[entry.pattern] ?? 3)) ||
      (rule.patternAllowIds?.[entry.pattern] !== undefined &&
        !rule.patternAllowIds[entry.pattern]?.includes(id))
    )
  })
}

describe('generatePlan properties', () => {
  const goals = [...generatorGoalIds] as GeneratorGoal[]
  const experiences = [...experienceLevelIds] as GeneratorOptions['experience'][]
  const dayCounts = [1, 2, 3, 4, 5, 6, 7]
  const sessionLengths = [20, 30, 45, 60, 75]
  const equipmentSets: EquipmentId[][] = [
    equipmentPresets.none,
    equipmentPresets.home,
    equipmentPresets['full-gym'],
  ]

  it('compiles every block on the clock, so nobody taps after a set', () => {
    for (const goal of goals) {
      for (const experience of experiences) {
        for (const sessionMinutes of [20, 30, 45, 60]) {
          for (const equipment of equipmentSets) {
            const { source } = generate({
              goal,
              experience,
              sessionMinutes,
              equipment,
              weekdays: [1, 2, 4, 5],
            })
            const label = `${goal}/${experience}/${sessionMinutes}min/${equipment.length}`

            for (const routine of compiledRoutines(source)) {
              for (const block of routine.blocks) {
                if (block.kind === 'sets') {
                  if (block.sets > 1 || block.exercise.target.metric === 'time') {
                    expect(block.setDurationSeconds, label).toBeGreaterThan(0)
                  }
                } else if (block.kind === 'circuit') {
                  const work = blockEstimatedSeconds({
                    ...block,
                    rounds: 1,
                    restBetweenRoundsSeconds: 0,
                    roundDurationSeconds: null,
                  })
                  expect(block.roundDurationSeconds, label).toBeGreaterThanOrEqual(work)
                  if (
                    block.exercises.length > 1 &&
                    block.exercises.some((exercise) => exercise.target.metric === 'time')
                  ) {
                    expect(blockRoundPhases(block), label).not.toBeNull()
                  }
                } else if (block.kind === 'interval') {
                  expect(block.work.metric, label).toBe('time')
                }
              }
            }
          }
        }
      }
    }
  })

  it('always builds a valid plan that fits the answers', () => {
    for (const goal of goals) {
      for (const experience of experiences) {
        for (const dayCount of dayCounts) {
          for (const sessionMinutes of sessionLengths) {
            for (const equipment of equipmentSets) {
              const weekdays = dayCounts.slice(0, dayCount)
              const { source, notes } = generate({
                goal,
                experience,
                sessionMinutes,
                equipment,
                weekdays,
              })
              const label = `${goal}/${experience}/${dayCount}d/${sessionMinutes}min/${equipment.length}eq`

              expect(validatePlanSource(source).ok, label).toBe(true)
              expect(source.days.length, label).toBe(dayCount)

              const availableEquipment = available(equipment)
              for (const id of sourceExerciseIds(source)) {
                const entry = exerciseCatalogById.get(id)
                expect(entry, `${label}: ${id}`).toBeDefined()
                for (const item of entry?.equipment ?? []) {
                  expect(availableEquipment.has(item), `${label}: ${id} needs ${item}`).toBe(true)
                }
              }

              const overBudget = notes.some((note) => note.code === 'over-budget')
              for (const routine of compiledRoutines(source)) {
                if (!overBudget) {
                  expect(
                    routineEstimatedSeconds(routine),
                    `${label}: ${routine.name}`,
                  ).toBeLessThanOrEqual(sessionBudgetSeconds(sessionMinutes))
                }
              }
            }
          }
        }
      }
    }
  })

  it('never repeats an exercise inside a routine', () => {
    for (const goal of goals) {
      for (const experience of experiences) {
        for (const dayCount of dayCounts) {
          const { source } = generate({ goal, experience, weekdays: dayCounts.slice(0, dayCount) })

          for (const routine of compiledRoutines(source)) {
            const ids = routine.blocks.flatMap((block) =>
              blockExercises(block).map((exercise) => exerciseCatalogId(exercise.ref) ?? ''),
            )
            expect(new Set(ids).size, routine.name).toBe(ids.length)
          }
        }
      }
    }
  })

  it('keeps pull work at least level with push work across the week', () => {
    for (const goal of goals) {
      for (const experience of experiences) {
        for (const dayCount of dayCounts) {
          const { source } = generate({ goal, experience, weekdays: dayCounts.slice(0, dayCount) })
          const push = patternSets(source, ['h-push', 'v-push'])
          const pull = patternSets(source, ['h-pull', 'v-pull'])

          expect(pull, `${goal}/${experience}/${dayCount}d`).toBeGreaterThanOrEqual(push)
        }
      }
    }
  })

  it('gives beginners jumping jacks instead of burpees in the finisher, unless knees hurt', () => {
    const ids = (overrides: Partial<GeneratorOptions>) =>
      sourceExerciseIds(generate({ goal: 'conditioning', weekdays: [1, 3], ...overrides }).source)

    expect(ids({ experience: 'beginner' })).toContain('jumping-jack')
    expect(ids({ experience: 'beginner' })).not.toContain('burpee')
    expect(ids({ experience: 'intermediate' })).toContain('burpee')
    expect(ids({ experience: 'intermediate' })).not.toContain('jumping-jack')
    expect(ids({ experience: 'beginner', easeOn: ['knees'] })).not.toContain('jumping-jack')
  })

  it('fills interval days with easy cardio and makes the fourth conditioning day easy', () => {
    for (const experience of experiences) {
      for (const sessionMinutes of sessionLengths) {
        for (const equipment of equipmentSets) {
          const { source } = generate({
            goal: 'conditioning',
            experience,
            sessionMinutes,
            equipment,
            weekdays: [1, 2, 4, 5],
          })
          const steadyOf = (name: string) =>
            source.routines
              .find((routine) => routine.name === name)
              ?.blocks.flatMap((block) =>
                block.kind === 'sets' && steadyCardioIds.includes(block.exercise)
                  ? [block.seconds ?? 0]
                  : [],
              )
          const label = `${experience}/${sessionMinutes}min/${equipment.length}eq`

          expect(steadyOf('Intervals'), label).toHaveLength(1)
          expect(steadyOf('Easy cardio'), label).toHaveLength(1)
          expect(steadyOf('Easy cardio')?.[0], label).toBeGreaterThanOrEqual(10 * 60)
        }
      }
    }
  })

  it('keeps easy cardio off sore knees, and running away from beginners', () => {
    const steadyIds = (overrides: Partial<GeneratorOptions>) =>
      Array.from({ length: 20 }, (_, seed) =>
        sourceExerciseIds(
          generate({ goal: 'conditioning', weekdays: [1, 2, 4, 5], ...overrides }, seed).source,
        ).filter((id) => steadyCardioIds.includes(id)),
      ).flat()

    const knees = steadyIds({ experience: 'intermediate', easeOn: ['knees'] })
    expect(new Set(knees)).toEqual(new Set(['elliptical', 'swimming']))
    expect(steadyIds({ experience: 'beginner' })).not.toContain('running')
    expect(
      steadyIds({ experience: 'advanced', easeOn: ['knees'], equipment: [] }).every(
        (id) => id === 'walking',
      ),
    ).toBe(true)
  })

  it('swaps easy cardio only for other easy cardio', () => {
    const entry = (id: string) => {
      const found = exerciseCatalogById.get(id)
      if (!found) throw new Error(id)
      return found
    }
    const answers = options({ experience: 'advanced' })

    expect(swapFitsOptions(entry('elliptical'), entry('cycling'), answers)).toBe(true)
    expect(swapFitsOptions(entry('elliptical'), entry('bike-sprints'), answers)).toBe(false)
    expect(swapFitsOptions(entry('back-squat'), entry('front-squat'), answers)).toBe(true)
  })

  it('explains the assisted machine exactly when a routine uses it', () => {
    const note = translate('planGenerator.progression.assisted')
    let seen = 0
    for (let seed = 1; seed <= 40; seed += 1) {
      for (const routine of generate({ equipment: ['machine'], goal: 'fitness' }, seed).source
        .routines) {
        const uses = blockExerciseIds(routine).includes('assisted-pull-up-machine')
        seen += uses ? 1 : 0
        expect(routine.description?.includes(note)).toBe(uses)
      }
    }
    expect(seen).toBeGreaterThan(0)
  })

  it('never fills an arm slot with leg isolation', () => {
    const legs = exerciseCatalog
      .filter((entry) => entry.pattern === 'isolation' && entry.category === 'legs')
      .map((entry) => entry.id)
    expect(legs).toContain('nordic-curl')

    for (const experience of experienceLevelIds) {
      for (const equipment of [[], [...equipmentIds]] as EquipmentId[][]) {
        for (let seed = 1; seed <= 10; seed += 1) {
          const { source } = generate(
            { goal: 'muscle', experience, weekdays: [1, 2, 4, 5], equipment },
            seed,
          )
          expect(sourceExerciseIds(source).filter((id) => legs.includes(id))).toEqual([])
        }
      }
    }
  })

  it('keeps the experience level cap on the finisher', () => {
    const { source } = generate({
      goal: 'conditioning',
      experience: 'beginner',
      weekdays: [1],
      sessionMinutes: 30,
      equipment: [],
    })

    for (const id of sourceExerciseIds(source)) {
      expect(exerciseCatalogById.get(id)?.level ?? 1, id).toBeLessThanOrEqual(1)
    }
  })

  it('is deterministic per seed and varies with another seed', () => {
    const first = generate({ goal: 'strength', experience: 'intermediate' }, 7)
    const again = generate({ goal: 'strength', experience: 'intermediate' }, 7)
    expect(again.source).toEqual(first.source)

    const variants = [1, 2, 3, 4, 5].map((seed) =>
      JSON.stringify(generate({ goal: 'strength', experience: 'intermediate' }, seed).source),
    )
    expect(new Set(variants).size).toBeGreaterThan(1)
  })

  it('avoids the exercises excluded by each "go easy on" area', () => {
    for (const area of Object.keys(limitationRules) as GeneratorOptions['easeOn'][number][]) {
      const { source } = generate({ goal: 'muscle', experience: 'advanced', easeOn: [area] })

      for (const id of sourceExerciseIds(source)) {
        expect(isBlocked(id, [area]), `${area}: ${id}`).toBe(false)
      }
    }
  })

  it.each(['strength', 'muscle'] as const)(
    'builds the main lifts of a %s plan on heavy exercises',
    (goal) => {
      const heavy = new Set(Object.values(heavyLiftIds).flat())
      const mainReps = prescriptions[goal].main.reps

      for (const experience of experiences) {
        for (const dayCount of dayCounts) {
          for (const seed of [1, 2, 3, 4, 5]) {
            const { source } = generate(
              { goal, experience, weekdays: dayCounts.slice(0, dayCount) },
              seed,
            )
            const mains = source.routines.flatMap((routine) =>
              routine.blocks.flatMap((block) =>
                block.kind === 'sets' && block.reps === mainReps ? [block.exercise] : [],
              ),
            )

            expect(mains.length, `${experience}/${dayCount}d`).toBeGreaterThan(0)
            expect(
              mains.filter((id) => !heavy.has(id)),
              `${experience}/${dayCount}d/seed ${seed}`,
            ).toEqual([])
          }
        }
      }
    },
  )

  it.each(['strength', 'muscle'] as const)('still fills a %s plan without equipment', (goal) => {
    const { source } = generate({
      goal,
      experience: 'intermediate',
      sessionMinutes: 60,
      equipment: equipmentPresets.none,
      weekdays: [1, 4],
    })

    for (const routine of source.routines) {
      expect(routine.blocks.length, routine.name).toBeGreaterThan(3)
    }
  })

  it('files every heavy lift under its own movement pattern', () => {
    for (const [pattern, ids] of Object.entries(heavyLiftIds)) {
      for (const id of ids) {
        expect(exerciseCatalogById.get(id)?.pattern, id).toBe(pattern)
      }
    }
  })

  it('only lists limitation ids that exist in the catalog', () => {
    for (const rule of Object.values(limitationRules)) {
      for (const id of rule.excludeIds) {
        expect(exerciseCatalogById.get(id), id).toBeDefined()
      }
      for (const ids of Object.values(rule.patternAllowIds ?? {})) {
        for (const id of ids ?? []) {
          expect(exerciseCatalogById.get(id), id).toBeDefined()
        }
      }
    }
  })

  it('matches a ready-made plan when one fits, and only then', () => {
    const matched = generate(
      {
        goal: 'strength',
        experience: 'intermediate',
        sessionMinutes: 60,
        equipment: [...equipmentIds],
        weekdays: [1, 3, 5],
      },
      42,
      true,
    )

    expect(matched.notes.map((note) => note.code)).toContain('library-plan')
    expect(matched.source.routines).toEqual([])
    expect(matched.source.days.every((day) => 'library' in day)).toBe(true)

    const skipped = generate(
      {
        goal: 'strength',
        experience: 'intermediate',
        sessionMinutes: 60,
        equipment: [...equipmentIds],
        weekdays: [1, 3, 5],
      },
      42,
      false,
    )
    expect(skipped.notes.map((note) => note.code)).not.toContain('library-plan')
  })

  it('does not match a ready-made plan when equipment is missing or the session is short', () => {
    const noEquipment = generate(
      { goal: 'strength', experience: 'intermediate', equipment: ['bodyweight'] },
      42,
      true,
    )
    const short = generate(
      { goal: 'strength', experience: 'intermediate', sessionMinutes: 20 },
      42,
      true,
    )

    expect(noEquipment.notes.map((note) => note.code)).not.toContain('library-plan')
    expect(short.notes.map((note) => note.code)).not.toContain('library-plan')
  })

  it('reports which combinations fall through to generated routines', () => {
    const report = goals.map((goal) => {
      let matched = 0
      let total = 0

      for (const experience of experiences) {
        for (const dayCount of dayCounts) {
          for (const sessionMinutes of sessionLengths) {
            for (const equipment of equipmentSets) {
              total += 1
              const { notes } = generate(
                {
                  goal,
                  experience,
                  weekdays: dayCounts.slice(0, dayCount),
                  sessionMinutes,
                  equipment,
                },
                42,
                true,
              )
              if (notes.some((note) => note.code === 'library-plan')) {
                matched += 1
              }
            }
          }
        }
      }

      return `${goal}: ${matched}/${total} covered by a ready-made plan`
    })

    console.info(report.join('\n'))
    expect(report).toHaveLength(goals.length)
  })

  it.each(goals)('snapshots a representative %s plan', (goal) => {
    const { source } = generate({ goal, experience: 'intermediate', weekdays: [1, 3, 5] })

    expect(source).toMatchSnapshot()
  })
})
