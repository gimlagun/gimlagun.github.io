import { describe, expect, it } from 'vitest'
import { equipmentIds } from '@/data/exercises'
import {
  easeOnAreaIds,
  equipmentPresets,
  experienceLevelIds,
  generatorGoalIds,
  jumpLadder,
  type EaseOnArea,
  type ExperienceLevel,
} from '@/data/planTemplates'
import { isInterval, isSets, roundsOf, workSeconds } from '@/test/generatedBlocks'
import { exerciseCatalogId } from './exerciseRef'
import { jumpHistory, jumpStep, ladderStep, restedForJumps, type JumpHistory } from './jumps'
import { blockExerciseIds, generatePlan } from './planGenerator'
import { generateRoutine, routineFocusIds, type RoutineRequest } from './routineGenerator'
import type { WorkoutSession } from './routines'
import { exerciseSeconds } from './timeAmounts'

const now = new Date(2026, 5, 20, 12)

function session(daysAgo: number, ids: string[], value = 5): WorkoutSession {
  const finishedAt = new Date(2026, 5, 20 - daysAgo, 9).toISOString()
  return {
    id: `${daysAgo}`,
    routineId: 'r',
    routineName: 'R',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 60,
    prescription: [],
    items: ids.map((catalogId) => ({
      blockId: 'b',
      exerciseName: catalogId,
      catalogId,
      roundIndex: 0,
      setIndex: 0,
      side: null,
      target: { metric: 'reps', value: 5, weightKg: null, rpe: null },
      actual: { value, weightKg: null, rpe: null, durationSeconds: null },
      completedAt: finishedAt,
    })),
    plan: null,
    notes: '',
  }
}

const history = (...steps: number[]): JumpHistory => ({ steps, restDays: 5, lastWeek: 1 })
const step = (
  experience: ExperienceLevel,
  { age = 40, easeOn = [], done }: { age?: number; easeOn?: EaseOnArea[]; done?: number[] } = {},
) => jumpStep({ experience, easeOn }, age, done && history(...done))

describe('jumpHistory', () => {
  it('keeps the highest step of each recent session, and when the last jumps were', () => {
    const sessions = [
      session(1, ['fast-sit-to-stand']),
      session(3, ['pogo-jump', 'squat-jump', 'back-squat']),
      session(10, ['pogo-jump']),
      session(12, ['back-squat']),
      session(200, ['drop-jump']),
    ]
    expect(jumpHistory(sessions, now)).toEqual({ steps: [0, 2, 1], restDays: 3, lastWeek: 1 })
  })

  it('does not count sets with nothing done', () => {
    expect(jumpHistory([session(1, ['squat-jump'], 0)], now)).toEqual({
      steps: [],
      restDays: null,
      lastWeek: 0,
    })
  })
})

describe('jumpStep', () => {
  it('starts low, and lower with age', () => {
    expect(experienceLevelIds.map((id) => step(id))).toEqual([0, 2, 2])
    expect(experienceLevelIds.map((id) => step(id, { age: 70 }))).toEqual([0, 1, 1])
  })

  it('goes up one step after enough sessions, up to the last of the level', () => {
    expect(step('beginner', { done: [0, 0, 0] })).toBe(0)
    expect(step('beginner', { done: [0, 0, 0, 0] })).toBe(1)
    expect(step('beginner', { done: [3, 3, 3, 3] })).toBe(1)
    expect(step('intermediate', { done: [1, 1, 1, 1] })).toBe(2)
    expect(step('intermediate', { done: [2, 2, 2, 2] })).toBe(3)
    expect(step('intermediate', { done: [4, 4, 4, 4] })).toBe(3)
    expect(step('advanced', { done: [3, 3, 3, 3] })).toBe(4)
    // Later in life it takes longer, but who already jumps keeps their step.
    expect(step('intermediate', { age: 70, done: [1, 1, 1, 1] })).toBe(1)
    expect(step('advanced', { age: 70, done: Array<number>(8).fill(3) })).toBe(4)
  })

  it('has no jumps when they are off or the knees are sore, and only small ones for the back', () => {
    const done = [3, 3, 3, 3]
    expect(step('advanced', { easeOn: ['jumping'], done })).toBe(0)
    expect(step('advanced', { easeOn: ['knees'], done })).toBe(0)
    expect(step('advanced', { easeOn: ['lower-back'], done })).toBe(1)
    expect(step('beginner', { easeOn: ['lower-back'] })).toBe(0)
  })
})

