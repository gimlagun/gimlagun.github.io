// @vitest-environment node
import { afterEach, describe, expect, it, onTestFinished } from 'vitest'
import en from '@/i18n/locales/en.json'
import es from '@/i18n/locales/es.json'
import eu from '@/i18n/locales/eu.json'
import { defaultRoutineEstimatedMinutes } from '@/data/defaultRoutines'
import { exerciseCatalogById, sportIds, type SportId } from '@/data/exercises'
import {
  agilityDoses,
  equipmentPresetIds,
  balanceIds,
  equipmentPresets,
  groundedPowerIds,
  jumpLadder,
  powerExcept,
  powerIds,
  heavyLiftIds,
  limitationRules,
  steadyCardioIds,
} from '@/data/planTemplates'
import { isBlock } from '@/lib/blockValidation'
import type { Block } from '@/lib/blockModel'
import { routineEstimate } from '@/lib/timeEstimate'
import {
  isCircuit,
  isInterval,
  isSets,
  kindOf,
  roundsOf,
  workSeconds,
} from '@/test/generatedBlocks'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { estimatedMinutes } from '@/lib/format'
import {
  easeOnAreaIds,
  experienceLevelIds,
  generatePlan,
  libraryRoutineFitsOptions,
  sessionBudgetSeconds,
  type GeneratorNote,
} from '@/lib/planGenerator'
import { weeklyMuscleVolume } from '@/lib/planVolume'
import {
  canPair,
  lastResortIds,
  FILL_TARGET,
  MAX_SETS_PER_MUSCLE,
  maxExercises,
  regionOf,
} from '@/lib/sessionFit'
import {
  anotherSeed,
  generateRoutine,
  matchingLibraryRoutines,
  routineFocusIds,
  routineGoalIds,
  routineMinutes,
  surpriseAdds,
  surpriseCovers,
  surpriseReason,
  type RoutineContext,
  type RoutineRequest,
} from './routineGenerator'

// These tests never wait for anything. Without a pause between them, the worker cannot answer the
// runner for the length of the file, and the run fails with a timeout.
afterEach(() => new Promise<void>((resolve) => setTimeout(resolve)))

const missing = new Set<string>()

/** Resolves a key in one catalog, remembering the ones it lacks. */
function translator(catalog: unknown, language: string): RoutineContext['t'] {
  return (key, params = {}) => {
    const value = key
      .split('.')
      .reduce<unknown>(
        (current, part) => (current as Record<string, unknown> | undefined)?.[part],
        catalog,
      )
    if (typeof value !== 'string') {
      missing.add(`${language}:${key}`)
      return key
    }
    return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(params[name]))
  }
}

const context: RoutineContext = {
  seed: 1,
  t: translator(en, 'en'),
  language: 'en',
  favoriteKeys: [],
  performedCatalogIds: [],
}

function request(overrides: Partial<RoutineRequest> = {}): RoutineRequest {
  return {
    focus: 'full-body',
    goal: 'fitness',
    minutes: 45,
    experience: 'intermediate',
    equipment: equipmentPresets['full-gym'],
    easeOn: [],
    ...overrides,
  }
}

function catalogIds(block: Block): string[] {
  if (isInterval(block)) {
    return []
  }
  return block.exercises.flatMap((exercise) => exerciseCatalogId(exercise.ref) ?? [])
}

/** Blocks without their random ids. */
function withoutIds(blocks: Block[]): string {
  return JSON.stringify(blocks, (key, value: unknown) => (key === 'id' ? undefined : value))
}

/** The warm-up is the opening circuit, which a mobility flow does without. */
function mainIds(focus: string, blocks: Block[]): string[] {
  return blocks.slice(focus === 'mobility' ? 0 : 1).flatMap(catalogIds)
}

/** The limits and pair rules of a fitted session. */
function fitProblems(
  asked: RoutineRequest,
  focus: string,
  blocks: Block[],
  notes: GeneratorNote[],
): string[] {
  const found: string[] = []
  const beginner = asked.experience === 'beginner'

  if (weeklyMuscleVolume([{ blocks }]).some(({ sets }) => sets > MAX_SETS_PER_MUSCLE)) {
    found.push('muscle limit')
  }
  if (focus !== 'mobility') {
    // Balance work and easy cardio, a single timed set of a cardio exercise, are not counted.
    const working = blocks.slice(1).filter((block) => {
      const [id] = catalogIds(block)
      return !(
        isSets(block) &&
        (balanceIds.includes(id ?? '') ||
          (exerciseCatalogById.get(id ?? '')?.pattern === 'cardio' &&
            !((id ?? '') in { ...jumpLadder, ...agilityDoses })))
      )
    })
    if (working.flatMap(catalogIds).length > maxExercises(asked.experience)) {
      found.push('exercise limit')
    }
  }
  for (const block of blocks) {
    const count = isSets(block) || isCircuit(block) ? roundsOf(block) : 0
    // Only an advanced main lift starts past what growing allows.
    const most = beginner ? 3 : asked.experience === 'advanced' ? 5 : 4
    if (count > most) {
      found.push('set limit')
    }
  }
  if (focus !== 'mobility' && focus !== 'conditioning') {
    for (const block of blocks.slice(1)) {
      if (!isCircuit(block)) {
        continue
      }
      // The circuit of a short full-body routine follows rules of its own, tested below.
      if (
        focus === 'full-body' &&
        asked.goal === 'fitness' &&
        asked.minutes === 20 &&
        asked.otherCardio !== 'plenty'
      ) {
        continue
      }
      // As accessories, so that only the rules about the two exercises apply.
      const [a, b] = catalogIds(block).map((id) => ({ id, role: 'accessory' as const }))
      if (!a || !b || !canPair(a, b, 'fitness', asked.experience)) {
        found.push(`pair ${catalogIds(block).join(' ')}`)
      }
    }
  }
  if (focus === 'full-body') {
    const regions = new Set(
      blocks
        .slice(1)
        .flatMap(catalogIds)
        .flatMap((id) => {
          const entry = exerciseCatalogById.get(id)
          return entry ? (regionOf(entry) ?? []) : []
        }),
    )
    // The only push for sore wrists without equipment is above a beginner's level: it fills a slot
    // that asks for it, and otherwise the note says what is missing.
    const noPush =
      asked.equipment === equipmentPresets.none &&
      asked.easeOn.join() === 'wrists' &&
      beginner &&
      notes.some((note) => note.code === 'slot-dropped')
    const wanted = noPush ? ['lower', 'pull'] : ['lower', 'push', 'pull']
    if (!wanted.every((region) => regions.has(region as 'lower'))) {
      found.push(`regions ${[...regions].join(' ')}`)
    }
  }

  return found
}

