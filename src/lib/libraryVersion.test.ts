import { beforeEach, describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines, libraryRoutine } from '@/data/defaultRoutines'
import { createBlock, createExercise, createFormat, createTarget } from './blockHelpers'
import type { Block, Exercise } from './blockModel'
import { blocksChanged, blocksEquipment, followLibrary, isFromLibrary } from './libraryVersion'
import { catalogExerciseRef, type Routine } from './routines'

const exercisesOf = (blocks: Block[]): Exercise[] => blocks.flatMap((block) => block.exercises)

/** The blocks with the exercise at a place changed. */
function withExercise(
  blocks: Block[],
  blockIndex: number,
  exerciseIndex: number,
  change: (exercise: Exercise) => Exercise,
): Block[] {
  return blocks.map((block, at) =>
    at === blockIndex
      ? {
          ...block,
          exercises: block.exercises.map((exercise, index) =>
            index === exerciseIndex ? change(exercise) : exercise,
          ),
        }
      : block,
  )
}

const withWeights = (exercise: Exercise, weightKg: number | null): Exercise => ({
  ...exercise,
  targets: exercise.targets.map((target) => ({ ...target, weightKg })),
})

const push = (() => {
  const routine = libraryRoutine('push-day')
  if (!routine) {
    throw new Error('push-day is in the library')
  }
  return routine
})()