describe('restedForJumps', () => {
  it('asks for a day between and two days a week at most', () => {
    const rested = (restDays: number | null, lastWeek: number) =>
      restedForJumps({ steps: [], restDays, lastWeek })
    expect(restedForJumps(undefined)).toBe(true)
    expect(rested(null, 0)).toBe(true)
    expect(rested(1, 1)).toBe(false)
    expect(rested(2, 1)).toBe(true)
    expect(rested(2, 2)).toBe(false)
  })
})

describe('jumps in what the generators make', () => {
  const context = {
    t: (key: string) => key,
    language: 'en',
    favoriteKeys: Object.keys(jumpLadder).map((id) => `catalog:${id}`),
    performedCatalogIds: [],
  }
  const cases = experienceLevelIds.flatMap((experience) =>
    [null, ...easeOnAreaIds].flatMap((area) =>
      [undefined, history(1, 1, 1, 1), history(3, 3, 3, 3, 3, 3, 3, 3)].flatMap((jumps) =>
        [40, 70].map((age) => ({ experience, easeOn: area ? [area] : [], jumps, age })),
      ),
    ),
  )
  const tooHigh = (ids: string[], most: number) => ids.filter((id) => (ladderStep(id) ?? 0) > most)

  it.each(routineFocusIds)('never go above the step of the user in a %s routine', (focus) => {
    for (const { experience, easeOn, jumps, age } of cases) {
      const most = jumpStep({ experience, easeOn }, age, jumps)
      for (const seed of [1, 2]) {
        const { routine } = generateRoutine(
          {
            focus,
            goal: 'fitness',
            minutes: 45,
            experience,
            easeOn,
            equipment: [...equipmentIds],
          },
          { ...context, seed, age, jumps },
        )
        const ids = routine.blocks.flatMap((block) =>
          isInterval(block)
            ? []
            : block.exercises.flatMap(({ ref }) => exerciseCatalogId(ref) ?? []),
        )
        expect(tooHigh(ids, most), `${focus} ${experience} ${easeOn} ${age}`).toEqual([])
      }
    }
  })

  it.each(generatorGoalIds)('never go above the step of the user in a %s plan', (goal) => {
    for (const { experience, easeOn, jumps, age } of cases) {
      const most = jumpStep({ experience, easeOn }, age, jumps)
      const { source } = generatePlan(
        {
          goal,
          sport: goal === 'sport' ? 'skiing' : null,
          experience,
          easeOn,
          weekdays: [1, 3, 5],
          sessionMinutes: 60,
          equipment: equipmentPresets['full-gym'],
        },
        { ...context, seed: 3, age, jumps, useLibrary: false },
      )
      const ids = source.routines.flatMap(({ blocks }) => blocks.flatMap(blockExerciseIds))
      expect(tooHigh(ids, most), `${goal} ${experience} ${easeOn} ${age}`).toEqual([])
    }
  })

  const routineFor = (
    extra: Partial<RoutineRequest>,
    seed: number,
    age = 40,
    jumps?: JumpHistory,
  ) =>
    generateRoutine(
      {
        focus: 'full-body',
        goal: 'fitness',
        minutes: 45,
        experience: 'intermediate',
        easeOn: [],
        equipment: equipmentPresets.home,
        ...extra,
      },
      { ...context, seed, age, jumps },
    ).routine
  const seeds = Array.from({ length: 40 }, (_, index) => index)

  it('take some of the power blocks, with few landings and fewer with age', () => {
    const jumping = (age: number, count = seeds.length) =>
      Array.from({ length: count }, (_, seed) => seed).flatMap((seed) => {
        const { blocks, description } = routineFor({}, seed, age)
        const block = blocks[1]
        const exercise = isSets(block) ? block.exercises[0] : undefined
        const id = exercise ? exerciseCatalogId(exercise.ref) : null
        if (!isSets(block) || !exercise || !id || !ladderStep(id)) {
          return []
        }
        expect(description).toContain('routineGenerator.descriptions.jumps')
        return [`${id} ${roundsOf(block)}x${workSeconds(block)}`]
      })
    expect(new Set(jumping(40, 160))).toEqual(
      new Set([
        'pogo-jump 3x10',
        'line-hop 3x5',
        'a-skip 3x10',
        'snap-down 3x5',
        'squat-jump 3x5',
        'hop-and-hold 3x3',
      ]),
    )
    expect(new Set(jumping(70, 160))).toEqual(
      new Set(['pogo-jump 3x6', 'line-hop 3x3', 'a-skip 3x6', 'snap-down 3x3']),
    )
    expect(jumping(40).length).toBeGreaterThan(5)
    expect(jumping(40).length).toBeLessThan(24)
  })

  it('rest longer after a drop jump, which has fewer repetitions', () => {
    const doses = new Set(
      seeds.flatMap((seed) => {
        const { blocks } = routineFor(
          { experience: 'advanced', equipment: [...equipmentIds] },
          seed,
          40,
          history(3, 3, 3, 3, 3, 3, 3, 3),
        )
        const block = blocks[1]
        const exercise = isSets(block) ? block.exercises[0] : undefined
        const id = exercise ? exerciseCatalogId(exercise.ref) : null
        if (!isSets(block) || block.format.kind !== 'every' || !exercise || !id) {
          return []
        }
        // The window holds the work and the rest, rounded up a little.
        const rest = block.format.seconds - exerciseSeconds(exercise)
        return ladderStep(id)
          ? [`${id} ${roundsOf(block)}x${workSeconds(block)} ${rest >= 90 ? 'long' : 'usual'}`]
          : []
      }),
    )
    expect(doses).toContain('drop-jump 3x3 long')
    expect(doses).toContain('jump-lunge 3x3 usual')
    expect([...doses].filter((dose) => dose.endsWith('long'))).toEqual(['drop-jump 3x3 long'])
  })

  it('teach beginners to land once they are ready to jump, and drop nobody without a box', () => {
    const jumpsOf = (extra: Partial<RoutineRequest>, jumps?: JumpHistory) =>
      new Set(
        Array.from({ length: 120 }, (_, seed) => {
          const block = routineFor(extra, seed, 40, jumps).blocks[1]
          const exercise = isSets(block) ? block.exercises[0] : undefined
          return exercise ? exerciseCatalogId(exercise.ref) : null
        }),
      )
    const bare = equipmentPresets.none
    const ready = history(0, 0, 0, 0)
    expect(jumpsOf({ experience: 'beginner', equipment: bare }, ready)).toContain('snap-down')
    expect(jumpsOf({ experience: 'beginner', equipment: bare })).not.toContain('snap-down')
    const everything = [...equipmentIds]
    expect(jumpsOf({ equipment: everything })).toContain('depth-drop')
    expect(jumpsOf({ equipment: everything.filter((id) => id !== 'box') })).not.toContain(
      'depth-drop',
    )
    expect(jumpsOf({ experience: 'beginner', equipment: everything }, ready)).not.toContain(
      'depth-drop',
    )
  })

  it('wait a day after the last ones', () => {
    for (const seed of seeds) {
      const { blocks } = routineFor({}, seed, 40, { steps: [1], restDays: 1, lastWeek: 1 })
      const block = blocks[1]
      const exercise = isSets(block) ? block.exercises[0] : undefined
      const id = exercise ? exerciseCatalogId(exercise.ref) : null
      expect(ladderStep(id ?? '')).toBeUndefined()
    }
  })

  it('leave long bouts of bouncing for later when starting at 65 or more', () => {
    const bounces = (age: number, jumps?: JumpHistory) =>
      seeds.some((seed) =>
        routineFor(
          { focus: 'conditioning', experience: 'beginner', equipment: equipmentPresets.none },
          seed,
          age,
          jumps,
        ).blocks.some(
          (block) =>
            !isInterval(block) &&
            block.exercises.some(({ ref }) =>
              ['jumping-jack', 'high-knees'].includes(exerciseCatalogId(ref) ?? ''),
            ),
        ),
      )
    expect(bounces(40)).toBe(true)
    expect(bounces(65)).toBe(false)
    expect(bounces(65, history(0, 0, 0, 0, 0, 0, 0, 0))).toBe(true)
  })
})