function problems(asked: RoutineRequest, seed: number): string[] {
  const found: string[] = []
  const { routine, focus, notes } = generateRoutine(asked, { ...context, seed })
  const available = new Set(['bodyweight', ...asked.equipment])

  if (routine.blocks.length === 0 || !routine.blocks.every(isBlock)) {
    found.push('invalid blocks')
  }
  for (const id of routine.blocks.flatMap(catalogIds)) {
    const entry = exerciseCatalogById.get(id)
    if (!entry || !entry.equipment.every((item) => available.has(item))) {
      found.push(`equipment ${id}`)
      continue
    }
    for (const area of asked.easeOn) {
      const rule = limitationRules[area]
      const allowed = rule.patternAllowIds?.[entry.pattern]
      if (
        rule.excludeIds.includes(id) ||
        entry.level > (rule.patternCaps?.[entry.pattern] ?? 3) ||
        (allowed && !allowed.includes(id))
      ) {
        found.push(`${area} ${id}`)
      }
    }
  }
  const main = mainIds(focus, routine.blocks)
  if (new Set(main).size !== main.length) {
    found.push(`repeated ${main.join(' ')}`)
  }
  const budget = sessionBudgetSeconds(asked.minutes)
  const seconds = routineEstimate(routine.blocks)
  // Easy cardio has no changes of exercise to leave time for: it goes by the time the app shows.
  const over = focus === 'cardio' ? estimatedMinutes(seconds) > asked.minutes : seconds > budget
  if (over && !notes.some((note) => note.code === 'over-budget')) {
    found.push('over budget')
  }
  if (seconds < budget * FILL_TARGET && !notes.some((note) => note.code === 'short-on-purpose')) {
    found.push('short without a note')
  }
  found.push(...fitProblems(asked, focus, routine.blocks, notes))
  // A sample is enough to catch a draw that escapes the seed, and the matrix is large.
  if (seed === 1 && asked.easeOn.length === 0) {
    const again = generateRoutine(asked, { ...context, seed }).routine
    if (withoutIds(again.blocks) !== withoutIds(routine.blocks) || again.name !== routine.name) {
      found.push('not deterministic')
    }
  }

  return found
}

