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
  balanceIds,
  equipmentPresets,
  finisherStations,
  heavyLiftIds,
  jumpIds,
  powerIds,
  limitationRules,
  prescriptions,
  rotationAndSideIds,
  skillLiftIds,
  steadyCardioIds,
  trunkTurnIds,
  type GeneratorGoal,
} from '@/data/planTemplates'
import { roundSeconds } from '@/data/defaultRoutines/build'
import type { SportId } from '@/data/exercises'
import { blockOccurrences } from '@/lib/blockHelpers'
import { routineEstimate } from '@/lib/timeEstimate'
import { catalogExercise, exerciseCatalogId } from '@/lib/exerciseRef'
import {
  compilePlanSource,
  validatePlanSource,
  type PlanSource as AnyPlanSource,
  type PlanSourceBlock,
  type PlanSourceRoutine as AnyPlanSourceRoutine,
} from '@/lib/planSource'
import {
  canBeLoaded,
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

// The generator writes version 1 of the plan source.
type PlanSource = AnyPlanSource<PlanSourceBlock>
type PlanSourceRoutine = AnyPlanSourceRoutine<PlanSourceBlock>

function options(overrides: Partial<GeneratorOptions> = {}): GeneratorOptions {
  return {
    goal: 'fitness',
    sport: null,
    experience: 'beginner',
    timesPerWeek: 3,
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
    language: 'en',
  }).routines
}

function available(equipment: readonly EquipmentId[]): Set<EquipmentId> {
  return new Set<EquipmentId>(['bodyweight', ...equipment])
}

/** Without the block that opens a day fast: its throws and jumps are no strength work. */
function withoutPower(source: PlanSource): PlanSource {
  return {
    ...source,
    routines: source.routines.map((routine) => ({
      ...routine,
      blocks: routine.blocks.filter(
        (block) => block.kind !== 'sets' || !powerIds.includes(block.exercise),
      ),
    })),
  }
}

