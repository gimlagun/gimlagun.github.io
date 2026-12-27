import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import {
  balanceIds,
  beginnerBalanceIds,
  equipmentPresets,
  experienceLevelIds,
  generatorGoalIds,
} from '@/data/planTemplates'
import { blockEstimatedSeconds, blockExercises, routineEstimatedSeconds } from './blocks'
import { isPlanGeneratorConfig } from './validators'
import { exerciseCatalogId } from './exerciseRef'
import {
  generatePlan,
  hasBalanceExercise,
  regenerateDay,
  sessionBudgetSeconds,
  type GeneratorOptions,
} from './planGenerator'
import { loadGeneratorOptions, saveGeneratorOptions } from './planGeneratorOptions'
import { compilePlanSource, type PlanSource } from './planSource'
import { refreshSwaps } from './planRefresh'
import {
  anotherSeed,
  generateRoutine,
  generatorOptions,
  matchingLibraryRoutines,
  routineFocusIds,
  routineGoalIds,
  routineMinutes,
  type RoutineRequest,
} from './routineGenerator'
import { initialRoutineRequest, isRoutineGeneratorOptions } from './routineGeneratorOptions'
import type { RoutineBlock, RoutineInput } from './routines'

const context = {
  seed: 7,
  t: (key: string) => key,
  language: 'en',
  favoriteKeys: [],
  performedCatalogIds: [],
  useLibrary: false,
}
const presets = [equipmentPresets.none, equipmentPresets.home, equipmentPresets['full-gym']]
const easeOn: GeneratorOptions['easeOn'] = ['knees', 'jumping']

const plan = (extra: Partial<GeneratorOptions> = {}): GeneratorOptions => ({
  goal: 'fitness',
  sport: null,
  experience: 'beginner',
  weekdays: [1, 3, 5],
  sessionMinutes: 45,
  equipment: equipmentPresets['full-gym'],
  easeOn: [],
  balance: true,
  ...extra,
})

const request = (extra: Partial<RoutineRequest> = {}): RoutineRequest => ({
  focus: 'full-body',
  goal: 'fitness',
  minutes: 45,
  experience: 'beginner',
  equipment: equipmentPresets['full-gym'],
  easeOn: [],
  balance: true,
  ...extra,
})

const compile = (source: PlanSource): RoutineInput[] =>
  compilePlanSource(source, {
    catalog: exerciseCatalog,
    existingRoutines: [],
    today: '2026-01-05',
    language: 'en',
  }).routines

const ids = (blocks: RoutineBlock[]): string[] =>
  blocks.flatMap((block) =>
    block.kind === 'interval'
      ? []
      : blockExercises(block).flatMap((item) => exerciseCatalogId(item.ref) ?? []),
  )

/** What is wrong with a day that should hold one balance block. */
function problems(blocks: RoutineBlock[], experience: string, minutes: number): string[] {
  const found: string[] = []
  const all = ids(blocks)
  const balance = all.filter((id) => balanceIds.includes(id))
  if (balance.length !== 1) {
    found.push(`balance ${balance.join()}`)
  }
  if (experience === 'beginner' && balance.some((id) => !beginnerBalanceIds.includes(id))) {
    found.push(`hard ${balance.join()}`)
  }
  const block = blocks.find((item) => ids([item]).some((id) => balanceIds.includes(id)))
  if (block?.kind !== 'sets' || block.sets > 2 || (minutes > 20 && block.sets !== 2)) {
    found.push('balance block')
  } else if (blockEstimatedSeconds(block) <= 0) {
    found.push('no time')
  }
  return found
}