describe('generateRoutine', () => {
  // One test per focus, so a failure says where and no test nears the timeout.
  it.each(routineFocusIds)(
    'keeps every answer for %s',
    (focus) => {
      const failures: string[] = []
      for (const goal of routineGoalIds) {
        for (const experience of experienceLevelIds) {
          for (const minutes of routineMinutes) {
            for (const preset of equipmentPresetIds) {
              for (const area of [null, ...easeOnAreaIds]) {
                for (const seed of [1, 2]) {
                  const asked = request({
                    focus,
                    goal,
                    experience,
                    minutes,
                    equipment: equipmentPresets[preset],
                    easeOn: area ? [area] : [],
                  })
                  const found = problems(asked, seed)
                  if (found.length > 0) {
                    failures.push(
                      `${goal} ${experience} ${minutes} ${preset} ${area} ${seed}: ${found}`,
                    )
                  }
                }
              }
            }
          }
        }
      }
      expect(failures.slice(0, 10)).toEqual([])
      // The largest matrix here: a busy machine needs longer than the default.
    },
    20_000,
  )

  describe('skill block', () => {
    const idsAfterWarmup = (blocks: Block[]) => blocks.slice(1).map((block) => catalogIds(block))
    const isPower = (block: Block | undefined) =>
      isSets(block) &&
      [...groundedPowerIds, ...Object.keys(jumpLadder)].includes(catalogIds(block)[0] ?? '')
    const isAgility = (block: Block | undefined) =>
      isSets(block) && (catalogIds(block)[0] ?? '') in agilityDoses
    const isBalance = (block: Block | undefined) =>
      isSets(block) && balanceIds.includes(catalogIds(block)[0] ?? '')

    /** Every level, equipment preset and sore area, over a few seeds. */
    function each(
      overrides: Partial<RoutineRequest>,
      check: (blocks: Block[], asked: RoutineRequest, label: string) => void,
    ) {
      for (const experience of experienceLevelIds) {
        for (const preset of equipmentPresetIds) {
          for (const area of [null, ...easeOnAreaIds]) {
            for (let seed = 1; seed <= 6; seed += 1) {
              const asked = request({
                experience,
                equipment: equipmentPresets[preset],
                easeOn: area ? [area] : [],
                ...overrides,
              })
              const label = `${asked.minutes} ${experience} ${preset} ${area} ${seed}`
              check(generateRoutine(asked, { ...context, seed }).routine.blocks, asked, label)
            }
          }
        }
      }
    }

    it.each([30, 45, 60, 75])(
      'opens %i minutes with one skill block, right for the user',
      (all) => {
        const kinds = new Set<string>()
        each({ minutes: all }, (blocks, asked, label) => {
          const [, first, ...rest] = blocks
          expect(isPower(first) || isBalance(first) || isAgility(first), label).toBe(true)
          expect(
            rest.some((block) => isPower(block) || isBalance(block) || isAgility(block)),
            label,
          ).toBe(false)
          kinds.add(isPower(first) ? 'power' : isAgility(first) ? 'agility' : 'balance')
          expect(isAgility(first) && asked.easeOn.includes('knees'), label).toBe(false)
          const [id = ''] = first ? catalogIds(first) : []
          const sore = asked.easeOn.flatMap((area) => powerExcept[area] ?? [])
          expect(sore, label).not.toContain(id)
        })
        expect([...kinds].sort()).toEqual(['agility', 'balance', 'power'])
      },
    )

    it('puts balance in the warm-up when another block is due too and time is short', () => {
      for (const minutes of [30, 45, 60]) {
        let both = 0
        each({ minutes, balance: true }, (blocks, _, label) => {
          const power = blocks.some((block) => isPower(block) || isAgility(block))
          const inWarmup = blocks[0]
            ? balanceIds.includes(catalogIds(blocks[0]).at(-1) ?? '')
            : false
          expect(inWarmup || isBalance(blocks[1]), label).toBe(true)
          expect(inWarmup, label).toBe(power && minutes < 60)
          both += power ? 1 : 0
        })
        expect(both).toBeGreaterThan(0)
      }
    })

    it('only gains with age, for the same seed', () => {
      const has = (minutes: number, age: number, seed: number) => {
        const { routine } = generateRoutine(request({ minutes }), { ...context, seed, age })
        const ids = routine.blocks.flatMap(catalogIds)
        return [
          routine.blocks.some(isPower),
          ids.some((id) => balanceIds.includes(id)),
          routine.blocks.some(isAgility),
        ]
      }
      for (const minutes of [30, 60]) {
        for (let seed = 1; seed <= 25; seed += 1) {
          let [power, balance, agility] = has(minutes, 38, seed)
          for (let age = 40; age <= 72; age += 2) {
            const [powerNow, balanceNow, agilityNow] = has(minutes, age, seed)
            const label = `${minutes} ${seed} ${age}`
            expect(powerNow || balanceNow || agilityNow, label).toBe(true)
            expect(agilityNow && powerNow, label).toBe(false)
            expect(agilityNow, label).toBe(agility)
            expect(powerNow || !power, label).toBe(true)
            expect(balanceNow || !balance, label).toBe(true)
            power = powerNow
            balance = balanceNow
            agility = agilityNow
          }
          expect([power, balance], `${minutes} ${seed}`).toEqual([!agility, true])
        }
      }
    })

    it('stays out of short sessions, other goals and other focuses', () => {
      const others: Partial<RoutineRequest>[] = [
        { minutes: 20 },
        { goal: 'strength', minutes: 20 },
        { goal: 'muscle' },
        { focus: 'lower' },
        { focus: 'lower', goal: 'strength' },
      ]
      for (const overrides of others) {
        for (let seed = 1; seed <= 20; seed += 1) {
          const { routine } = generateRoutine(request(overrides), { ...context, seed })
          const ids = idsAfterWarmup(routine.blocks).flat()
          const label = `${JSON.stringify(overrides)} ${seed}`
          expect(
            ids.filter((id) => [...groundedPowerIds, ...balanceIds].includes(id)),
            label,
          ).toEqual([])
        }
      }
    })

    it('shares the turns, half for power and a quarter each for the others, and says which', () => {
      const turns = { power: 0, balance: 0, agility: 0 }
      for (let seed = 1; seed <= 400; seed += 1) {
        const { routine } = generateRoutine(request(), { ...context, seed })
        const first = routine.blocks[1]
        const opens = isPower(first) ? 'power' : isAgility(first) ? 'agility' : 'balance'
        turns[opens] += 1
        expect(routine.description).toMatch(
          { power: /fast reps|few jumps/, agility: /quick feet/, balance: /balance work/ }[opens],
        )
      }
      expect(turns.power).toBeGreaterThan(170)
      expect(turns.power).toBeLessThan(230)
      expect(turns.balance).toBeGreaterThan(75)
      expect(turns.agility).toBeGreaterThan(75)
    })

    it('keeps a quarter of the turns for agility at any age, next to balance work', () => {
      for (const age of [30, 50, 70]) {
        let agility = 0
        let withBalance = 0
        for (let seed = 1; seed <= 200; seed += 1) {
          const { routine } = generateRoutine(request(), { ...context, seed, age })
          if (routine.blocks.some(isAgility)) {
            agility += 1
            const ids = routine.blocks.flatMap(catalogIds)
            withBalance += ids.some((id) => balanceIds.includes(id)) ? 1 : 0
          }
        }
        expect(agility, `${age}`).toBeGreaterThan(30)
        expect(agility, `${age}`).toBeLessThan(70)
        expect(withBalance > 0, `${age}`).toBe(age > 40)
      }
    })

    it('has more agility and balance for the sports that need them', () => {
      const turns = (sports: SportId[], overrides: Partial<RoutineRequest> = {}) => {
        let agility = 0
        let balance = 0
        for (let seed = 1; seed <= 200; seed += 1) {
          const { routine } = generateRoutine(request(overrides), { ...context, seed, sports })
          const ids = routine.blocks.flatMap(catalogIds)
          const skills = [isPower, isAgility].map((is) => routine.blocks.some(is))
          const steady = ids.some((id) => balanceIds.includes(id))
          expect(skills.includes(true) || steady, `${sports.join()} ${seed}`).toBe(true)
          agility += skills[1] ? 1 : 0
          balance += steady ? 1 : 0
        }
        return { agility, balance }
      }
      const usual = turns([])

      expect(turns(['running', 'climbing'])).toEqual(usual)
      const tennis = turns(['tennis'])
      expect(tennis.agility).toBeGreaterThan(usual.agility + 10)
      expect(tennis.balance).toBe(usual.balance)
      const hiking = turns(['hiking'])
      expect(hiking.balance).toBeGreaterThan(usual.balance + 25)
      expect(hiking.agility).toBe(usual.agility)
      expect(turns(['skiing'])).toEqual({ agility: tennis.agility, balance: hiking.balance })

      expect(turns(['skiing'], { balance: false }).balance).toBe(0)
      expect(turns(['skiing'], { easeOn: ['knees'] }).agility).toBe(0)
      for (const goal of ['muscle', 'strength'] as const) {
        const made = (sports: SportId[]) =>
          generateRoutine(request({ goal }), { ...context, sports }).routine.blocks.map(catalogIds)
        expect(made(['skiing'])).toEqual(made([]))
      }
    })

    it('gives the turns of balance to power when the user never wants it', () => {
      let agility = 0
      for (let seed = 1; seed <= 200; seed += 1) {
        const { routine } = generateRoutine(request({ balance: false }), { ...context, seed })
        const first = routine.blocks[1]
        expect(isPower(first) || isAgility(first)).toBe(true)
        agility += isAgility(first) ? 1 : 0
      }
      expect(agility).toBeGreaterThan(30)
      expect(agility).toBeLessThan(70)
    })
  })

  describe('cardio in general fitness', () => {
    /** Every level, equipment preset, sore area and three seeds, for one length. */
    function routines(minutes: number, overrides: Partial<RoutineRequest> = {}) {
      return experienceLevelIds.flatMap((experience) =>
        equipmentPresetIds.flatMap((preset) =>
          [null, ...easeOnAreaIds].flatMap((area) =>
            [1, 2, 3].map((seed) => ({
              label: `${experience} ${preset} ${area} ${seed}`,
              ...generateRoutine(
                request({
                  minutes,
                  experience,
                  equipment: equipmentPresets[preset],
                  easeOn: area ? [area] : [],
                  ...overrides,
                }),
                { ...context, seed },
              ),
            })),
          ),
        ),
      )
    }
    const cardioSeconds = (block: Block | undefined) =>
      isSets(block) &&
      // Small bounces and quick feet are cardio in the catalog, but not here.
      !((catalogIds(block)[0] ?? '') in { ...jumpLadder, ...agilityDoses }) &&
      exerciseCatalogById.get(catalogIds(block)[0] ?? '')?.pattern === 'cardio'
        ? workSeconds(block)
        : 0

    it.each([
      [30, 5],
      [45, 10],
      [60, 15],
      [75, 20],
    ])(
      'closes a full-body routine of %i minutes with at least %i of easy cardio',
      (all, cardio) => {
        const wrong = routines(all).filter(
          ({ routine }) =>
            cardioSeconds(routine.blocks.at(-1)) < cardio * 60 ||
            routine.blocks.slice(0, -1).some((block) => cardioSeconds(block) > 0),
        )
        expect(wrong.map(({ label }) => label)).toEqual([])
      },
    )

    it('makes a circuit of 20 minutes, with gear that can wait between rounds', () => {
      const wrong = routines(20).filter(({ routine }) => {
        const circuit = routine.blocks.at(-1)
        const entries = circuit ? catalogIds(circuit).map((id) => exerciseCatalogById.get(id)) : []
        return (
          !isCircuit(circuit) ||
          roundsOf(circuit) < 2 ||
          entries.length < 3 ||
          entries.some(
            (entry) =>
              entry?.pattern === 'carry' ||
              entry?.equipment.some((item) => ['barbell', 'cable', 'machine'].includes(item)),
          )
        )
      })
      expect(wrong.map(({ label }) => label)).toEqual([])
    })

    it('says so in the description', () => {
      const text = (minutes: number, goal: RoutineRequest['goal'] = 'fitness') =>
        generateRoutine(request({ minutes, goal }), context).routine.description

      expect(text(20)).toContain('circuit')
      expect(text(45)).toContain('easy cardio')
      expect(text(45, 'muscle')).not.toContain('cardio')
    })

    it.each([
      [30, 5],
      [45, 5],
      [60, 10],
      [75, 10],
    ])('keeps less of it in %i minutes for who does some elsewhere', (all, cardio) => {
      const wrong = routines(all, { otherCardio: 'some' }).filter(
        ({ routine }) => cardioSeconds(routine.blocks.at(-1)) < cardio * 60,
      )
      expect(wrong.map(({ label }) => label)).toEqual([])
    })

    it('keeps no time for it for who does plenty elsewhere', () => {
      const plenty = { otherCardio: 'plenty' } as const
      const cardio = [...routines(30, plenty), ...routines(45, plenty)].filter(({ routine }) =>
        routine.blocks.some((block) => cardioSeconds(block) > 0),
      )
      const circuits = routines(20, plenty).filter(({ routine }) =>
        routine.blocks.slice(1).some((block) => isCircuit(block) && block.exercises.length > 2),
      )
      expect([...cardio, ...circuits].map(({ label }) => label)).toEqual([])
    })

    it('keeps every rule of a full-body routine with any answer', () => {
      const failures = (['some', 'plenty'] as const).flatMap((otherCardio) =>
        experienceLevelIds.flatMap((experience) =>
          routineMinutes.flatMap((minutes) =>
            equipmentPresetIds.flatMap((preset) =>
              [null, ...easeOnAreaIds].flatMap((area) =>
                problems(
                  request({
                    otherCardio,
                    experience,
                    minutes,
                    equipment: equipmentPresets[preset],
                    easeOn: area ? [area] : [],
                  }),
                  2,
                ).map((problem) => `${otherCardio} ${experience} ${minutes} ${preset} ${problem}`),
              ),
            ),
          ),
        ),
      )
      expect(failures).toEqual([])
    })

    it('changes nothing for the other goals', () => {
      const blocks = (otherCardio?: 'plenty') =>
        withoutIds(
          generateRoutine(request({ goal: 'muscle', otherCardio }), context).routine.blocks,
        )
      expect(blocks('plenty')).toBe(blocks())
    })

    it('keeps strength and muscle without cardio', () => {
      for (const goal of ['strength', 'muscle'] as const) {
        const found = routines(45, { goal }).filter(({ routine }) =>
          routine.blocks.some((block) => cardioSeconds(block) > 0),
        )
        expect(found).toEqual([])
      }
    })
  })

  it('has its texts in every language, without speaking of weeks', () => {
    missing.clear()
    for (const [language, catalog] of Object.entries({ en, es, eu })) {
      const t = translator(catalog, language)
      for (const focus of routineFocusIds) {
        for (const goal of routineGoalIds) {
          for (let seed = 1; seed <= 6; seed += 1) {
            const { routine } = generateRoutine(request({ focus, goal }), { ...context, seed, t })
            expect(routine.description).not.toMatch(/week|semana|astero|asteko/i)
          }
        }
      }
      t('routineGenerator.focus.auto')
      t('planGenerator.notes.short-on-purpose', { minutes: 50 })
      t('planGenerator.notes.focus-unavailable', { focus: 'push' })
      t('planGenerator.progression.assisted')
    }
    expect([...missing]).toEqual([])
  })

  it('names the routine after the focus and the minutes, as a routine of the user', () => {
    const { routine } = generateRoutine(request({ focus: 'upper' }), context)

    expect(routine.name).toBe('Upper body, 45 min')
    expect(routine.libraryRoutineId).toBeNull()
  })

  describe('a sport', () => {
    const forSport = (sport: SportId, overrides: Partial<RoutineRequest> = {}, seed = 1) =>
      generateRoutine(request({ focus: 'sport', sport, ...overrides }), { ...context, seed })
    const idsOf = (sport: SportId, overrides: Partial<RoutineRequest> = {}, seed = 1) =>
      forSport(sport, overrides, seed).routine.blocks.map(catalogIds)
    const others = sportIds.filter((id) => id !== 'yoga')

    it.each(others)('keeps every answer for %s and opens with power or agility', (sport) => {
      const failures: string[] = []
      for (const experience of experienceLevelIds) {
        for (const minutes of routineMinutes) {
          for (const preset of equipmentPresetIds) {
            for (const area of [null, ...easeOnAreaIds]) {
              const asked = request({
                focus: 'sport',
                sport,
                experience,
                minutes,
                equipment: equipmentPresets[preset],
                easeOn: area ? [area] : [],
              })
              const found = problems(asked, 2)
              const opens = idsOf(sport, asked, 2)
                .slice(1, 3)
                .some(
                  ([id = '']) =>
                    [...powerIds, ...Object.keys(agilityDoses)].includes(id) || id in jumpLadder,
                )
              if (minutes >= 30 && !opens) {
                found.push('no skill')
              }
              if (found.length > 0) {
                failures.push(`${experience} ${minutes} ${preset} ${area}: ${found}`)
              }
            }
          }
        }
      }
      expect(failures.slice(0, 10)).toEqual([])
    })

    it('has quick feet only for the sports that change direction, and never for sore knees', () => {
      const agility = (sport: SportId, overrides: Partial<RoutineRequest> = {}) =>
        Array.from({ length: 60 }, (_, index) => idsOf(sport, overrides, index + 1).flat()).filter(
          (ids) => ids.some((id) => id in agilityDoses),
        ).length
      for (const sport of ['basketball', 'football', 'tennis', 'padel', 'skiing'] as const) {
        expect(agility(sport), sport).toBeGreaterThan(12)
        expect(agility(sport, { easeOn: ['knees'] }), sport).toBe(0)
      }
      for (const sport of ['running', 'cycling', 'climbing', 'surfing'] as const) {
        expect(agility(sport), sport).toBe(0)
      }
    })

    it('has at least two exercises of the sport from 45 minutes, for every equipment', () => {
      const few = others.flatMap((sport) =>
        experienceLevelIds.flatMap((experience) =>
          equipmentPresetIds.flatMap((preset) =>
            [1, 2, 3].flatMap((seed) => {
              const asked = { experience, equipment: equipmentPresets[preset] }
              const tagged = idsOf(sport, asked, seed)
                .flat()
                .filter((id) => exerciseCatalogById.get(id)?.sports.includes(sport))
              return tagged.length < 2 ? [`${sport} ${experience} ${preset} ${seed}`] : []
            }),
          ),
        ),
      )
      expect(few).toEqual([])
    })

    it('always has balance for the sports that ask for it, unless the user never wants it', () => {
      const has = (sport: SportId, overrides: Partial<RoutineRequest> = {}) =>
        routineMinutes.map((minutes) =>
          idsOf(sport, { minutes, ...overrides })
            .flat()
            .some((id) => balanceIds.includes(id)),
        )
      for (const sport of ['football', 'basketball', 'skiing'] as const) {
        expect(has(sport), sport).not.toContain(false)
        expect(has(sport, { balance: false }), sport).not.toContain(true)
      }
    })

    it('has one-leg or sideways strength in a short ski session, also for sore knees', () => {
      // A clamshell or a hop does not count.
      const strong = (id: string) => exerciseCatalogById.get(id)?.pattern === 'lunge'
      const without = experienceLevelIds.flatMap((experience) =>
        equipmentPresetIds.flatMap((preset) =>
          ([[], ['knees']] as const).flatMap((easeOn) =>
            Array.from({ length: 60 }, (_, index) => index + 1).flatMap((seed) => {
              const asked = {
                minutes: 20 as const,
                experience,
                equipment: equipmentPresets[preset],
                easeOn: [...easeOn],
              }
              return idsOf('skiing', asked, seed).slice(1).flat().some(strong)
                ? []
                : [`${experience} ${preset} ${easeOn} ${seed}`]
            }),
          ),
        ),
      )
      expect(without).toEqual([])
    })

    it('has sideways legs and shoulder care for padel, also in short sessions', () => {
      const lateral = ['lateral-lunge', 'cossack-squat', 'lateral-band-walk', 'clamshell']
      const care = [
        'external-rotation',
        'side-lying-external-rotation',
        'y-t-w-raise',
        'face-pull',
        'band-pull-apart',
        'reverse-snow-angel',
      ]
      const without = experienceLevelIds.flatMap((experience) =>
        ([20, 30, 45] as const).flatMap((minutes) =>
          equipmentPresetIds.flatMap((preset) => {
            const seeds = Array.from({ length: 10 }, (_, index) => index + 1)
            const share = (wanted: string[]) =>
              seeds.filter((seed) =>
                idsOf('padel', { experience, minutes, equipment: equipmentPresets[preset] }, seed)
                  .slice(1)
                  .flat()
                  .some((id) => wanted.includes(id)),
              ).length / seeds.length
            return share(lateral) >= 0.9 && share(care) >= 0.7
              ? []
              : [`${experience} ${minutes} ${preset}: ${share(lateral)} ${share(care)}`]
          }),
        ),
      )
      expect(without).toEqual([])
    })

    it('gives beginners a trunk exercise for padel, which a row used to push out', () => {
      for (const minutes of [20, 30, 45, 60] as const) {
        for (let seed = 1; seed <= 20; seed += 1) {
          const ids = idsOf('padel', { experience: 'beginner', minutes }, seed).slice(1).flat()
          expect(
            ids.some((id) => exerciseCatalogById.get(id)?.pattern === 'core'),
            `${minutes} ${seed}`,
          ).toBe(true)
        }
      }
    })

    it('does not depend on the goal, which it does not ask', () => {
      for (const sport of ['running', 'tennis'] as const) {
        expect(idsOf(sport, { goal: 'strength' })).toEqual(idsOf(sport, { goal: 'muscle' }))
      }
    })

    it('is named after the sport and says that it is preparation', () => {
      const { name, description } = forSport('tennis').routine
      expect(name).toBe('Tennis prep, 45 min')
      expect(description).toMatch(/does not replace practice.*match.*tomorrow/)
      expect(description).not.toMatch(/injur/i)
    })

    it('is the mobility flow for yoga', () => {
      expect(idsOf('yoga')).toEqual(
        generateRoutine(request({ focus: 'mobility' }), context).routine.blocks.map(catalogIds),
      )
      expect(forSport('yoga').routine.description).not.toMatch(/match/)
    })

    it('offers ready-made routines of the sport, but no session of it', () => {
      const offered = (sport: SportId, experience: RoutineRequest['experience']) =>
        routineMinutes.flatMap((minutes) =>
          matchingLibraryRoutines(request({ focus: 'sport', sport, experience, minutes }), 5),
        )
      const running = offered('running', 'intermediate')
      expect(running.length).toBeGreaterThan(0)
      for (const routine of running) {
        expect(routine.sports).toContain('running')
        expect(routine.category).not.toBe('conditioning')
      }
    })
  })

  describe('easy cardio', () => {
    const cardio = (overrides: Partial<RoutineRequest> = {}, seed = 1, more = {}) =>
      generateRoutine(request({ focus: 'cardio', balance: false, ...overrides }), {
        ...context,
        ...more,
        seed,
      })

    it('is one steady effort of the time asked, at a pace to talk', () => {
      for (const experience of experienceLevelIds) {
        for (const preset of equipmentPresetIds) {
          for (const area of [null, ...easeOnAreaIds]) {
            for (const minutes of routineMinutes) {
              const { routine, notes } = cardio({
                experience,
                minutes,
                equipment: equipmentPresets[preset],
                easeOn: area ? [area] : [],
              })
              const label = `${experience} ${preset} ${area} ${minutes}`
              expect(routine.blocks, label).toHaveLength(1)
              expect(steadyCardioIds, label).toContain(catalogIds(routine.blocks[0]!)[0])
              expect(estimatedMinutes(routineEstimate(routine.blocks)), label).toBe(minutes)
              expect(notes, label).toEqual([])
            }
          }
        }
      }
      const { routine } = cardio()
      expect(routine.name).toBe('Easy cardio, 45 min')
      expect(routine.description).toContain('could still talk')
    })

    it('changes the movement on request, and keeps balance work for who always wants it', () => {
      const asked = request({ focus: 'cardio' })
      const next = anotherSeed(asked, context)
      expect(next).not.toBeNull()
      expect(cardio({ balance: true }).routine.blocks.map((block) => catalogIds(block)[0])).toEqual(
        [
          expect.toSatisfy((id: string) => balanceIds.includes(id)),
          expect.toSatisfy((id: string) => steadyCardioIds.includes(id)),
        ],
      )
    })

    it('suggests no run past the limit, and says how to go longer', () => {
      const made = (minutes: number, maxRunSeconds?: number) =>
        Array.from({ length: 20 }, (_, seed) =>
          cardio({ minutes, equipment: [] }, seed + 1, { maxRunSeconds }),
        )
      const runs = (...asked: Parameters<typeof made>) =>
        made(...asked).filter(({ routine }) =>
          routine.blocks.flatMap(catalogIds).includes('running'),
        )
      expect(runs(30)).not.toEqual([])
      expect(runs(45)).toEqual([])
      expect(runs(45, 40 * 60)).not.toEqual([])
      expect(runs(60, 40 * 60)).toEqual([])
      expect(runs(30)[0]?.routine.description).toContain('2 or 3 minutes')
      expect(made(45)[0]?.routine.description).toContain('5 minutes')
    })

    it('has who already runs run up to the limit and walk the rest', () => {
      const made = (minutes: number, longest: number) =>
        Array.from({ length: 20 }, (_, seed) =>
          cardio({ minutes, equipment: [] }, seed + 1, {
            maxRunSeconds: 33 * 60,
            longestRunSeconds: longest * 60,
          }),
        ).find(({ routine }) => routine.blocks.flatMap(catalogIds).includes('running'))
      const result = made(45, 30)
      const amounts = result?.routine.blocks.flatMap((block) =>
        isInterval(block) ? [] : [workSeconds(block) / 60],
      )
      expect(result?.routine.blocks.flatMap(catalogIds)).toEqual(['running', 'walking'])
      expect(amounts).toEqual([33, 7])
      expect(estimatedMinutes(routineEstimate(result!.routine.blocks))).toBe(45)
      expect(result?.routine.description).toContain('Walk the last part')
      // Too little running lately, or more walking than running.
      expect(made(45, 10)).toBeUndefined()
      expect(made(75, 30)).toBeUndefined()
    })

    it('offers no ready-made run past the limit either', () => {
      const offered = (maxRunSeconds?: number) =>
        [30, 45, 60].flatMap((minutes) =>
          matchingLibraryRoutines(request({ focus: 'conditioning', minutes }), 9, {
            maxRunSeconds,
          }).map(({ id }) => id),
        )
      expect(offered()).not.toContain('tempo-run')
      expect(offered(45 * 60)).toContain('tempo-run')
    })

    it('keeps interval days within the limit too', () => {
      const runs = (minutes: number) =>
        Array.from({ length: 30 }, (_, seed) =>
          generateRoutine(request({ focus: 'conditioning', minutes, equipment: [] }), {
            ...context,
            seed,
          }),
        ).some(({ routine }) =>
          routine.blocks.some(
            (block) =>
              isInterval(block) &&
              block.exercises[0]?.ref.source === 'catalog' &&
              block.exercises[0].ref.catalogId === 'running',
          ),
        )
      expect(runs(30)).toBe(true)
      expect(runs(60)).toBe(false)
    })

    it('has ready-made routines of one steady effort, which conditioning no longer offers', () => {
      const offered = (focus: RoutineRequest['focus']) =>
        experienceLevelIds.flatMap((experience) =>
          matchingLibraryRoutines(
            request({ focus, experience, minutes: 45, equipment: [] }),
            9,
          ).map(({ id }) => id),
        )
      expect(offered('cardio')).toContain('easy-cardio')
      expect(offered('conditioning')).not.toContain('easy-cardio')
    })
  })

  describe('an easier start after a break', () => {
    const setsOf = ({ routine }: ReturnType<typeof generateRoutine>) =>
      routine.blocks
        .slice(1)
        .reduce((sum, block) => sum + (isSets(block) || isCircuit(block) ? roundsOf(block) : 0), 0)
    const made = (overrides: Partial<RoutineRequest>, seed: number) =>
      generateRoutine(request(overrides), { ...context, seed })

    it('has fewer sets, never more than three, and says so', () => {
      let easySets = 0
      let usualSets = 0
      for (const goal of routineGoalIds) {
        for (const focus of ['full-body', 'upper', 'lower', 'sport'] as const) {
          for (let seed = 1; seed <= 6; seed += 1) {
            const label = `${goal} ${focus} ${seed}`
            const usual = made({ goal, focus }, seed)
            const easier = made({ goal, focus, easyStart: true }, seed)
            easySets += setsOf(easier)
            usualSets += setsOf(usual)
            // Not strictly less: without jumps the routine may be another one.
            expect(setsOf(easier), label).toBeLessThanOrEqual(setsOf(usual))
            for (const block of easier.routine.blocks) {
              expect(isSets(block) ? roundsOf(block) : 0, label).toBeLessThanOrEqual(3)
            }
            expect(easier.routine.description, label).toContain('easier start')
            expect(usual.routine.description, label).not.toContain('easier start')
          }
        }
      }
      expect(easySets).toBeLessThan(usualSets * 0.85)
    })

    it('has no intervals, AMRAP or jumps', () => {
      for (const focus of ['conditioning', 'full-body', 'sport'] as const) {
        for (let seed = 1; seed <= 20; seed += 1) {
          const { routine } = made({ focus, easyStart: true, experience: 'advanced' }, seed)
          expect(routine.blocks.map(kindOf)).not.toContain('interval')
          expect(routine.blocks.map(kindOf)).not.toContain('amrap')
          expect(routine.blocks.flatMap(catalogIds).filter((id) => id in jumpLadder)).toEqual([])
        }
      }
    })

    it('leaves easy cardio and mobility as they are', () => {
      for (const focus of ['cardio', 'mobility'] as const) {
        const [usual, easier] = [made({ focus }, 1), made({ focus, easyStart: true }, 1)]
        expect(withoutIds(easier.routine.blocks)).toBe(withoutIds(usual.routine.blocks))
        expect(easier.routine.description).toBe(usual.routine.description)
      }
    })

    it('offers no ready-made routine, which would not be easier', () => {
      const offered = (easyStart: boolean) =>
        routineMinutes.flatMap((minutes) =>
          matchingLibraryRoutines(request({ focus: 'full-body', minutes, easyStart }), 9),
        )
      expect(offered(false)).not.toEqual([])
      expect(offered(true)).toEqual([])
    })
  })

  it('says how hard to work, whatever the goal', () => {
    const text = (overrides: Partial<RoutineRequest>, seed = 1) =>
      generateRoutine(request(overrides), { ...context, seed }).routine.description
    for (const goal of routineGoalIds) {
      expect(text({ goal }), goal).toContain('2 or 3 reps left')
    }
    expect(text({ focus: 'sport', sport: 'tennis' })).toContain('2 or 3 reps left')
    for (let seed = 1; seed <= 10; seed += 1) {
      expect(text({ focus: 'conditioning' }, seed)).toContain('a few words')
    }
  })

  it('names a session that stays short by the time it takes', () => {
    const { routine, notes } = generateRoutine(request({ focus: 'mobility', minutes: 75 }), context)
    const note = notes.find(({ code }) => code === 'short-on-purpose')

    expect(note?.detail).toBe(String(estimatedMinutes(routineEstimate(routine.blocks))))
    expect(routine.name).toBe(`Mobility, ${note?.detail} min`)
  })

  it('draws both conditioning templates and a focus for "Surprise me"', () => {
    const focuses = new Set<string>()
    const kinds = new Set<string>()
    for (let seed = 1; seed <= 40; seed += 1) {
      focuses.add(generateRoutine(request({ focus: 'auto' }), { ...context, seed }).focus)
      const { routine } = generateRoutine(request({ focus: 'conditioning' }), { ...context, seed })
      routine.blocks.forEach((block) => kinds.add(kindOf(block)))
    }

    expect([...focuses].sort()).toEqual(['full-body', 'lower', 'pull', 'push', 'upper'])
    expect(kinds).toContain('amrap')
    expect(kinds).toContain('interval')
  })

  it('makes a mobility session one circuit of five to eight moves', () => {
    for (const preset of equipmentPresetIds) {
      const asked = request({ focus: 'mobility', minutes: 20, equipment: equipmentPresets[preset] })
      const { routine } = generateRoutine(asked, context)

      expect(routine.blocks).toHaveLength(1)
      expect(routine.blocks.flatMap(catalogIds).length).toBeGreaterThanOrEqual(5)
      expect(routine.blocks.flatMap(catalogIds).length).toBeLessThanOrEqual(8)
    }
  })
})

