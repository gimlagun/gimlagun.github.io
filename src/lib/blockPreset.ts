import type { Block } from './blockModel'
import { createBlock, createExercise, createFormat, createTarget } from './blockHelpers'
import { catalogExercise } from './exerciseRef'

/**
 * The name the app gives a block, worked out from its format and exercises. It is never stored: a
 * block is whatever its format says, and an editor offers these names only to fill one in.
 */
export type BlockPreset = 'sets' | 'circuit' | 'interval' | 'amrap' | 'emom' | 'ladder' | 'forTime'

/** The presets in the order an editor offers them. */
export const blockPresets: readonly BlockPreset[] = [
  'sets',
  'circuit',
  'interval',
  'amrap',
  'emom',
  'ladder',
  'forTime',
]

/**
 * What an editor offers to start a block from. The extra ones are starting points only: they are
 * never stored or worked out from a block, which reads as the preset it resembles.
 */
export type StartingPoint = BlockPreset | 'superset' | 'tabata' | 'hiit'

/** The starting points in the order an editor offers them. */
export const startingPoints: readonly StartingPoint[] = [
  'sets',
  'superset',
  'circuit',
  'interval',
  'tabata',
  'hiit',
  'emom',
  'amrap',
  'forTime',
  'ladder',
]

/** Longest window that makes several exercises an EMOM: any more is a circuit on a timer. */
const MAX_EMOM_SECONDS = 60

/** Whether the only exercise is a hold: the catalog measures it in time and it is not cardio. */
function isHold(block: Block): boolean {
  const catalog = block.exercises[0] ? catalogExercise(block.exercises[0].ref) : undefined
  return catalog !== undefined && catalog.metric === 'time' && catalog.pattern !== 'cardio'
}

/** A distance to cover with Done, in cardio or free text: repeats of a run, a row or a swim. */
function isDistanceInterval(block: Block): boolean {
  const [exercise] = block.exercises
  if (!exercise) {
    return false
  }

  const catalog = catalogExercise(exercise.ref)
  return (
    exercise.targets[0]?.metric === 'distance' &&
    (catalog === undefined || catalog.pattern === 'cardio')
  )
}

export function blockPreset(block: Block): BlockPreset {
  const { format } = block
  const single = block.exercises.length <= 1

  switch (format.kind) {
    case 'amrap':
      return 'amrap'
    case 'forTime':
      return block.exercises.some((exercise) => exercise.targets.length > 1) ? 'ladder' : 'forTime'
    case 'timed':
      return single ? (isHold(block) ? 'sets' : 'interval') : 'circuit'
    case 'untilDone':
      return single ? (isDistanceInterval(block) ? 'interval' : 'sets') : 'circuit'
    case 'every':
      return single ? 'sets' : format.seconds <= MAX_EMOM_SECONDS ? 'emom' : 'circuit'
  }
}

/** A new block as an editor offers it: the format and the exercises a preset starts from. */
export function createPresetBlock(preset: StartingPoint): Block {
  switch (preset) {
    case 'superset':
      return createBlock(createFormat('untilDone'), {
        exercises: [createExercise(), createExercise()],
      })
    case 'tabata':
      return createBlock(createFormat('timed'), {
        exercises: [createExercise({ targets: [createTarget({ metric: 'time', value: null })] })],
      })
    case 'hiit':
      return createBlock(
        { kind: 'timed', rounds: 3, workSeconds: 40, restSeconds: 20, restBetweenRounds: 60 },
        {
          exercises: Array.from({ length: 3 }, () =>
            createExercise({ targets: [createTarget({ metric: 'time', value: null })] }),
          ),
        },
      )
    case 'sets':
      return createBlock(createFormat('untilDone'))
    case 'circuit':
      return createBlock(createFormat('untilDone'), {
        exercises: [createExercise(), createExercise()],
      })
    case 'interval':
      return createBlock(
        { kind: 'timed', rounds: 8, workSeconds: 60, restSeconds: 60, restBetweenRounds: null },
        {
          exercises: [createExercise({ targets: [createTarget({ metric: 'time', value: null })] })],
        },
      )
    case 'amrap':
      return createBlock(createFormat('amrap'))
    case 'emom':
      return createBlock(createFormat('every'), {
        exercises: [createExercise(), createExercise()],
      })
    case 'ladder': {
      const scheme = [21, 15, 9]
      return createBlock(
        { kind: 'forTime', rounds: scheme.length, capSeconds: null },
        {
          exercises: [createExercise({ targets: scheme.map((value) => createTarget({ value })) })],
        },
      )
    }
    case 'forTime':
      return createBlock(createFormat('forTime'))
  }
}