describe('balance work', () => {
  it.each(routineFocusIds)('gives a %s routine one balance block within its time', (focus) => {
    const failures: string[] = []
    for (const goal of routineGoalIds) {
      for (const experience of experienceLevelIds) {
        for (const minutes of routineMinutes) {
          for (const equipment of presets) {
            const asked = request({ focus, goal, experience, minutes, equipment, easeOn })
            const { routine, notes } = generateRoutine(asked, context)
            const found = problems(routine.blocks, experience, minutes)
            const main = ids(routine.blocks.slice(focus === 'mobility' ? 0 : 1))
            if (new Set(main).size !== main.length) {
              found.push(`repeated ${main.join()}`)
            }
            if (
              routineEstimatedSeconds(routine) > sessionBudgetSeconds(minutes) &&
              !notes.some((note) => note.code === 'over-budget')
            ) {
              found.push('over budget')
            }
            if (found.length > 0) {
              failures.push(`${goal} ${experience} ${minutes} ${equipment.length}: ${found}`)
            }
          }
        }
      }
    }
    expect(failures.slice(0, 10)).toEqual([])
  })

  it.each(generatorGoalIds)('gives every day of a %s plan one balance block', (goal) => {
    const failures: string[] = []
    for (const experience of experienceLevelIds) {
      for (const dayCount of [1, 2, 3, 4, 5, 6, 7]) {
        for (const sessionMinutes of [20, 30, 45, 60, 75]) {
          for (const equipment of presets) {
            const { source, notes } = generatePlan(
              plan({
                goal,
                sport: goal === 'sport' ? 'basketball' : null,
                experience,
                sessionMinutes,
                equipment,
                easeOn,
                weekdays: [1, 2, 3, 4, 5, 6, 7].slice(0, dayCount),
              }),
              context,
            )
            const over = notes.some((note) => note.code === 'over-budget')
            for (const routine of compile(source)) {
              const found = problems(routine.blocks, experience, sessionMinutes)
              if (
                !over &&
                routineEstimatedSeconds(routine) > sessionBudgetSeconds(sessionMinutes)
              ) {
                found.push('over budget')
              }
              if (found.length > 0) {
                failures.push(`${experience} ${dayCount}d ${sessionMinutes} ${found}`)
              }
            }
          }
        }
      }
    }
    expect(failures.slice(0, 10)).toEqual([])
  })

  it('takes the place of a warm-up exercise in short sessions', () => {
    const warmup = (minutes: number) =>
      ids(generateRoutine(request({ minutes }), context).routine.blocks.slice(0, 1)).length
    expect([20, 30, 45].map(warmup)).toEqual([2, 2, 3])
  })

  it('changes nothing when off', () => {
    const blocks = (value: RoutineBlock[]) =>
      JSON.stringify(value, (key, item: unknown) => (key === 'id' ? undefined : item))
    for (const focus of routineFocusIds) {
      const off = generateRoutine(request({ focus, balance: false }), context)
      const missing = generateRoutine(request({ focus, balance: undefined }), context)
      expect(blocks(off.routine.blocks)).toBe(blocks(missing.routine.blocks))
    }
    for (const goal of generatorGoalIds) {
      expect(generatePlan(plan({ goal, balance: false }), context)).toEqual(
        generatePlan(plan({ goal, balance: undefined }), context),
      )
    }
    expect('balance' in generatorOptions(request({ balance: false }), 'upper')).toBe(false)
  })

  it('offers only ready-made plans and routines that train balance', () => {
    const routines = matchingLibraryRoutines(request({ focus: 'mobility', minutes: 20 }), 100)
    expect(routines.every(hasBalanceExercise)).toBe(true)

    for (const goal of generatorGoalIds) {
      for (const sessionMinutes of [30, 60]) {
        const { source } = generatePlan(plan({ goal, sessionMinutes }), {
          ...context,
          useLibrary: true,
        })
        for (const routine of compile(source)) {
          expect(ids(routine.blocks).some((id) => balanceIds.includes(id))).toBe(true)
        }
      }
    }
  })

  it('stays when a day is regenerated or the plan refreshed', () => {
    const options = plan({ experience: 'advanced' })
    const { source } = generatePlan(options, context)
    const again = compile(regenerateDay(source, 1, options, context))
    const routines = compile(source)
    const swaps = refreshSwaps(
      routines.map(({ blocks }, index) => ({ id: String(index), blocks })),
      options,
      3,
      [],
    )

    for (const routine of again) {
      expect(problems(routine.blocks, 'advanced', 45)).toEqual([])
    }
    routines.forEach((routine, index) => {
      for (const swap of swaps[index] ?? []) {
        const block = routine.blocks[swap.blockIndex] as RoutineBlock
        const before = ids([block])[swap.exerciseIndex] ?? ''
        expect(balanceIds.includes(swap.exerciseId)).toBe(balanceIds.includes(before))
      }
    })
  })

  it('does not count for another version of a routine', () => {
    const seed = anotherSeed(request(), context)
    expect(seed).not.toBeNull()
  })

  it('is kept by both generators’ stored answers', () => {
    saveGeneratorOptions(plan())
    expect(loadGeneratorOptions()?.balance).toBe(true)
    saveGeneratorOptions(plan({ balance: 'yes' as unknown as boolean }))
    expect(loadGeneratorOptions()).not.toHaveProperty('balance')
    window.localStorage.clear()

    expect(isRoutineGeneratorOptions({ ...request(), seed: 1 })).toBe(true)
    expect(isRoutineGeneratorOptions({ ...request({ balance: undefined }), seed: 1 })).toBe(true)
    expect(isRoutineGeneratorOptions({ ...request(), balance: 'yes', seed: 1 })).toBe(false)
    expect(isPlanGeneratorConfig({ options: plan(), seed: 1 })).toBe(true)
    expect(isPlanGeneratorConfig({ options: { ...plan(), balance: 1 }, seed: 1 })).toBe(false)
    expect(initialRoutineRequest(plan()).balance).toBe(true)
  })
})
