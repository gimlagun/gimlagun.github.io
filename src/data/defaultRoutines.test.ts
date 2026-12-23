// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createRoutineFromDefault,
  defaultRoutineCategoryIds,
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  materializeLibraryRoutine,
  routineDurationId,
  routineDurationIds,
  routineLevelIds,
  type DefaultBlock,
  type DefaultRoutine,
} from './defaultRoutines'
import { routineCueIds, routineCues } from './defaultRoutines/cues'
import { exerciseName } from '@/lib/exerciseRef'
import { equipmentIds, exerciseCatalogById, sportIds, type EquipmentId } from './exercises'

const languages = ['en', 'es', 'eu'] as const

function blockCatalogIds(block: DefaultBlock): string[] {
  switch (block.kind) {
    case 'sets':
      return [block.exercise.catalogId]
    case 'interval':
      return []
    default:
      return block.exercises.map((exercise) => exercise.catalogId)
  }
}

function routineCatalogIds(routine: DefaultRoutine): string[] {
  return routine.blocks.flatMap(blockCatalogIds)
}

describe('default routines library', () => {
  it('has fifty routines with unique ids', () => {
    const ids = defaultRoutines.map((routine) => routine.id)

    expect(ids).toHaveLength(50)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cover every block format', () => {
    const kinds = new Set(
      defaultRoutines.flatMap((routine) => routine.blocks.map((block) => block.kind)),
    )

    expect(kinds).toEqual(
      new Set(['sets', 'circuit', 'interval', 'amrap', 'emom', 'ladder', 'forTime']),
    )
  })

  it('uses known categories', () => {
    for (const routine of defaultRoutines) {
      expect(defaultRoutineCategoryIds).toContain(routine.category)
    }
  })

  it('offers every level and every duration band in each category', () => {
    for (const category of defaultRoutineCategoryIds) {
      const routines = defaultRoutines.filter((routine) => routine.category === category)
      const levels = new Set(routines.flatMap((routine) => routine.levels))
      const durations = new Set(
        routines.map((routine) => routineDurationId(defaultRoutineEstimatedMinutes(routine))),
      )

      expect([...levels].sort(), category).toEqual([...routineLevelIds].sort())
      expect([...durations].sort(), category).toEqual([...routineDurationIds].sort())
    }
  })

  it('estimates every routine between 10 and 75 minutes', () => {
    for (const routine of defaultRoutines) {
      const minutes = defaultRoutineEstimatedMinutes(routine)

      expect(minutes, routine.id).toBeGreaterThanOrEqual(10)
      expect(minutes, routine.id).toBeLessThanOrEqual(75)
    }
  })

  it('tags every routine with known levels, sports and equipment', () => {
    for (const routine of defaultRoutines) {
      expect(routine.levels.length, routine.id).toBeGreaterThan(0)
      expect(routine.equipment.length, routine.id).toBeGreaterThan(0)
      expect(new Set(routine.levels).size, routine.id).toBe(routine.levels.length)
      expect(new Set(routine.sports).size, routine.id).toBe(routine.sports.length)
      expect(new Set(routine.equipment).size, routine.id).toBe(routine.equipment.length)

      for (const level of routine.levels) {
        expect(routineLevelIds).toContain(level)
      }
      for (const sport of routine.sports) {
        expect(sportIds).toContain(sport)
      }
      for (const equipment of routine.equipment) {
        expect(equipmentIds).toContain(equipment)
      }
    }
  })

  it('lists the equipment every exercise needs', () => {
    for (const routine of defaultRoutines) {
      const needed = new Set<EquipmentId>()

      for (const catalogId of routineCatalogIds(routine)) {
        const exercise = exerciseCatalogById.get(catalogId)
        expect(exercise, `${routine.id}: ${catalogId}`).toBeDefined()
        for (const equipment of exercise?.equipment ?? []) {
          needed.add(equipment)
        }
      }

      for (const equipment of needed) {
        expect(routine.equipment, `${routine.id} needs ${equipment}`).toContain(equipment)
      }
    }
  })

  it('names and describes every routine and interval in every language', () => {
    for (const routine of defaultRoutines) {
      for (const language of languages) {
        expect(routine.name[language].trim(), routine.id).not.toBe('')
        expect(routine.description[language].trim(), routine.id).not.toBe('')

        for (const block of routine.blocks) {
          if (block.kind === 'interval') {
            expect(block.name[language].trim(), routine.id).not.toBe('')
          }
        }
      }
    }
  })

  it('adds effort and progression advice to every routine in every language', () => {
    expect(new Set(defaultRoutines.map((routine) => routine.cue))).toEqual(new Set(routineCueIds))

    for (const routine of defaultRoutines) {
      for (const language of languages) {
        expect(createRoutineFromDefault(routine, language).description, routine.id).toBe(
          `${routine.description[language]} ${routineCues[routine.cue][language]}`,
        )
      }
    }
  })

  it('materialize into routines with unique block ids', () => {
    for (const routine of defaultRoutines) {
      const materialized = createRoutineFromDefault(routine, 'en')
      const ids = materialized.blocks.map((block) => block.id)

      expect(materialized.name.trim()).not.toBe('')
      expect(materialized.blocks).toHaveLength(routine.blocks.length)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('keeps warm-up sets on the main lifts', () => {
    const pushDay = defaultRoutines.find((routine) => routine.id === 'push-day')
    expect(pushDay).toBeDefined()
    if (!pushDay) {
      return
    }

    const block = createRoutineFromDefault(pushDay, 'en').blocks[0]
    expect(block?.kind === 'sets' ? block.warmup.length : 0).toBeGreaterThan(0)
  })

  it('prescribes every target outside ladders instead of using catalog defaults', () => {
    for (const routine of defaultRoutines) {
      for (const block of routine.blocks) {
        if (block.kind === 'interval' || block.kind === 'ladder') {
          continue
        }

        for (const exercise of block.kind === 'sets' ? [block.exercise] : block.exercises) {
          expect(exercise.target?.value, `${routine.id}: ${exercise.catalogId}`).toBeGreaterThan(0)
        }
      }
    }
  })

  it('localizes routine and exercise names', () => {
    const pushDay = defaultRoutines.find((routine) => routine.id === 'push-day')
    expect(pushDay).toBeDefined()
    if (!pushDay) {
      return
    }

    const materialized = createRoutineFromDefault(pushDay, 'es')
    const firstBlock = materialized.blocks[0]
    expect(firstBlock).toBeDefined()
    if (!firstBlock) {
      return
    }

    expect(materialized.name).toBe('Día de empuje')
    expect(firstBlock.kind === 'sets' ? exerciseName(firstBlock.exercise.ref, 'es') : null).toBe(
      'Press de banca',
    )
  })
})

describe('materializeLibraryRoutine', () => {
  const copy = { id: 'mine', name: 'Mi cuerpo completo', libraryId: 'full-body-a' }

  it('builds a new routine with its library id when the user has no copy', () => {
    const result = materializeLibraryRoutine('full-body-a', [], 'es')

    expect(result?.kind).toBe('new')
    if (result?.kind === 'new') {
      expect(result.routine.libraryId).toBe('full-body-a')
      expect(result.routine.name).toBe('Cuerpo completo A')
    }
  })

  it('reuses the copy with the same library id, also after a rename', () => {
    expect(materializeLibraryRoutine('full-body-a', [copy], 'es')).toEqual({
      kind: 'existing',
      routine: copy,
    })
    expect(
      materializeLibraryRoutine('full-body-a', [{ ...copy, name: 'Renamed' }], 'eu'),
    ).toMatchObject({ kind: 'existing', routine: { id: 'mine', name: 'Renamed' } })
  })

  it('ignores copies of other library routines and unknown ids', () => {
    expect(
      materializeLibraryRoutine('full-body-b', [{ ...copy, libraryId: 'full-body-a' }], 'en'),
    ).toMatchObject({ kind: 'new' })
    expect(materializeLibraryRoutine('nope', [copy], 'en')).toBeNull()
  })

  it('sets the library id when creating a routine from the library', () => {
    const routine = defaultRoutines[0]
    expect(routine).toBeDefined()
    if (routine) {
      expect(createRoutineFromDefault(routine, 'en').libraryId).toBe(routine.id)
    }
  })
})

describe('duration bands', () => {
  it('splits estimates into quick, medium and long', () => {
    expect(routineDurationId(10)).toBe('quick')
    expect(routineDurationId(20)).toBe('quick')
    expect(routineDurationId(25)).toBe('medium')
    expect(routineDurationId(40)).toBe('medium')
    expect(routineDurationId(45)).toBe('long')
  })
})
