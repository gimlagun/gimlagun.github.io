// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createRoutineFromDefault,
  defaultRoutineCategoryIds,
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  libraryRoutine,
  materializeLibraryRoutine,
  routineDurationId,
  routineDurationIds,
  routineLevelIds,
  type DefaultBlock,
  type DefaultRoutine,
} from './defaultRoutines'
import { parseFormattedText } from '@/lib/formattedText'
import { routineCueIds, routineCues } from './defaultRoutines/cues'
import { BLOCK_CHANGEOVER_SECONDS } from '@/lib/blockFlow'
import { SIDE_CHANGE_SECONDS } from '@/lib/blockHelpers'
import { exerciseName, exerciseTakesWarmup } from '@/lib/exerciseRef'
import type { Block } from '@/lib/blockModel'
import { catalogExerciseRef } from '@/lib/routines'
import { blockEstimate } from '@/lib/timeEstimate'
import { equipmentForPreset } from './planTemplates'
import { sportsWithRoutines } from './sportsWithRoutines'
import { libraryRoutineFitsOptions, type GeneratorOptions } from '@/lib/planGenerator'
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
  it('has a hundred and seventeen routines with unique ids', () => {
    const ids = defaultRoutines.map((routine) => routine.id)

    expect(ids).toHaveLength(117)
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

  it('covers what skiing asks for, with jumps only before the season', () => {
    const ski = defaultRoutines.filter(({ id }) => id.startsWith('ski-'))
    const wanted = {
      mobility: ['ankle-rock'],
      hips: ['hip-90-90-switch'],
      balance: ['single-leg-balance', 'single-leg-reach'],
      oneLeg: ['split-squat', 'bulgarian-split-squat', 'cossack-squat'],
      sideways: ['lateral-lunge', 'cossack-squat'],
      trunk: ['side-plank'],
    }
    const jumps = ['squat-jump', 'line-hop', 'skater-jump']

    expect(ski).toHaveLength(7)
    for (const routine of ski) {
      const ids = routineCatalogIds(routine)
      for (const [quality, options] of Object.entries(wanted)) {
        expect(
          options.some((id) => ids.includes(id)),
          `${routine.id}: ${quality}`,
        ).toBe(true)
      }
      expect(
        jumps.some((id) => ids.includes(id)),
        routine.id,
      ).toBe(['ski-strength', 'ski-strength-gym', 'ski-leg-endurance'].includes(routine.id))
      if (routine.id.startsWith('ski-season')) {
        expect(defaultRoutineEstimatedMinutes(routine), routine.id).toBeLessThanOrEqual(25)
      }
    }
  })

  it('covers what padel and tennis ask for, without jumps', () => {
    const racket = defaultRoutines.filter(({ id }) => id.startsWith('racket-'))
    const wanted = {
      sideways: ['lateral-lunge'],
      hinge: ['dumbbell-romanian-deadlift', 'single-leg-glute-bridge'],
      shoulder: ['side-lying-external-rotation', 'y-t-w-raise'],
      calves: ['single-leg-calf-raise'],
      trunk: ['wood-chop', 'side-plank'],
    }

    expect(racket.map(({ id }) => id).sort()).toEqual(['racket-strength', 'racket-strength-home'])
    for (const routine of racket) {
      expect(routine.sports).toContain('tennis')
      const ids = routineCatalogIds(routine)
      for (const [quality, options] of Object.entries(wanted)) {
        expect(
          options.some((id) => ids.includes(id)),
          `${routine.id}: ${quality}`,
        ).toBe(true)
      }
      for (const language of languages) {
        expect(routine.description[language]).not.toMatch(/injur|lesion|lesión/i)
      }
    }
  })

  it('has a gym and a home strength routine for each sport with a plan of two days', () => {
    const wanted = {
      'swim-strength': {
        pull: ['lat-pulldown', 'towel-floor-pulldown'],
        shoulder: ['side-lying-external-rotation', 'y-t-w-raise'],
        legs: ['goblet-squat', 'air-squat'],
        trunk: ['side-plank'],
      },
      'cycling-strength': {
        squat: ['back-squat', 'air-squat'],
        oneLeg: ['bulgarian-split-squat', 'split-squat'],
        hinge: ['romanian-deadlift', 'hamstring-walkout'],
        trunk: ['side-plank'],
      },
      'hiking-strength': {
        lowering: ['step-down', 'reverse-lunge'],
        hinge: ['dumbbell-romanian-deadlift', 'single-leg-glute-bridge'],
        calves: ['single-leg-calf-raise'],
        balance: ['single-leg-balance', 'single-leg-reach'],
        trunk: ['suitcase-carry', 'side-plank'],
      },
      'football-strength': {
        landing: ['hop-and-hold', 'snap-down'],
        balance: ['single-leg-reach'],
        hamstrings: ['sliding-leg-curl', 'hamstring-walkout'],
        adductors: ['copenhagen-plank', 'lateral-lunge'],
        oneLeg: ['reverse-lunge', 'split-squat'],
        calves: ['single-leg-calf-raise'],
      },
      'basketball-strength': {
        landing: ['squat-jump', 'snap-down'],
        balance: ['single-leg-balance'],
        ankles: ['ankle-rock'],
        oneLeg: ['bulgarian-split-squat', 'split-squat'],
        calves: ['single-leg-calf-raise'],
        trunk: ['side-plank'],
      },
      'climbing-strength': {
        pull: ['pull-up', 'towel-floor-pulldown'],
        push: ['dumbbell-bench-press', 'push-up'],
        shoulder: ['side-lying-external-rotation', 'y-t-w-raise'],
        legs: ['goblet-squat', 'split-squat'],
        trunk: ['side-plank'],
      },
    }

    for (const [gym, qualities] of Object.entries(wanted)) {
      for (const id of [gym, `${gym}-home`]) {
        const routine = libraryRoutine(id)
        expect(routine, id).toBeDefined()
        const ids = routine ? routineCatalogIds(routine) : []
        for (const [quality, options] of Object.entries(qualities)) {
          expect(
            options.some((option) => ids.includes(option)),
            `${id}: ${quality}`,
          ).toBe(true)
        }
        for (const language of languages) {
          expect(routine?.description[language]).not.toMatch(/injur|lesion|lesión/i)
        }
      }
      const home = libraryRoutine(`${gym}-home`)
      expect(
        home?.equipment.every((item) => ['bodyweight', 'wall'].includes(item)),
        gym,
      ).toBe(true)
    }
  })

  it('says what every routine is for, briefly and in its own words', () => {
    for (const language of languages) {
      const purposes = defaultRoutines.map(({ purpose }) => purpose[language])
      expect(new Set(purposes).size, language).toBe(purposes.length)
      for (const { id, purpose, name } of defaultRoutines) {
        expect(purpose[language].trim(), id).not.toBe('')
        expect(purpose[language], id).not.toBe(name[language])
        // A card on a phone shows it whole.
        expect(purpose[language].length, `${id} ${language}`).toBeLessThanOrEqual(100)
        // It helps to train; it promises nothing about injuries.
        expect(purpose[language], id).not.toMatch(/injur|lesion|lesión/i)
      }
    }
  })

  it('has a routine written for every sport of the first-run question', () => {
    for (const sport of sportsWithRoutines) {
      expect(
        defaultRoutines.some(({ sports }) => sports.length <= 2 && sports.includes(sport)),
        sport,
      ).toBe(true)
    }
  })

  it('has something to pick for the people it is made for', () => {
    const fits = (id: string, options: Partial<GeneratorOptions>) => {
      const routine = libraryRoutine(id)
      return (
        routine !== undefined &&
        libraryRoutineFitsOptions(routine, {
          goal: 'fitness',
          sport: null,
          experience: 'beginner',
          timesPerWeek: 2,
          sessionMinutes: 30,
          equipment: equipmentForPreset('none'),
          easeOn: [],
          ...options,
        })
      )
    }
    const minutes = (id: string) => {
      const routine = libraryRoutine(id)
      return routine ? defaultRoutineEstimatedMinutes(routine) : Infinity
    }

    // Older and new to it, at home with a chair.
    expect(fits('daily-life-strength', { easeOn: ['knees', 'jumping'] })).toBe(true)
    // Back after a knee problem.
    expect(fits('knee-friendly-strength', { easeOn: ['knees', 'jumping'] })).toBe(true)
    // Parents with dumbbells, a sleeping house and 25 minutes.
    for (const id of ['quiet-dumbbells-a', 'quiet-dumbbells-b']) {
      expect(fits(id, { equipment: equipmentForPreset('home'), easeOn: ['jumping'] }), id).toBe(
        true,
      )
      expect(minutes(id), id).toBeLessThanOrEqual(25)
    }
    // Runners between shifts.
    expect(minutes('runner-strength-express')).toBeLessThanOrEqual(20)
    // Teachers: every station lasts the same, with nothing to bring.
    const circuit = libraryRoutine('group-circuit')
    expect(circuit?.equipment).toEqual(['bodyweight'])
    // Several sports at once.
    expect(libraryRoutine('all-sports-strength')?.sports).toEqual(
      expect.arrayContaining(['running', 'skiing', 'padel']),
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
        // Tagged with a bench so that the generators keep it for a gym, but any chair does.
        if (catalogId === 'sit-to-stand') {
          continue
        }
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

  it('keeps every description to a line or two', () => {
    for (const routine of defaultRoutines) {
      for (const language of languages) {
        expect(routine.description[language].length, routine.id).toBeLessThanOrEqual(160)
      }
    }
  })

  it('gives the advice that the criteria ask for', () => {
    const missing = defaultRoutines.flatMap(({ id, levels, points = {}, ...routine }) => {
      const ids = routineCatalogIds({ id, levels, points, ...routine })
      const has = (...wanted: string[]) => wanted.some((each) => ids.includes(each))
      const beginner = levels.includes('beginner')
      const needs = {
        // A rack or somebody watching, where the bar can pin you down.
        check: has('back-squat', 'bench-press', 'incline-bench-press', 'close-grip-bench-press'),
        easier:
          (beginner && has('push-up')) ||
          (!beginner && levels.includes('intermediate') && has('pull-up', 'chin-up')),
        // Strength and jumps for a sport say how they fit around it.
        when: /^(?!power).*(-strength|-endurance)(-|$)/.test(id) && routine.sports.length > 0,
      }
      return Object.entries(needs)
        .filter(([point, needed]) => needed && !(point in points))
        .map(([point]) => `${id}: ${point}`)
    })
    expect(missing).toEqual([
      // Its check asks for five clean pull-ups before starting.
      'first-muscle-up: easier',
    ])
  })

  it('puts the points of a routine in one order, under their labels', () => {
    const labels = (id: string, language: string) => {
      const routine = defaultRoutines.find((each) => each.id === id)!
      const [, list] = parseFormattedText(createRoutineFromDefault(routine, language).description)
      return list?.kind === 'list' ? list.items.map(([label]) => label?.bold && label.text) : []
    }
    expect(labels('daily-life-strength', 'en')).toEqual([
      'Check first:',
      'Set up:',
      'Make it easier:',
      'How hard:',
      'Progress:',
      'When:',
    ])
    expect(labels('football-strength-home', 'eu')).toEqual([
      'Errazago:',
      'Ahalegina:',
      'Nola aurreratu:',
      'Noiz:',
    ])
  })

  it('adds effort and progression advice to every routine in every language', () => {
    expect(new Set(defaultRoutines.map((routine) => routine.cue))).toEqual(new Set(routineCueIds))

    for (const routine of defaultRoutines) {
      for (const language of languages) {
        const text = createRoutineFromDefault(routine, language).description
        const { hard, progress } = { ...routineCues[routine.cue], ...routine.points }
        expect(text.startsWith(`${routine.description[language]}\n\n- **`), routine.id).toBe(true)
        expect(text, routine.id).toContain(`:** ${hard[language]}`)
        if (progress) expect(text, routine.id).toContain(`:** ${progress[language]}`)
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

  it('runs every repeated set and round on the clock, with the rest inside', () => {
    for (const routine of defaultRoutines) {
      const built = createRoutineFromDefault(routine, 'en').blocks
      routine.blocks.forEach((spec, index) => {
        const { format } = built[index] ?? {}
        const where = `${routine.id} ${index}`
        if (spec.kind === 'circuit') {
          // A window for each round, or the countdowns of its stations.
          expect(['every', 'timed'], where).toContain(format?.kind)
          if (format?.kind === 'every') {
            expect(format.restBetweenRounds, where).toBe(0)
          }
        } else if (
          spec.kind === 'sets' &&
          (spec.sets > 1 || spec.exercise.target?.metric === 'time')
        ) {
          const hold = exerciseCatalogById.get(spec.exercise.catalogId)?.metric === 'time'
          const isTime = (spec.exercise.target?.metric ?? (hold ? 'time' : 'reps')) === 'time'
          expect(format?.kind, where).toBe(isTime ? 'timed' : 'every')
          if (format?.kind === 'every') {
            expect(format.restBetweenRounds, where).toBe(0)
          }
        } else if (spec.kind === 'sets') {
          expect(format?.kind, where).toBe('untilDone')
        }
      })
    }
  })

  it('never needs a tap in the middle of a series', () => {
    for (const routine of defaultRoutines) {
      const built = createRoutineFromDefault(routine, 'en').blocks
      routine.blocks.forEach((spec, index) => {
        // A distance interval waits for Done after every repeat; an EMOM starts them by the clock.
        if (spec.kind === 'interval') {
          expect(spec.work.metric, routine.id).toBe('time')
          expect(built[index]?.format.kind, routine.id).toBe('timed')
        }
      })
    }
  })

  it('counts every hold that shares a round with other exercises', () => {
    for (const routine of defaultRoutines) {
      const built = createRoutineFromDefault(routine, 'en').blocks
      routine.blocks.forEach((spec, index) => {
        const block = built[index]
        if (
          spec.kind === 'circuit' &&
          (spec.restBetweenExercisesSeconds > 0 ||
            block?.exercises.some((exercise) => exercise.targets[0]?.metric === 'time'))
        ) {
          expect(block?.format.kind, routine.id).toBe('timed')
        }
      })
    }
  })

  it('gives every exercise with a load a starting weight', () => {
    const loaded = new Set<EquipmentId>([
      'barbell',
      'dumbbell',
      'kettlebell',
      'machine',
      'cable',
      'medicine-ball',
    ])
    const missing = defaultRoutines.flatMap((routine) =>
      routine.blocks
        .flatMap((block) =>
          block.kind === 'interval' ? [] : 'exercise' in block ? [block.exercise] : block.exercises,
        )
        .filter(
          ({ catalogId, target }) =>
            exerciseCatalogById.get(catalogId)?.equipment.some((id) => loaded.has(id)) &&
            !target?.weightKg,
        )
        .map(({ catalogId }) => `${routine.id}: ${catalogId}`),
    )

    expect(missing).toEqual([])
  })

  it('never changes the plates of a barbell inside a round', () => {
    for (const routine of defaultRoutines) {
      for (const block of routine.blocks) {
        if (block.kind === 'sets' || block.kind === 'interval') {
          continue
        }

        const loads = block.exercises
          .filter(({ catalogId }) =>
            exerciseCatalogById.get(catalogId)?.equipment.includes('barbell'),
          )
          .map((exercise) => exercise.target?.weightKg)
        expect(new Set(loads).size, routine.id).toBeLessThanOrEqual(1)
      }
    }
  })

  it('sizes the windows from the work and the rest', () => {
    const blocksOf = (id: string) => {
      const routine = libraryRoutine(id)
      return routine ? createRoutineFromDefault(routine, 'en').blocks : []
    }

    // 10 reps × 4 s + 90 s of rest, rounded up to 15 s.
    expect(blocksOf('full-body-a')[0]?.format).toMatchObject({
      kind: 'every',
      seconds: 135,
      restBetweenRounds: 0,
    })
    // Both sides of 8 reps + 60 s of rest.
    expect(blocksOf('bodyweight-basics')[4]?.format).toMatchObject({ kind: 'every', seconds: 135 })
    // A hold keeps its own countdown and its rest.
    expect(blocksOf('bodyweight-basics')[5]?.format).toMatchObject({
      kind: 'timed',
      workSeconds: 30,
      restSeconds: 45,
    })
    // 6 × 4 × 3 exercises + both sides of the lunge + 3 × 10 s to change + 90 s of rest.
    expect(blocksOf('dumbbell-complex')[0]?.format).toMatchObject({ seconds: 240 })
  })

  it.each(['functional-upper', 'functional-lower'])('keeps %s to its time format', (id) => {
    const routine = libraryRoutine(id)
    const blocks = routine ? createRoutineFromDefault(routine, 'en').blocks : []
    const main = blocks.slice(1, -1)

    expect(routine?.blocks.map((block) => block.kind)).toEqual([
      'circuit',
      ...Array<string>(6).fill('sets'),
      'amrap',
    ])
    // Ten minutes of warm-up. The time to change sides, now on the clock, moves it by seconds.
    expect(Math.abs(blockEstimate(blocks[0] as Block) - 600)).toBeLessThanOrEqual(20)
    for (const block of main) {
      // A hold ends with its work, so the minute to change exercises belongs to its six minutes.
      const isHold = block.exercises[0]?.targets[0]?.metric === 'time'
      // Six minutes; a hold in turn gains the 5 s to change sides after its last round.
      const minutes = blockEstimate(block) + (isHold ? BLOCK_CHANGEOVER_SECONDS : 0)
      expect(Math.abs(minutes - 360)).toBeLessThanOrEqual(SIDE_CHANGE_SECONDS)
    }
    expect(blocks.slice(-1).map(blockEstimate)).toEqual([120])
  })

  it('keeps warm-up sets on the main lifts', () => {
    const pushDay = defaultRoutines.find((routine) => routine.id === 'push-day')
    expect(pushDay).toBeDefined()
    if (!pushDay) {
      return
    }

    const block = createRoutineFromDefault(pushDay, 'en').blocks[0]
    expect(block?.exercises[0]?.warmup.length ?? 0).toBeGreaterThan(0)
  })

  it('gives warm-up sets only to exercises that take them', () => {
    for (const routine of defaultRoutines) {
      for (const block of routine.blocks) {
        if (block.kind === 'sets' && block.warmup?.length) {
          const { catalogId } = block.exercise
          expect(exerciseTakesWarmup(catalogExerciseRef(catalogId)), catalogId).toBe(true)
        }
      }
    }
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
    expect(firstBlock.exercises[0] ? exerciseName(firstBlock.exercises[0].ref, 'es') : null).toBe(
      'Press de banca',
    )
  })
})

describe('materializeLibraryRoutine', () => {
  const copy = { id: 'mine', name: 'Mi cuerpo completo', libraryRoutineId: 'full-body-a' }

  it('builds a new routine with its library id when the user has no copy', () => {
    const result = materializeLibraryRoutine('full-body-a', [], 'es')

    expect(result?.kind).toBe('new')
    if (result?.kind === 'new') {
      expect(result.routine.libraryRoutineId).toBe('full-body-a')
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
      materializeLibraryRoutine(
        'full-body-b',
        [{ ...copy, libraryRoutineId: 'full-body-a' }],
        'en',
      ),
    ).toMatchObject({ kind: 'new' })
    expect(materializeLibraryRoutine('nope', [copy], 'en')).toBeNull()
  })

  it('sets the library id when creating a routine from the library', () => {
    const routine = defaultRoutines[0]
    expect(routine).toBeDefined()
    if (routine) {
      expect(createRoutineFromDefault(routine, 'en').libraryRoutineId).toBe(routine.id)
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