/** The working exercises that are not in a circuit, with their warm-up reps. */
function warmups(blocks: Block[]): [string, number[]][] {
  return blocks.flatMap((block) =>
    isSets(block) && block.exercises[0]?.warmup.length
      ? [[catalogIds(block)[0] ?? '', block.exercises[0].warmup.map((set) => set.value)]]
      : [],
  )
}

describe('pushing with sore wrists and no equipment', () => {
  const asked = (focus: RoutineRequest['focus']) =>
    request({ experience: 'beginner', equipment: [], easeOn: ['wrists'], focus })

  it('is done on the fists, with a note for beginners', () => {
    for (let seed = 1; seed <= 4; seed += 1) {
      const { routine, notes } = generateRoutine(asked('push'), { ...context, seed })

      expect(routine.blocks.flatMap(catalogIds)).toContain('fist-push-up')
      expect(notes).toContainEqual({ code: 'slot-level', detail: 'h-push' })
      expect(notes.map(({ code }) => code)).not.toContain('focus-unavailable')
    }
  })

  it('says so when even that is ruled out, instead of naming the dropped slots', () => {
    const { wrists } = limitationRules
    const { excludeIds } = wrists
    wrists.excludeIds = [...excludeIds, 'fist-push-up']
    onTestFinished(() => {
      wrists.excludeIds = excludeIds
    })
    for (let seed = 1; seed <= 4; seed += 1) {
      const { notes } = generateRoutine(asked('push'), { ...context, seed })

      expect(notes).toContainEqual({ code: 'focus-unavailable', detail: 'push' })
      expect(notes.map(({ code }) => code)).not.toContain('slot-dropped')
    }
  })

  it('leaves the fists alone when an ordinary push fits', () => {
    for (const easeOn of [[], ['wrists']] as const) {
      const equipment = equipmentPresets[easeOn.length > 0 ? 'home' : 'none']
      for (const experience of experienceLevelIds) {
        for (let seed = 1; seed <= 10; seed += 1) {
          const { routine } = generateRoutine(
            request({ focus: 'push', experience, equipment, easeOn: [...easeOn] }),
            { ...context, seed },
          )
          expect(routine.blocks.flatMap(catalogIds)).not.toContain('fist-push-up')
        }
      }
    }
  })

  it('is never what "Surprise me" lands on', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const { focus, notes } = generateRoutine(asked('auto'), { ...context, seed })

      expect(focus).not.toBe('push')
      expect(notes.map(({ code }) => code)).not.toContain('focus-unavailable')
    }
  })
})