function patternSets(source: PlanSource, patterns: string[]): number {
  return compiledRoutines(source).reduce(
    (total, routine) =>
      total +
      routine.blocks.reduce((blockTotal, block) => {
        const occurrences = blockOccurrences(block)
        return (
          blockTotal +
          block.exercises.reduce((exerciseTotal, exercise) => {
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
              timesPerWeek: 4,
            })
            const label = `${goal}/${experience}/${sessionMinutes}min/${equipment.length}`

            for (const routine of compiledRoutines(source)) {
              for (const block of routine.blocks) {
                const { format } = block
                if (format.kind === 'amrap' || format.kind === 'forTime') {
                  continue
                }
                if (format.kind === 'untilDone') {
                  // A single set of reps has no rest to share with a window.
                  expect(format.rounds, label).toBe(1)
                  continue
                }

                expect(['timed', 'every'], label).toContain(format.kind)
                if (format.kind === 'every') {
                  expect(format.seconds, label).toBeGreaterThanOrEqual(
                    roundSeconds(block.exercises, 0),
                  )
                }
                // Holds among several exercises are called out one by one.
                if (
                  block.exercises.length > 1 &&
                  block.exercises.some((exercise) =>
                    exercise.targets.some((target) => target.metric === 'time'),
                  )
                ) {
                  expect(format.kind, label).toBe('timed')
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
              const { source, notes } = generate({
                goal,
                experience,
                sessionMinutes,
                equipment,
                timesPerWeek: dayCount,
              })
              const label = `${goal}/${experience}/${dayCount}d/${sessionMinutes}min/${equipment.length}eq`

              expect(validatePlanSource(source).ok, label).toBe(true)
              expect(source.timesPerWeek, label).toBe(dayCount)
              expect(source.days.length, label).toBeLessThanOrEqual(dayCount)
              expect(new Set(source.days.map((day) => JSON.stringify(day))).size, label).toBe(
                source.days.length,
              )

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
                    routineEstimate(routine.blocks),
                    `${label}: ${routine.name}`,
                  ).toBeLessThanOrEqual(sessionBudgetSeconds(sessionMinutes))
                }
              }
            }
          }
        }
      }
    }
  }, 30_000)

  it('never repeats an exercise inside a routine', () => {
    for (const goal of goals) {
      for (const experience of experiences) {
        for (const dayCount of dayCounts) {
          const { source } = generate({ goal, experience, timesPerWeek: dayCount })

          for (const routine of compiledRoutines(source)) {
            // An interval day is one movement, easy at both ends.
            const sourceBlocks = source.routines.find(({ name }) => name === routine.name)?.blocks
            const blocks = sourceBlocks?.some((block) => block.kind === 'interval')
              ? routine.blocks.filter(
                  (_, index) => index > 0 && sourceBlocks[index]?.kind !== 'interval',
                )
              : routine.blocks
            const ids = blocks.flatMap((block) =>
              block.exercises.map((exercise) => exerciseCatalogId(exercise.ref) ?? ''),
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
          const { source } = generate({ goal, experience, timesPerWeek: dayCount })
          const strength = withoutPower(source)
          const push = patternSets(strength, ['h-push', 'v-push'])
          const pull = patternSets(strength, ['h-pull', 'v-pull'])

          expect(pull, `${goal}/${experience}/${dayCount}d`).toBeGreaterThanOrEqual(push)
        }
      }
    }
  })

  it('draws the finisher from the station tables, within level and limitations', () => {
    const cardio = finisherStations.cardio.map(({ id }) => id)
    const strength = finisherStations.strength.map(({ id }) => id)
    const finisherIds = (overrides: Partial<GeneratorOptions>, seed: number) =>
      generate(
        { goal: 'conditioning', timesPerWeek: 2, ...overrides },
        seed,
      ).source.routines.flatMap((routine) =>
        routine.blocks.flatMap((block) =>
          block.kind === 'amrap' ? block.exercises.map((exercise) => exercise.exercise) : [],
        ),
      )

    for (let seed = 1; seed <= 30; seed += 1) {
      for (const experience of experiences) {
        const ids = finisherIds({ experience }, seed)
        expect(
          ids.filter((id) => cardio.includes(id)),
          `${experience}/${seed}`,
        ).toHaveLength(1)
        expect(
          ids.filter((id) => strength.includes(id)),
          `${experience}/${seed}`,
        ).toHaveLength(1)
        expect(new Set(ids).size).toBe(ids.length)
      }

      expect(finisherIds({ experience: 'beginner' }, seed)).not.toContain('burpee')
      expect(finisherIds({ experience: 'beginner', easeOn: ['knees'] }, seed)).not.toContain(
        'jumping-jack',
      )
    }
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
            timesPerWeek: 4,
          })
          const steadyOf = (name: string) =>
            source.routines
              .find((routine) => routine.name === name)
              ?.blocks.slice(1)
              .flatMap((block) =>
                block.kind === 'sets' && steadyCardioIds.includes(block.exercise)
                  ? [block.seconds ?? 0]
                  : [],
              )
          const label = `${experience}/${sessionMinutes}min/${equipment.length}eq`

          // The efforts and their easy start fill 20 minutes, and the long efforts fill 30.
          if (sessionMinutes > (experience === 'advanced' ? 30 : 20)) {
            expect(steadyOf('Intervals'), label).toHaveLength(1)
          }
          expect(steadyOf('Easy cardio'), label).toHaveLength(1)
          expect(steadyOf('Easy cardio')?.[0], label).toBeGreaterThanOrEqual(10 * 60)
        }
      }
    }
  })

  it('makes an interval day one movement, with an easy start and efforts for the level', () => {
    const rounds = new Map<string, Set<string>>()
    for (const experience of experiences) {
      for (const sessionMinutes of [20, ...sessionLengths]) {
        for (const equipment of equipmentSets) {
          for (const balance of [false, true]) {
            for (let seed = 1; seed <= 5; seed += 1) {
              const { source } = generate(
                {
                  goal: 'conditioning',
                  experience,
                  sessionMinutes,
                  equipment,
                  timesPerWeek: 2,
                  ...(balance ? { balance } : {}),
                },
                seed,
              )
              const day = source.routines.find((routine) =>
                routine.blocks.some((block) => block.kind === 'interval'),
              )
              const label = `${experience}/${sessionMinutes}min/${equipment.length}eq/${balance}/${seed}`
              const hard = day?.blocks.find((block) => block.kind === 'interval')
              if (!day || hard?.kind !== 'interval') throw new Error(label)

              const [start] = day.blocks
              expect(start, label).toMatchObject({ kind: 'sets', sets: 1, exercise: hard.exercise })
              expect(start?.kind === 'sets' && start.seconds, label).toBeGreaterThanOrEqual(300)
              const last = day.blocks.at(-1)
              if (last !== hard) {
                expect(last, label).toMatchObject({ kind: 'sets', exercise: hard.exercise })
              }

              const { workSeconds: work = 0, restSeconds: rest = 0 } = hard
              expect(hard.rounds, label).toBeGreaterThanOrEqual(4)
              if (experience === 'beginner') {
                expect(rest, label).toBeGreaterThanOrEqual(work)
              }
              const seen = rounds.get(experience) ?? new Set()
              if (!balance) {
                seen.add(`${hard.rounds}x${work}/${rest}`)
              }
              rounds.set(experience, seen)
            }
          }
        }
      }
    }

    expect([...(rounds.get('beginner') ?? [])]).toEqual(['6x30/60'])
    expect([...(rounds.get('intermediate') ?? [])].sort()).toEqual(['4x120/120', '8x30/30'])
    expect([...(rounds.get('advanced') ?? [])].sort()).toEqual(['10x30/30', '4x180/120'])
  })

  it('gives intermediates the long efforts from 30 minutes, and says how to pace them', () => {
    const intervalDay = (experience: GeneratorOptions['experience'], sessionMinutes: number) => {
      const { source } = generate({
        goal: 'conditioning',
        experience,
        sessionMinutes,
        timesPerWeek: 2,
      })
      const day = source.routines.find((routine) =>
        routine.blocks.some((block) => block.kind === 'interval'),
      )
      const hard = day?.blocks.find((block) => block.kind === 'interval')
      return { hard, text: day?.description }
    }
    const pacing = en.planGenerator.effort.longEfforts

    for (const minutes of [30, 45, 60]) {
      const { hard, text } = intervalDay('intermediate', minutes)
      expect(hard).toMatchObject({ rounds: 4, workSeconds: 120, restSeconds: 120 })
      expect(text).toContain(pacing)
    }
    const short = intervalDay('intermediate', 20)
    expect(short.hard).toMatchObject({ rounds: 8, workSeconds: 30, restSeconds: 30 })
    expect(short.text).not.toContain(pacing)
    expect(intervalDay('beginner', 45).text).not.toContain(pacing)
  })

  describe('a trunk that turns', () => {
    const seeds = Array.from({ length: 100 }, (_, index) => index + 1)
    const turns = (source: PlanSource) =>
      source.routines.filter((routine) =>
        blockExerciseIds(routine).some((id) => trunkTurnIds.includes(id)),
      )

    it('reaches advanced users, who only drew the harder skills', () => {
      const share = (timesPerWeek: number, preset: 'home' | 'full-gym') =>
        seeds.filter(
          (seed) =>
            turns(
              generate(
                { experience: 'advanced', equipment: equipmentPresets[preset], timesPerWeek },
                seed,
              ).source,
            ).length > 0,
        ).length

      expect(share(3, 'full-gym')).toBeGreaterThanOrEqual(20)
      expect(share(4, 'full-gym')).toBeGreaterThanOrEqual(60)
      expect(share(4, 'home')).toBeGreaterThanOrEqual(60)
    })

    it('chops with a band at home, and with the cable where there is one', () => {
      const chops = (preset: 'none' | 'home' | 'full-gym') => {
        const plans = seeds.map((seed) =>
          sourceExerciseIds(
            generate(
              {
                experience: 'advanced',
                equipment: equipmentPresets[preset],
                timesPerWeek: 4,
              },
              seed,
            ).source,
          ),
        )
        const share = (id: string) => plans.filter((ids) => ids.includes(id)).length
        return { band: share('band-wood-chop'), cable: share('wood-chop') }
      }

      expect(chops('home').band).toBeGreaterThanOrEqual(25)
      expect(chops('full-gym').band).toBe(0)
      expect(chops('full-gym').cable).toBeGreaterThan(0)
      expect(chops('none')).toEqual({ band: 0, cable: 0 })
    })

    it('has at most 10 repetitions a side, and says to stop when control goes', () => {
      for (const goal of generatorGoalIds.filter((id) => id !== 'sport')) {
        for (const seed of seeds.slice(0, 20)) {
          const { source } = generate({ goal, timesPerWeek: 4 }, seed)
          const withTurns = turns(source)
          for (const routine of source.routines) {
            const text = en.planGenerator.effort.trunkTurns
            expect(routine.description?.includes(text)).toBe(withTurns.includes(routine))
            for (const block of routine.blocks) {
              const items =
                block.kind === 'sets' ? [block] : block.kind === 'interval' ? [] : block.exercises
              for (const item of items.filter(({ exercise }) => trunkTurnIds.includes(exercise))) {
                expect(item.reps).toBeLessThanOrEqual(10)
              }
            }
          }
        }
      }
    })

    it('takes one of two core slots or more, and leaves a single one open', () => {
      const coreIds = (timesPerWeek: number, seed: number) =>
        withoutPower(
          generate({ experience: 'intermediate', sessionMinutes: 60, timesPerWeek }, seed).source,
        )
          .routines.map((routine) =>
            blockExerciseIds({ ...routine, blocks: routine.blocks.slice(1) }).filter(
              (id) => exerciseCatalogById.get(id)?.pattern === 'core',
            ),
          )
          .filter((ids) => ids.length > 0)

      const single = new Set<string>()
      for (const seed of seeds.slice(0, 40)) {
        const week = coreIds(4, seed)
        expect(week).toHaveLength(2)
        expect(
          week.at(-1)?.every((id) => rotationAndSideIds.includes(id)),
          `seed ${seed}`,
        ).toBe(true)
        coreIds(3, seed)
          .flat()
          .forEach((id) => single.add(id))
      }
      expect([...single].some((id) => !rotationAndSideIds.includes(id))).toBe(true)
    })
  })

  it('walks for intervals past the first level only when nothing else fits', () => {
    const moves = (overrides: Partial<GeneratorOptions>) =>
      new Set(
        Array.from({ length: 20 }, (_, seed) =>
          generate({ goal: 'conditioning', timesPerWeek: 2, ...overrides }, seed)
            .source.routines.flatMap((routine) => routine.blocks)
            .flatMap((block) => (block.kind === 'interval' ? [block.exercise] : [])),
        ).flat(),
      )

    expect(moves({ experience: 'advanced', equipment: [] })).not.toContain('walking')
    expect(moves({ experience: 'beginner', equipment: [] })).toContain('walking')
    expect(moves({ experience: 'advanced', equipment: [], easeOn: ['knees'] })).toEqual(
      new Set(['walking']),
    )
  })

  it('keeps easy cardio off sore knees, and running away from beginners', () => {
    const steadyIds = (overrides: Partial<GeneratorOptions>) =>
      Array.from({ length: 20 }, (_, seed) =>
        sourceExerciseIds(
          generate({ goal: 'conditioning', timesPerWeek: 4, ...overrides }, seed).source,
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
            { goal: 'muscle', experience, timesPerWeek: 4, equipment },
            seed,
          )
          // Lower days train calves and hamstrings on purpose; upper days never do.
          for (const routine of source.routines.filter((item) => item.name.startsWith('Upper'))) {
            expect(blockExerciseIds(routine).filter((id) => legs.includes(id))).toEqual([])
          }
        }
      }
    }
  })

  it('keeps the experience level cap on the finisher', () => {
    const { source } = generate({
      goal: 'conditioning',
      experience: 'beginner',
      timesPerWeek: 1,
      sessionMinutes: 30,
      equipment: [],
    })

    for (const id of sourceExerciseIds(source)) {
      expect(exerciseCatalogById.get(id)?.level ?? 1, id).toBeLessThanOrEqual(1)
    }
  })

  it('gives 4-day plans four different routines, named A and B', () => {
    for (const goal of ['strength', 'muscle', 'fitness'] as const) {
      for (const experience of experiences) {
        const { source } = generate({ goal, experience, timesPerWeek: 4 })
        const names = source.routines.map((routine) => routine.name)

        expect(new Set(names).size, `${goal}/${experience}`).toBe(4)
        expect(names).toEqual(['Upper A', 'Lower A', 'Upper B', 'Lower B'])
      }
    }
  })

  it('never uses skill lifts for an advanced muscle plan in a full gym', () => {
    for (const dayCount of dayCounts) {
      for (let seed = 1; seed <= 10; seed += 1) {
        const { source } = generate(
          { goal: 'muscle', experience: 'advanced', timesPerWeek: dayCount },
          seed,
        )
        const ids = sourceExerciseIds(source)

        expect(
          ids.filter((id) => skillLiftIds.includes(id)),
          `${dayCount}d/${seed}`,
        ).toEqual([])
        expect(
          ids.filter((id) => jumpIds.includes(id)),
          `${dayCount}d/${seed}`,
        ).toEqual([])
      }
    }
  })

  it('keeps jumps out of the slots, and box jumps out of the circuits', () => {
    for (const goal of goals) {
      const banned =
        goal === 'conditioning'
          ? powerIds.filter((id) => !jumpIds.includes(id))
          : [...powerIds, ...jumpIds]
      for (const experience of experiences) {
        for (const equipment of [[], [...equipmentIds]] as EquipmentId[][]) {
          for (const timesPerWeek of [3, 6]) {
            for (let seed = 1; seed <= 5; seed += 1) {
              const { source } = generate(
                { goal, experience, equipment, timesPerWeek, sessionMinutes: 60 },
                seed,
              )
              const blocks = source.routines.flatMap((routine) =>
                // The power block of a sport day comes right after the warm-up. In general fitness
                // there may be balance work before it, but never a lift.
                goal === 'sport'
                  ? [routine.blocks[0], ...routine.blocks.slice(2)]
                  : goal === 'fitness'
                    ? routine.blocks.slice(3)
                    : routine.blocks,
              )
              const ids = blocks.flatMap((block) =>
                block ? blockExerciseIds({ name: '', blocks: [block] }) : [],
              )
              expect(
                ids.filter((id) => banned.includes(id)),
                `${goal}/${experience}/${seed}`,
              ).toEqual([])
            }
          }
        }
      }
    }
  })

  it('opens at most two sport days with power, never back to back', () => {
    const weeks: [number, string[]][] = [
      [1, ['Sport strength']],
      [2, ['Sport strength']],
      [3, ['Sport strength A', 'Sport strength B']],
      [4, ['Sport strength']],
      [6, ['Sport strength A']],
    ]
    for (const [timesPerWeek, expected] of weeks) {
      const { source } = generate({
        goal: 'sport',
        sport: 'basketball',
        experience: 'intermediate',
        timesPerWeek,
        sessionMinutes: 60,
      })
      const powerDays = source.days.flatMap((day) => {
        const routine = source.routines.find(({ name }) => 'routine' in day && name === day.routine)
        const block = routine?.blocks[1]
        return block?.kind === 'sets' && powerIds.includes(block.exercise) ? [routine?.name] : []
      })
      expect(powerDays, `${timesPerWeek}`).toEqual(expected)
      for (const { name, blocks } of source.routines) {
        const patterns = blockExerciseIds({ name, blocks: blocks.slice(1) }).map(
          (id) => exerciseCatalogById.get(id)?.pattern,
        )
        if (name.startsWith('Sport')) {
          expect(patterns, name).toContain('squat')
        }
      }
    }
  })

  it('keeps power and strength in the default 45 minutes, and only strength in 30', () => {
    for (const experience of experiences) {
      // Seed 43: with sides on the clock taking 5 s to change, the warm-up of seed 42 costs the
      // advanced day 20 s more, which is just what its last power set had left.
      const day = (sessionMinutes: number) =>
        generate({ goal: 'sport', sport: 'basketball', experience, sessionMinutes }, 43).source
          .routines[0]?.blocks ?? []
      const sets = day(45).flatMap((block) => (block.kind === 'sets' ? [block] : []))

      expect(powerIds, experience).toContain(sets[0]?.exercise)
      expect(sets.length, experience).toBeGreaterThanOrEqual(5)
      // The squat, the lunge and the hinge.
      const strength = sets.slice(1, 4).map((block) => block.sets)
      expect(Math.min(...strength), experience).toBeGreaterThanOrEqual(2)

      const ids = blockExerciseIds({ name: '', blocks: day(30) })
      expect(
        ids.filter((id) => powerIds.includes(id)),
        experience,
      ).toEqual([])
    }
  })

  it('gives beginners and sore knees power without jumps', () => {
    for (const overrides of [
      { experience: 'beginner' },
      { experience: 'advanced', easeOn: ['knees'] },
    ] as Partial<GeneratorOptions>[]) {
      const { source } = generate({
        goal: 'sport',
        sport: 'hiking',
        sessionMinutes: 60,
        ...overrides,
      })
      const routine = source.routines[0]
      expect(routine?.blocks[1]).toMatchObject({
        exercise: 'fast-sit-to-stand',
        sets: 3,
        reps: 5,
        restSeconds: 90,
      })
      expect(routine?.description).toContain(translate('planGenerator.progression.power'))
    }
  })

  it('offers upper-body power only to the sports that use it', () => {
    const upperBody = [
      'plyometric-push-up',
      'medicine-ball-chest-pass',
      'medicine-ball-rotational-throw',
    ]
    const powerFor = (sport: GeneratorOptions['sport']) =>
      experiences.flatMap((experience) =>
        Array.from({ length: 10 }, (_, seed) => {
          const block = generate({ goal: 'sport', sport, experience, sessionMinutes: 60 }, seed)
            .source.routines[0]?.blocks[1]
          return block?.kind === 'sets' ? block.exercise : ''
        }),
      )

    expect(powerFor('basketball').some((id) => upperBody.includes(id))).toBe(true)
    for (const sport of ['running', 'cycling', 'hiking', 'skiing'] as const) {
      expect(
        powerFor(sport).filter((id) => upperBody.includes(id)),
        sport,
      ).toEqual([])
    }
  })

  it('leaves the throws out of the power work for a sore back or shoulders', () => {
    const powerFor = (easeOn: GeneratorOptions['easeOn']) =>
      experiences.flatMap((experience) =>
        Array.from({ length: 20 }, (_, seed) => {
          const block = generate(
            { goal: 'sport', sport: 'tennis', experience, easeOn, sessionMinutes: 60 },
            seed,
          ).source.routines[0]?.blocks[1]
          return block?.kind === 'sets' ? block.exercise : ''
        }),
      )

    expect(powerFor([])).toContain('medicine-ball-rotational-throw')
    expect(powerFor(['lower-back'])).not.toContain('medicine-ball-rotational-throw')
    expect(powerFor(['shoulders'])).not.toContain('medicine-ball-rotational-throw')
  })

  it('keeps a starred skill lift', () => {
    const found = Array.from({ length: 30 }, (_, seed) =>
      sourceExerciseIds(
        generatePlan(options({ goal: 'fitness', experience: 'advanced' }), {
          ...context,
          seed,
          favoriteKeys: ['turkish-get-up', 'overhead-squat'],
        }).source,
      ),
    ).flat()

    expect(found).toContain('turkish-get-up')
  })

  it('trains calves, side delts and hamstrings directly on 4-day full-gym plans', () => {
    // Long enough that trimming never reaches the optional slots.
    const sessionMinutes = 75

    for (const goal of ['muscle', 'fitness'] as const) {
      for (const experience of experiences) {
        const ids = sourceExerciseIds(
          generate({ goal, experience, sessionMinutes, timesPerWeek: 4 }).source,
        )

        for (const muscle of ['calves', 'side-delts', 'hamstrings'] as const) {
          const trained = ids.some((id) => {
            const entry = exerciseCatalogById.get(id)
            return entry?.pattern === 'isolation' && (entry.muscles[muscle] ?? 0) >= 3
          })
          expect(trained, `${goal}/${experience} ${muscle}`).toBe(true)
        }
      }
    }
  })

  it('leaves out optional slots silently when nothing fits', () => {
    // Home kit has no hamstring machine and no pull-up-free gaps: only optional slots go missing.
    for (const equipment of [equipmentPresets.home]) {
      for (const experience of experiences) {
        const { notes } = generate({ equipment, experience, timesPerWeek: 6 })

        expect(
          notes.filter((note) => note.code === 'slot-dropped' || note.code === 'slot-level'),
          `${equipment.length}eq/${experience}`,
        ).toEqual([])
      }
    }
  })

  it('varies warm-ups and finishers with the seed', () => {
    const warmups = new Set<string>()
    const finishers = new Set<string>()

    for (let seed = 1; seed <= 12; seed += 1) {
      const strengthDay = generate({ goal: 'fitness', timesPerWeek: 1 }, seed).source.routines[0]
      const circuitDay = generate({ goal: 'conditioning', timesPerWeek: 1 }, seed).source
        .routines[0]
      const first = strengthDay?.blocks[0]
      warmups.add(
        JSON.stringify(first?.kind === 'circuit' ? first.exercises.map((e) => e.exercise) : []),
      )
      finishers.add(
        JSON.stringify(
          circuitDay?.blocks.flatMap((block) => (block.kind === 'amrap' ? block.exercises : [])),
        ),
      )
    }

    expect(warmups.size).toBeGreaterThan(1)
    expect(finishers.size).toBeGreaterThan(1)
  })

  it('gives carries a sensible target', () => {
    let seen = 0
    for (let seed = 1; seed <= 20; seed += 1) {
      const { source } = generate(
        { timesPerWeek: 2, experience: 'intermediate', sessionMinutes: 75 },
        seed,
      )
      for (const block of source.routines.flatMap((routine) => routine.blocks)) {
        if (block.kind === 'sets' && exerciseCatalogById.get(block.exercise)?.pattern === 'carry') {
          seen += 1
          expect((block.meters ?? 0) + (block.seconds ?? 0)).toBeGreaterThan(0)
          expect(block.reps).toBeUndefined()
        }
      }
    }
    expect(seen).toBeGreaterThan(0)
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

  it('never makes anyone who is sparing jumping leave the floor', () => {
    const jumping = new Set(limitationRules.jumping.excludeIds)

    for (const goal of generatorGoalIds) {
      for (const experience of experienceLevelIds) {
        for (const equipment of Object.values(equipmentPresets)) {
          for (const useLibrary of [false, true]) {
            const { source } = generate(
              {
                goal,
                sport: goal === 'sport' ? 'basketball' : null,
                experience,
                equipment,
                easeOn: ['jumping'],
              },
              3,
              useLibrary,
            )
            const ids = compiledRoutines(source).flatMap((routine) =>
              routine.blocks.flatMap((block) =>
                block.exercises.flatMap((item) => exerciseCatalogId(item.ref) ?? []),
              ),
            )

            expect(ids.length).toBeGreaterThan(0)
            expect(
              ids.filter((id) => jumping.has(id)),
              `${goal} ${experience}`,
            ).toEqual([])
          }
        }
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
            const { source } = generate({ goal, experience, timesPerWeek: dayCount }, seed)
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
      timesPerWeek: 2,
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
        timesPerWeek: 3,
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
        timesPerWeek: 3,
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

  it('prefers the ready-made plan that uses the equipment the user has', () => {
    const libraryIds = (equipment: EquipmentId[], experience: 'beginner' | 'intermediate') =>
      new Set(
        Array.from({ length: 20 }, (_, seed) =>
          // None of these has cardio, so they are for who does it elsewhere.
          generate({ goal: 'fitness', experience, equipment, otherCardio: 'plenty' }, seed, true),
        ).flatMap(({ source }) =>
          source.days.map((day) => ('library' in day ? day.library : 'generated')),
        ),
      )

    expect(libraryIds([...equipmentIds], 'intermediate')).toEqual(
      new Set(['kettlebell-full-body', 'kettlebell-basics']),
    )
    expect(libraryIds([...equipmentIds], 'beginner')).toEqual(
      new Set(['full-body-a', 'full-body-b', 'machines-a', 'machines-b']),
    )
    expect(libraryIds(['resistance-band'], 'beginner')).toEqual(
      new Set(['band-full-body-a', 'band-full-body-b']),
    )
    expect(libraryIds(['bodyweight'], 'beginner')).toEqual(
      new Set(['bodyweight-basics', 'bodyweight-basics-b']),
    )
  })

  it('trains calves and shins on every strength day of a running plan', () => {
    for (const experience of experiences) {
      for (const sessionMinutes of [30, 45, 60]) {
        for (const equipment of equipmentSets) {
          const label = `${experience}/${sessionMinutes}min/${equipment.length}eq`
          const { source, notes } = generate({
            goal: 'sport',
            sport: 'running',
            experience,
            sessionMinutes,
            equipment,
            timesPerWeek: 4,
          })
          expect(
            notes.map(({ code }) => code),
            label,
          ).not.toContain('over-budget')

          for (const routine of source.routines.filter(({ name }) => name.startsWith('Sport'))) {
            const ids = blockExerciseIds({ name: '', blocks: routine.blocks.slice(1) })
            const trains = (muscle: 'calves' | 'ankles') =>
              ids.some((id) => (exerciseCatalogById.get(id)?.muscles[muscle] ?? 0) >= 3)
            expect(trains('calves'), label).toBe(true)
            expect(trains('ankles'), label).toBe(true)
          }
        }
      }
    }
  })

  it('gives runners with three days a plan that runs, unless the knees need care', () => {
    const libraryDays = (overrides: Partial<GeneratorOptions>) =>
      generate({ goal: 'sport', sport: 'running', ...overrides }, 42, true).source.days.map(
        (day) => ('library' in day ? day.library : 'generated'),
      )

    expect(libraryDays({ experience: 'beginner', equipment: equipmentPresets.none })).toEqual([
      'walk-run',
      'runner-strength-home',
    ])
    expect(libraryDays({ experience: 'intermediate', equipment: equipmentPresets.none })).toEqual([
      'tempo-run',
      'runner-strength-home',
      'easy-run',
    ])
    expect(libraryDays({ experience: 'beginner', easeOn: ['knees'] })).not.toContain('walk-run')
  })

  it('trains single legs, sideways and a leg hold on every strength day of a ski plan', () => {
    const lateral = [
      'lateral-lunge',
      'cossack-squat',
      'skater-jump',
      'line-hop',
      'lateral-band-walk',
      'clamshell',
    ]

    for (const experience of experiences) {
      for (const sessionMinutes of [30, 45, 60]) {
        for (const equipment of equipmentSets) {
          for (const easeOn of [[], ['knees']] as const) {
            const label = `${experience}/${sessionMinutes}min/${equipment.length}eq/${easeOn}`
            const { source, notes } = generate({
              goal: 'sport',
              sport: 'skiing',
              experience,
              sessionMinutes,
              equipment,
              easeOn: [...easeOn],
              timesPerWeek: 4,
            })
            expect(
              notes.map(({ code }) => code),
              label,
            ).not.toContain('over-budget')

            for (const routine of source.routines.filter(({ name }) => name.startsWith('Sport'))) {
              const ids = blockExerciseIds({ name: '', blocks: routine.blocks.slice(1) })
              expect(ids.filter((id) => lateral.includes(id)).length, label).toBe(1)
              expect(
                ids.filter((id) => ['wall-sit', 'tuck-hold', 'split-squat-hold'].includes(id))
                  .length,
                label,
              ).toBe(1)
              expect(new Set(ids).size, label).toBe(ids.length)
              expect(routine.description, label).toContain('Strength for skiing')
              if (sessionMinutes === 60) {
                const lunges = ids.filter((id) => exerciseCatalogById.get(id)?.pattern === 'lunge')
                expect(
                  lunges.some((id) => !lateral.includes(id)),
                  label,
                ).toBe(true)
              }
            }
          }
        }
      }
    }
  })

  it('gives football, basketball and climbing days what the sport asks for', () => {
    const wanted = {
      football: [
        ['nordic-curl', 'sliding-leg-curl', 'leg-curl', 'hamstring-walkout'],
        ['copenhagen-plank', 'hip-adduction-machine', 'cossack-squat', 'lateral-lunge'],
      ],
      basketball: [
        [
          'ankle-eversion',
          'single-leg-calf-raise',
          'standing-calf-raise',
          'seated-calf-raise',
          'calf-raise-hold',
        ],
      ],
      climbing: [
        [
          'external-rotation',
          'side-lying-external-rotation',
          'y-t-w-raise',
          'face-pull',
          'band-pull-apart',
          'reverse-snow-angel',
        ],
      ],
    }
    for (const [sport, lists] of Object.entries(wanted)) {
      for (const experience of experiences) {
        for (const equipment of equipmentSets) {
          const { source, notes } = generate({
            goal: 'sport',
            sport: sport as GeneratorOptions['sport'],
            experience,
            equipment,
            sessionMinutes: 60,
          })
          const label = `${sport}/${experience}/${equipment.length}eq`
          expect(
            notes.map(({ code }) => code),
            label,
          ).not.toContain('over-budget')
          for (const routine of source.routines.filter(({ name }) => name.startsWith('Sport'))) {
            const ids = blockExerciseIds({ name: '', blocks: routine.blocks.slice(1) })
            // Without the machine, every hamstring exercise is above a beginner.
            const found = lists.filter((list) => ids.some((id) => list.includes(id))).length
            expect(found, label).toBeGreaterThanOrEqual(
              experience !== 'beginner' || equipment.includes('machine') ? lists.length : 1,
            )
            expect(new Set(ids).size, label).toBe(ids.length)
          }
        }
      }
    }
  })

  it('puts balance in the warm-up of the sports that ask for it, and never against the user', () => {
    const balance = (sport: GeneratorOptions['sport'], answer?: boolean) =>
      generate({
        goal: 'sport',
        sport,
        ...(answer === undefined ? {} : { balance: answer }),
      }).source.routines.flatMap(({ name, blocks }) =>
        name.startsWith('Sport')
          ? [
              blockExerciseIds({ name, blocks: blocks.slice(0, 1) }).some((id) =>
                balanceIds.includes(id),
              ),
            ]
          : [],
      )
    for (const sport of ['football', 'basketball', 'skiing'] as const) {
      expect(balance(sport), sport).not.toContain(false)
      expect(balance(sport, false), sport).not.toContain(true)
    }
    expect(balance('climbing')).not.toContain(true)
  })

  it('keeps the ski tuck and jump turns to the sports that use them', () => {
    // Someone who already jumps: the others get there step by step.
    const jumps = { steps: [3, 3, 3, 3], restDays: 5, lastWeek: 1 }
    const drawn = (overrides: Partial<GeneratorOptions>) =>
      new Set(
        Array.from({ length: 30 }, (_, seed) =>
          sourceExerciseIds(
            generatePlan(options({ sessionMinutes: 60, timesPerWeek: 4, ...overrides }), {
              ...context,
              seed,
              jumps,
            }).source,
          ),
        ).flat(),
      )
    const intermediate = { goal: 'sport', experience: 'intermediate' } as const

    const skiing = drawn({ ...intermediate, sport: 'skiing' })
    expect(skiing).toContain('tuck-hold')
    expect(skiing).toContain('jump-turn')
    expect(drawn({ ...intermediate, sport: 'cycling' })).not.toContain('jump-turn')
    for (const goal of goals) {
      const sport = goal === 'sport' ? 'cycling' : null
      expect(drawn({ goal, sport, equipment: equipmentPresets.none }), goal).not.toContain(
        'tuck-hold',
      )
    }
  })

  it('gives padel and tennis players a ready-made plan twice a week', () => {
    const days = (sport: 'padel' | 'tennis', timesPerWeek: number) =>
      generate(
        { goal: 'sport', sport, experience: 'intermediate', sessionMinutes: 60, timesPerWeek },
        42,
        true,
      ).source.days.map((day) => ('library' in day ? day.library : 'generated'))

    for (const sport of ['padel', 'tennis'] as const) {
      expect(days(sport, 2)).toEqual(['racket-strength', 'racket-strength-home'])
      expect(days(sport, 3)).not.toContain('racket-strength')
    }
  })

  it('gives each sport with a pair of routines its ready-made plan twice a week', () => {
    const days = (sport: SportId) =>
      generate(
        { goal: 'sport', sport, experience: 'intermediate', sessionMinutes: 60, timesPerWeek: 2 },
        42,
        true,
      ).source.days.map((day) => ('library' in day ? day.library : 'generated'))

    expect(days('swimming')).toEqual(['swim-strength', 'swim-strength-home'])
    expect(days('cycling')).toEqual(['cycling-strength', 'cycling-strength-home'])
    expect(days('hiking')).toEqual(['hiking-strength', 'hiking-strength-home'])
    expect(days('football')).toEqual(['football-strength', 'football-strength-home'])
    expect(days('basketball')).toEqual(['basketball-strength', 'basketball-strength-home'])
    expect(days('climbing')).toEqual(['climbing-strength', 'climbing-strength-home'])
  })

  it('gives skiers a ready-made preseason plan', () => {
    const libraryDays = (overrides: Partial<GeneratorOptions>) =>
      generate({ goal: 'sport', sport: 'skiing', ...overrides }, 42, true).source.days.map((day) =>
        'library' in day ? day.library : 'generated',
      )

    const beginner = ['ski-strength-home', 'easy-cardio']
    expect(libraryDays({ experience: 'beginner', equipment: equipmentPresets.none })).toEqual(
      beginner,
    )
    expect(
      libraryDays({
        experience: 'beginner',
        equipment: equipmentPresets.none,
        easeOn: ['knees'],
      }),
    ).toEqual(beginner)
    const skier = { experience: 'intermediate', equipment: equipmentPresets.home } as const
    expect(libraryDays({ ...skier, timesPerWeek: 2 })).toEqual([
      'ski-strength',
      'ski-leg-endurance',
    ])
    // Both routines have jumps, so a third day a week would be one too many.
    expect(libraryDays({ ...skier, timesPerWeek: 3 })).not.toContain('ski-strength')
    // No question tells who climbs, so the touring plan is only for whoever picks it.
    expect(libraryDays({ ...skier, timesPerWeek: 3, sessionMinutes: 60 })).not.toContain(
      'uphill-walk',
    )
    expect(libraryDays({ ...skier, timesPerWeek: 2, easeOn: ['knees'] })).not.toContain(
      'ski-strength',
    )
  })

  it('trains the paddle, the pop-up and the shoulders on every strength day of a surf plan', () => {
    const shoulderCare = [
      'external-rotation',
      'side-lying-external-rotation',
      'internal-rotation',
      'y-t-w-raise',
      'face-pull',
      'band-pull-apart',
      'reverse-snow-angel',
    ]

    for (const experience of experiences) {
      for (const sessionMinutes of [30, 45, 60]) {
        for (const equipment of equipmentSets) {
          for (const easeOn of [[], ['knees']] as const) {
            const label = `${experience}/${sessionMinutes}min/${equipment.length}eq/${easeOn}`
            const { source, notes } = generate({
              goal: 'sport',
              sport: 'surfing',
              experience,
              sessionMinutes,
              equipment,
              easeOn: [...easeOn],
              timesPerWeek: 4,
            })
            expect(
              notes.map(({ code }) => code),
              label,
            ).not.toContain('over-budget')

            for (const routine of source.routines.filter(({ name }) => name.startsWith('Sport'))) {
              const ids = blockExerciseIds({ name: '', blocks: routine.blocks.slice(1) })
              expect(
                ids.some((id) => exerciseCatalogById.get(id)?.pattern === 'v-pull'),
                label,
              ).toBe(true)
              expect(ids.filter((id) => shoulderCare.includes(id)).length, label).toBe(1)
              expect(ids.filter((id) => id === 'surf-pop-up').length, label).toBe(
                easeOn.length === 0 ? 1 : 0,
              )
              expect(new Set(ids).size, label).toBe(ids.length)
              expect(routine.description, label).toContain('Strength for surfing')
            }
          }
        }
      }
    }
  })

  it('keeps the surf pop-up to surfers', () => {
    for (const goal of goals) {
      for (const sport of goal === 'sport' ? ['cycling', 'skiing', 'climbing'] : [null]) {
        const ids = new Set(
          Array.from({ length: 20 }, (_, seed) =>
            sourceExerciseIds(
              generate(
                { goal, sport: sport as GeneratorOptions['sport'], sessionMinutes: 60 },
                seed,
              ).source,
            ),
          ).flat(),
        )
        expect(ids, `${goal}/${sport}`).not.toContain('surf-pop-up')
      }
    }
  })

  it('gives surfers ready-made plans', () => {
    const libraryDays = (overrides: Partial<GeneratorOptions>) =>
      generate({ goal: 'sport', sport: 'surfing', ...overrides }, 42, true).source.days.map(
        (day) => ('library' in day ? day.library : 'generated'),
      )

    expect(libraryDays({ experience: 'beginner', equipment: equipmentPresets.none })).toEqual([
      'surf-strength-home',
      'easy-cardio',
    ])
    expect(
      libraryDays({
        experience: 'intermediate',
        equipment: equipmentPresets.home,
      }),
    ).toEqual(['surf-strength', 'surf-endurance'])
    expect(
      libraryDays({
        experience: 'intermediate',
        equipment: equipmentPresets.home,
        easeOn: ['knees'],
      }),
    ).not.toContain('surf-strength')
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
                  timesPerWeek: dayCount,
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
  }, 20_000)

  it('counts the reverse lunge as heavy only with dumbbells', () => {
    const lunge = exerciseCatalogById.get('reverse-lunge')
    const asked = (equipment: EquipmentId[]) => ({ equipment }) as GeneratorOptions

    expect(lunge && canBeLoaded(lunge, asked(equipmentPresets.none))).toBe(false)
    expect(lunge && canBeLoaded(lunge, asked(equipmentPresets.home))).toBe(true)
  })

  it.each(goals)('snapshots a representative %s plan', (goal) => {
    const { source } = generate({ goal, experience: 'intermediate', timesPerWeek: 3 })

    expect(source).toMatchSnapshot()
  })
})