function copyOf(blocks = createRoutineFromDefault(push, 'en').blocks): Routine {
  return {
    ...createRoutineFromDefault(push, 'en'),
    blocks,
    id: 'copy',
    libraryRoutineId: 'push-day',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
}

beforeEach(() => localStorage.clear())

describe('followLibrary', () => {
  const current = createRoutineFromDefault(push, 'en')

  it('shows the library as it is now, whatever was stored', () => {
    const fewer: Block = {
      ...current.blocks[0],
      format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
    } as Block
    const old = { ...copyOf([fewer]), name: 'Old name' }
    const shown = followLibrary(old, 'en')

    expect(shown.name).toBe(current.name)
    expect(shown.id).toBe(old.id)
    expect(shown.updatedAt).toBe(old.updatedAt)
    expect(blocksChanged(shown.blocks, current.blocks)).toBe(false)
  })

  it('gives a saved routine the points of the library by itself', () => {
    const library = libraryRoutine('balance-basics')!
    const stored = { ...copyOf(), libraryRoutineId: library.id, description: 'One old paragraph.' }
    expect(followLibrary(stored, 'es').description).toContain(
      `- **Antes de empezar:** ${library.points?.check?.es}`,
    )
  })

  it('takes a weight the library has where none was saved', () => {
    const none = current.blocks.map((block) => ({
      ...block,
      exercises: block.exercises.map((exercise) => withWeights(exercise, null)),
    }))
    const weightsOf = (blocks: Block[]) =>
      exercisesOf(blocks).map(({ targets }) => targets.map((target) => target.weightKg))
    expect(weightsOf(followLibrary(copyOf(none), 'en').blocks)).toEqual(weightsOf(current.blocks))
  })

  it('keeps the weights by exercise, also when the exercise has moved', () => {
    const heavier = current.blocks.map((block, index) => ({
      ...block,
      exercises: block.exercises.map((exercise) => withWeights(exercise, index + 10)),
    }))
    const expected = exercisesOf(heavier).map(({ targets }) => targets.map((t) => t.weightKg))
    const shown = followLibrary(copyOf([...heavier].reverse()), 'en')

    expect(exercisesOf(shown.blocks).map(({ targets }) => targets.map((t) => t.weightKg))).toEqual(
      expected,
    )
  })

  it('keeps the weights target by target, and one weight for all when it was one', () => {
    const format = current.blocks[0]?.format ?? createFormat('untilDone')
    const isBench = (exercise: Exercise) =>
      exercise.ref.source === 'catalog' && exercise.ref.catalogId === 'bench-press'
    const shownBench = (stored: Exercise) =>
      exercisesOf(
        followLibrary(copyOf([createBlock(format, { exercises: [stored] })]), 'en').blocks,
      ).find(isBench)
    const count = exercisesOf(current.blocks).find(isBench)?.targets.length ?? 1

    // As many targets as the library prescribes: each keeps its own.
    const weights = Array.from({ length: count }, (_, at) => 50 + at * 5)
    const own = createExercise({
      ref: catalogExerciseRef('bench-press'),
      targets: weights.map((weightKg) => createTarget({ weightKg })),
    })
    expect(shownBench(own)?.targets.map((target) => target.weightKg)).toEqual(weights)

    // One weight stored for what the library now prescribes in several targets.
    const single = createExercise({
      ref: catalogExerciseRef('bench-press'),
      targets: [createTarget({ weightKg: 72.5 })],
    })
    expect(shownBench(single)?.targets.every((target) => target.weightKg === 72.5)).toBe(true)
  })

  it('follows a pyramid target by target', () => {
    const library = defaultRoutines.find((routine) =>
      exercisesOf(createRoutineFromDefault(routine, 'en').blocks).some(
        ({ targets }) => targets.length > 1,
      ),
    )
    expect(library).toBeDefined()
    const blocks = createRoutineFromDefault(library ?? push, 'en').blocks
    const picked = blocks.map((block) => ({
      ...block,
      exercises: block.exercises.map((exercise) => ({
        ...exercise,
        targets: exercise.targets.map((target, at) => ({ ...target, weightKg: 20 + at })),
      })),
    }))
    const shown = followLibrary({ ...copyOf(picked), libraryRoutineId: library?.id ?? null }, 'en')
    const weights = (list: Block[]) =>
      exercisesOf(list).map(({ targets }) => targets.map((target) => target.weightKg))

    expect(weights(shown.blocks)).toEqual(weights(picked))
  })

  it('gives the same, unique ids on every read', () => {
    const first = followLibrary(copyOf(), 'en')
    expect(followLibrary(copyOf(), 'en')).toEqual(first)

    for (const library of defaultRoutines) {
      const { blocks } = followLibrary({ ...copyOf(), libraryRoutineId: library.id }, 'en')
      const ids = blocks.flatMap((block) => [block.id, ...block.exercises.map(({ id }) => id)])
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it("leaves alone the user's own and those the library no longer has", () => {
    for (const libraryRoutineId of [null, 'gone']) {
      const own = { ...copyOf(current.blocks.slice(0, 1)), libraryRoutineId }
      expect(followLibrary(own, 'en')).toBe(own)
      expect(isFromLibrary(own)).toBe(false)
    }
    expect(isFromLibrary(copyOf())).toBe(true)
  })
})

describe('comparing blocks', () => {
  it('ignores ids, weights and names of catalog exercises, and sees swaps, rounds, reps and removals', () => {
    const original = createRoutineFromDefault(push, 'en').blocks
    const heavier = original.map((block) => ({
      ...block,
      exercises: block.exercises.map((exercise) => ({
        ...withWeights(exercise, 99),
        id: `other-${exercise.id}`,
        warmup: exercise.warmup.map((set) => ({ ...set, weightKg: 99 })),
      })),
    }))
    expect(blocksChanged(heavier, createRoutineFromDefault(push, 'en').blocks)).toBe(false)

    const swapped = withExercise(original, 0, 0, (exercise) => ({
      ...exercise,
      ref: catalogExerciseRef('push-up'),
    }))
    const fewerRounds = original.map((block, index) =>
      index === 0 && block.format.kind === 'every'
        ? { ...block, format: { ...block.format, rounds: block.format.rounds - 1 } }
        : block,
    )
    const moreReps = withExercise(original, 0, 0, (exercise) => ({
      ...exercise,
      targets: exercise.targets.map((target) => ({ ...target, value: 12 })),
    }))
    const rpe = withExercise(original, 0, 0, (exercise) => ({
      ...exercise,
      targets: exercise.targets.map((target) => ({ ...target, rpe: 9 })),
    }))
    const removed = original.map((block, index) =>
      index === 1 ? { ...block, exercises: block.exercises.slice(1) } : block,
    )
    for (const changed of [swapped, fewerRounds, moreReps, rpe, removed]) {
      expect(blocksChanged(changed, original)).toBe(true)
    }

    const run = (name: string | null, id: string): Block =>
      createBlock(
        { kind: 'timed', rounds: 2, workSeconds: 60, restSeconds: 30, restBetweenRounds: null },
        {
          id,
          exercises: [
            createExercise({
              id: `${id}-e`,
              ref: catalogExerciseRef('running', name),
              targets: [createTarget({ metric: 'time', value: null })],
            }),
          ],
        },
      )
    expect(blocksChanged([run('Run', 'a')], [run('Correr', 'b')])).toBe(false)
    expect(blocksChanged([run('Run', 'a')], [run(null, 'b')])).toBe(false)
  })

  it('lists the equipment the exercises need, in catalog order and without repeats', () => {
    const blocks = createRoutineFromDefault(push, 'en').blocks
    expect(blocksEquipment(blocks)).toEqual(expect.arrayContaining(['barbell', 'bench']))

    const bodyweight = withExercise(blocks, 0, 0, (exercise) => ({
      ...exercise,
      ref: catalogExerciseRef('push-up'),
    }))
    const needed = blocksEquipment(bodyweight)
    expect(new Set(needed).size).toBe(needed.length)
    expect(needed).toContain('bodyweight')
    expect(blocksEquipment([])).toEqual([])
  })
})