describe('rowing under a table', () => {
  const rows = (preset: 'none' | 'home' | 'full-gym', experience: RoutineRequest['experience']) =>
    [1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) =>
      generateRoutine(request({ focus: 'pull', experience, equipment: equipmentPresets[preset] }), {
        ...context,
        seed,
      }).routine.blocks.flatMap(catalogIds),
    )

  it('gets harder with the level when there is no equipment', () => {
    expect(rows('none', 'beginner')).not.toContain('straight-leg-table-row')
    expect(rows('none', 'intermediate')).toContain('straight-leg-table-row')
    expect(rows('none', 'advanced')).toContain('straight-leg-table-row')
  })

  it('never takes the place of rows with weights', () => {
    expect(rows('home', 'intermediate')).not.toContain('straight-leg-table-row')
    expect(rows('full-gym', 'intermediate')).not.toContain('straight-leg-table-row')
  })
})

describe('exercises for whoever has little equipment', () => {
  const drawn = (
    focus: 'push' | 'pull',
    experience: RoutineRequest['experience'],
    equipment: RoutineRequest['equipment'],
  ) =>
    Array.from({ length: 24 }, (_, seed) =>
      generateRoutine(request({ focus, experience, equipment }), {
        ...context,
        seed,
      }).routine.blocks.flatMap(catalogIds),
    ).flat()
  const { none } = equipmentPresets

  it('uses the door only for whoever says there is one, in turns with the towel', () => {
    expect(drawn('pull', 'beginner', none)).not.toContain('door-row')
    expect(drawn('pull', 'beginner', none)).not.toContain('door-pulldown')

    const withDoor = drawn('pull', 'beginner', [...none, 'door'])
    for (const id of ['door-row', 'table-row', 'door-pulldown', 'towel-floor-pulldown']) {
      expect(withDoor).toContain(id)
    }
  })

  it('leaves the door alone with better gear at hand', () => {
    const pulls = drawn('pull', 'beginner', [...equipmentPresets['full-gym'], 'door'])
    expect(pulls).not.toContain('door-row')
    expect(pulls).not.toContain('door-pulldown')
  })

  it('keeps the wall push-up for beginners without weights', () => {
    expect(drawn('push', 'beginner', none)).toContain('wall-push-up')
    expect(drawn('push', 'beginner', none)).toContain('push-up')
    expect(drawn('push', 'beginner', equipmentPresets.home)).not.toContain('wall-push-up')
    expect(drawn('push', 'intermediate', none)).not.toContain('wall-push-up')
  })

  it('has more than one accessory for the triceps and the rear delts', () => {
    const accessories = (focus: 'push' | 'pull', equipment: RoutineRequest['equipment']) =>
      new Set(drawn(focus, 'intermediate', equipment))

    const push = accessories('push', none)
    for (const id of ['floor-dip', 'bodyweight-triceps-extension', 'diamond-push-up']) {
      expect(push).toContain(id)
    }
    const pull = accessories('pull', none)
    for (const id of ['y-t-w-raise', 'prone-row', 'reverse-snow-angel']) {
      expect(pull).toContain(id)
    }
    expect(accessories('push', equipmentPresets.home)).not.toContain('floor-dip')
    expect(accessories('pull', equipmentPresets.home)).not.toContain('reverse-snow-angel')
  })

  it('never asks for three kinds of arm lifts face down', () => {
    const lifts = ['prone-row', 'reverse-snow-angel', 'y-t-w-raise']
    for (const minutes of [30, 45, 60]) {
      for (let seed = 0; seed < 24; seed += 1) {
        const { routine } = generateRoutine(
          request({ focus: 'pull', experience: 'beginner', equipment: none, minutes }),
          { ...context, seed },
        )
        const ids = new Set(routine.blocks.flatMap(catalogIds))
        expect(lifts.filter((id) => ids.has(id)).length).toBeLessThan(3)
      }
    }
  })

  it('raises the feet in the pike push-up from the intermediate level on', () => {
    expect(drawn('push', 'beginner', none)).not.toContain('raised-pike-push-up')
    expect(drawn('push', 'intermediate', none)).toContain('raised-pike-push-up')
    expect(drawn('push', 'intermediate', none)).toContain('pike-push-up')
  })
})

describe('warm-up sets', () => {
  const strength = (minutes: number, seed: number) =>
    generateRoutine(request({ goal: 'strength', minutes }), { ...context, seed }).routine.blocks

  it('ramps up to the main lifts of a strength routine, without a load', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const blocks = strength(45, seed)

      expect(warmups(blocks).length).toBeGreaterThan(0)
      for (const [, reps] of warmups(blocks)) {
        expect(reps).toEqual([5, 3])
      }
      for (const block of blocks) {
        for (const exercise of block.exercises) {
          expect(exercise.warmup.every((set) => set.weightKg === null)).toBe(true)
        }
      }
    }
  })

  it('leaves them out of 20 minutes, of other goals and of weekly plans', () => {
    expect(warmups(strength(20, 1))).toEqual([])
    const muscle = generateRoutine(request({ goal: 'muscle' }), context)
    expect(warmups(muscle.routine.blocks)).toEqual([])
    const { source } = generatePlan(
      { ...request({ goal: 'strength' }), sport: null, timesPerWeek: 2, sessionMinutes: 60 },
      { ...context, useLibrary: false },
    )
    const blocks = source.routines.flatMap((routine) => routine.blocks)
    expect(blocks.some((block) => block.kind === 'sets' && block.warmup)).toBe(false)
  })
})

it('leads with a proper lift, a loaded one for strength and muscle, when the gym has it', () => {
  const found = new Set<string>()
  for (const focus of ['full-body', 'upper', 'lower', 'push', 'pull'] as const) {
    for (const goal of routineGoalIds) {
      for (const experience of experienceLevelIds) {
        for (let seed = 1; seed <= 10; seed += 1) {
          const asked = request({ focus, goal, experience })
          const { blocks } = generateRoutine(asked, { ...context, seed }).routine
          // Finisher stations have their own table; no accessory would draw these either.
          for (const block of blocks.slice(1).filter((block) => block.format.kind !== 'amrap')) {
            for (const id of catalogIds(block)) {
              if (lastResortIds('main', { ...asked, goal: 'fitness' }).includes(id)) {
                found.add(`${focus} ${goal} ${experience}: ${id}`)
              }
            }
          }
          // Power comes before the main lift.
          const [lead] = blocks
            .slice(1)
            .flatMap(catalogIds)
            .filter((id) => !groundedPowerIds.includes(id) && !(id in jumpLadder))
          const equipment = exerciseCatalogById.get(lead ?? '')?.equipment ?? []
          // The reverse lunge is there for its optional dumbbells.
          const loaded =
            equipment.some((item) => !equipmentPresets.none.includes(item)) ||
            heavyLiftIds.lunge?.includes(lead ?? '')
          if (goal !== 'fitness' && !loaded) {
            found.add(`${focus} ${goal} ${experience}: unloaded ${lead}`)
          }
        }
      }
    }
  }
  expect([...found]).toEqual([])
})

describe('anotherSeed', () => {
  it('changes at least half of the main exercises', () => {
    const asked = request({ focus: 'upper' })
    const seed = anotherSeed(asked, context)
    expect(seed).not.toBeNull()

    const before = mainIds('upper', generateRoutine(asked, context).routine.blocks)
    const after = mainIds(
      'upper',
      generateRoutine(asked, { ...context, seed: seed ?? 0 }).routine.blocks,
    )
    expect(before.filter((id) => after.includes(id)).length).toBeLessThanOrEqual(before.length / 2)
  })

  it('keeps away from the routines before the one on screen', () => {
    const asked = request({ focus: 'upper' })
    const idsOf = (seed: number) =>
      mainIds('upper', generateRoutine(asked, { ...context, seed }).routine.blocks)
    const repeated = (remembers: boolean) => {
      let count = 0
      for (let start = 1; start <= 10; start += 1) {
        const seeds = [start]
        for (let press = 0; press < 5; press += 1) {
          const [seed = start, ...earlier] = seeds
          const next = anotherSeed(asked, { ...context, seed }, remembers ? { earlier } : {})
          const seen = new Set(seeds.slice(0, 4).flatMap(idsOf))
          count += idsOf(next ?? seed).filter((id) => seen.has(id)).length
          seeds.unshift(next ?? seed)
        }
      }
      return count
    }
    expect(repeated(true)).toBeLessThan(repeated(false))
  })

  it('moves "Surprise me" to another focus only when asked to', () => {
    const asked = request({ focus: 'auto' })
    const recentTraining = {
      lower: 3,
      push: 3,
      pull: 3,
      regionDays: { lower: 1, push: 1, pull: 1 },
    }
    const sameFocus = (varyFocus: boolean) =>
      Array.from({ length: 30 }, (_, seed) => {
        const now = { ...context, seed, recentTraining }
        const next = anotherSeed(asked, now, { varyFocus })
        return (
          generateRoutine(asked, now).focus ===
          generateRoutine(asked, { ...now, seed: next ?? seed }).focus
        )
      }).filter(Boolean).length
    expect(sameFocus(true)).toBeLessThan(10)
    expect(sameFocus(false)).toBeGreaterThan(sameFocus(true))
  })

  it('gives known exercises no preference', () => {
    const asked = request({ focus: 'full-body' })
    const blocks = (performedCatalogIds: string[]) =>
      generateRoutine(asked, { ...context, performedCatalogIds }).routine.blocks.map(catalogIds)
    expect(blocks(['barbell-row', 'inverted-row', 'push-up'])).toEqual(blocks([]))
  })

  it('gives up when every routine would be the same', () => {
    // Without equipment there is hardly a pull to choose from, and the starred ones win every draw.
    const asked = request({ focus: 'pull', experience: 'beginner', equipment: [] })
    const favoriteKeys = generateRoutine(asked, context).routine.blocks.flatMap(catalogIds)

    expect(anotherSeed(asked, { ...context, favoriteKeys })).toBeNull()
  })
})

describe('matchingLibraryRoutines', () => {
  it('only offers routines of about the asked length that suit the answers', () => {
    let offered = 0
    for (const focus of routineFocusIds) {
      for (const goal of routineGoalIds) {
        for (const experience of experienceLevelIds) {
          for (const minutes of routineMinutes) {
            const asked = request({ focus, goal, experience, minutes })
            for (const routine of matchingLibraryRoutines(asked, 3)) {
              offered += 1
              const length = defaultRoutineEstimatedMinutes(routine)
              expect(length).toBeGreaterThanOrEqual(minutes * 0.75)
              expect(length).toBeLessThanOrEqual(minutes * 1.05)
              expect(routine.levels).toContain(experience)
              expect(
                libraryRoutineFitsOptions(routine, {
                  ...asked,
                  sport: null,
                  timesPerWeek: 1,
                  sessionMinutes: minutes,
                }),
              ).toBe(true)
            }
          }
        }
      }
    }

    expect(offered).toBeGreaterThan(0)
    expect(matchingLibraryRoutines(request({ focus: 'auto' }))).toEqual([])
  })
})

describe('surprise me after training', () => {
  const seeds = Array.from({ length: 20 }, (_, index) => index + 1)
  const surprise = request({ focus: 'auto' })
  const legs = { lower: 1 }
  const all = { lower: 1, push: 0, pull: 1 }
  const focuses = (recentTraining: RoutineContext['recentTraining']) =>
    seeds.map((seed) => generateRoutine(surprise, { ...context, seed, recentTraining }).focus)

  it('changes nothing without history', () => {
    expect(focuses({})).toEqual(focuses(undefined))
    expect(focuses({ lower: 20 })).toEqual(focuses(undefined))
  })

  it('leaves trained legs to rest, and still moves between the others', () => {
    const chosen = new Set(focuses(legs))

    expect(chosen).not.toContain('lower')
    expect(chosen).not.toContain('full-body')
    expect(chosen.size).toBeGreaterThan(1)
  })

  it('takes what has rested longest', () => {
    const recent = { lower: 3, push: 2, pull: 6 }

    expect(new Set(focuses(recent))).toEqual(new Set(['pull']))
  })

  it('still gives a routine when everything was trained', () => {
    expect(focuses(all)).toEqual(focuses(undefined))
  })

  describe('when the week lacks something', () => {
    const rested = { lower: 3, push: 3, pull: 3 }
    const week = { strengthDays: 2, cardio: false, mobility: false }
    const chosen = (recentTraining: RoutineContext['recentTraining'], more = {}) =>
      seeds.map(
        (seed) =>
          generateRoutine(request({ focus: 'auto', ...more }), { ...context, seed, recentTraining })
            .focus,
      )
    const others = ['cardio', 'conditioning', 'mobility']

    it('offers cardio, and still strength now and then', () => {
      const focuses = new Set(chosen({ ...rested, week }))
      expect(focuses).toContain('cardio')
      expect(focuses).toContain('conditioning')
      expect(focuses).not.toContain('mobility')
      expect([...focuses].some((focus) => !others.includes(focus))).toBe(true)
    })

    it('keeps the hard kind for a rested body', () => {
      const focuses = chosen({ ...rested, lower: 1, week })
      expect(focuses).toContain('cardio')
      expect(focuses).not.toContain('conditioning')
    })

    it('offers mobility once there is cardio, here or elsewhere', () => {
      for (const focuses of [
        chosen({ ...rested, week: { ...week, cardio: true } }),
        chosen({ ...rested, week }, { otherCardio: 'plenty' }),
      ]) {
        expect(focuses).toContain('mobility')
        expect(focuses).not.toContain('cardio')
        expect(focuses).not.toContain('conditioning')
      }
    })

    it('puts strength first until the week has enough, which is more for strength and muscle', () => {
      const plain = chosen(rested)
      expect(chosen({ ...rested, week: { ...week, strengthDays: 1 } })).toEqual(plain)
      expect(chosen({ ...rested, week: { ...week, cardio: true, mobility: true } })).toEqual(plain)
      for (const goal of ['strength', 'muscle'] as const) {
        expect(chosen({ ...rested, week }, { goal })).toEqual(chosen(rested, { goal }))
        expect(chosen({ ...rested, week: { ...week, strengthDays: 3 } }, { goal })).toContain(
          'cardio',
        )
      }
    })

    it('says what it adds, only for a surprise', () => {
      expect(surpriseAdds('auto', 'cardio')).toBe('cardio')
      expect(surpriseAdds('auto', 'conditioning')).toBe('cardio')
      expect(surpriseAdds('auto', 'mobility')).toBe('mobility')
      expect(surpriseAdds('auto', 'pull')).toBeNull()
      expect(surpriseAdds('mobility', 'mobility')).toBeNull()
      expect(surpriseReason('auto', 'cardio', legs)).toBeNull()
    })
  })

  describe('when the week has not worked every region twice', () => {
    const rested = { lower: 3, push: 4, pull: 7 }
    const once = { lower: 1, push: 1, pull: 0 }
    const share = (focus: string, recent: RoutineContext['recentTraining']) =>
      focuses(recent).filter((chosen) => chosen === focus).length / seeds.length

    it('is mostly full body, or upper body when the legs worked yesterday', () => {
      expect(share('full-body', { ...rested, regionDays: once })).toBeGreaterThan(0.6)
      expect(share('full-body', { ...rested, regionDays: once })).toBeLessThan(1)
      expect(share('upper', { ...legs, regionDays: once })).toBeGreaterThan(0.6)
    })

    it('chooses as always when only one region is behind, or none has rested', () => {
      const one = { lower: 2, push: 2, pull: 1 }
      expect(focuses({ ...rested, regionDays: one })).toEqual(focuses(rested))
      expect(focuses({ ...all, regionDays: once })).toEqual(focuses(all))
    })

    it('says why, only for a surprise', () => {
      const recent = { ...rested, regionDays: once }
      expect(surpriseCovers('auto', 'full-body', recent)).toBe(true)
      expect(surpriseCovers('auto', 'pull', recent)).toBe(false)
      expect(surpriseCovers('full-body', 'full-body', recent)).toBe(false)
      expect(surpriseCovers('auto', 'full-body', rested)).toBe(false)
    })
  })

  it('never changes an asked focus', () => {
    const asked = request({ focus: 'lower' })
    const routine = generateRoutine(asked, { ...context, recentTraining: legs })

    expect(routine.focus).toBe('lower')
    expect(withoutIds(routine.routine.blocks)).toBe(
      withoutIds(generateRoutine(asked, context).routine.blocks),
    )
  })

  it('says why only when recent work was avoided', () => {
    expect(surpriseReason('auto', 'push', legs)).toEqual({ region: 'lower', when: 'yesterday' })
    expect(surpriseReason('auto', 'lower', all)).toBeNull()
    expect(surpriseReason('auto', 'push', { lower: 2 })).toBeNull()
    expect(surpriseReason('push', 'push', legs)).toBeNull()
  })
})
