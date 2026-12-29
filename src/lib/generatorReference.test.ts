// @vitest-environment node
import { describe, expect, it } from 'vitest'
import en from '@/i18n/locales/en.json'
import { exerciseCatalog, sportIds } from '@/data/exercises'
import {
  easeOnAreaIds,
  equipmentPresets,
  experienceLevelIds,
  generatorGoalIds,
} from '@/data/planTemplates'
import { generatePlan, type GeneratorOptions } from './planGenerator'
import { compilePlanSource } from './planSource'
import { hashString } from './random'
import {
  generateRoutine,
  routineFocusIds,
  routineGoalIds,
  type RoutineRequest,
} from './routineGenerator'

/**
 * The generators must give what they gave on the model of block kinds. These are the blocks that
 * the code before the new model made for 120 plans and 120 routines (a spread of goals, levels,
 * lengths, sports and seeds), as hashes of their JSON without ids, once converted by
 * `convertBlocks`. An empty hash is a case where the estimate of time, which now counts 5 s to
 * change sides on the clock, makes the fitting choose differently on purpose.
 */
const PLAN_HASHES =
  '44945e6e,9218db14,5f61b5e3,8fc2bc93,473b3073,7a22132f,,95e06c83,b8cdc9be,98eb552a,b145597a,5c7ae12d,b5fb6eac,eac9706d,935f1a40,ddb4be5d,8be79e50,4d8a132d,f4106aeb,8c5ef383,3ccdaa23,b4be524c,3cb113b4,,61669045,36928f04,7d6d2092,c9f06499,466423ac,c644c6ae,ba68b81f,35464b34,18a50c8,676af5ca,41acc428,e253b7b5,85d11bb9,370aa359,c9762855,c26b3d8c,31f1bbfb,db674c85,91cb9d85,b638086a,93405af0,,1409326e,9e709ba0,95d7699,3985311c,e6fd0dcc,b2369311,cb8d11e2,5d7bdb6e,a40a511a,408692da,2baa5394,67787eab,ae357022,e51c1fcc,e0c68891,c1f08410,a1e1c94c,53703c8a,418195,1119ac86,2e846cbc,,e1764f11,5a20f301,25623bbb,a38e404b,afe6802,e79a2e1e,de46921a,557b906b,c9505344,40ac9e6c,8b1b36f7,5a2c7524,4b09e4e9,b2b82065,f53f400c,6b6eb7e4,bc9b6d5d,a6dbd7a,ea8bd0bf,e8b8c07a,99b5ef52,d0ee263c,6c73b352,7562e392,b0d305ea,65b684e8,1a9e547d,c9f27e42,e71281ae,bfd46eb7,2cdb9da6,13aea6ad,7bf76623,25d071de,f67d76a,ba7006cf,f0097441,d6955362,7737e7eb,71f19b24,3d3ce644,c8d175ac,7d8c5f6d,f3a4da7e,8c213ccd,d1eec8c9,a30932f2,8c2e0622,a8585ad7,64360dbb,af9a26d6,6d51acab'.split(
    ',',
  )

const ROUTINE_HASHES =
  'c57ec543,7bd77a4b,359e559f,18278629,9dcd667e,fa88f457,619f50f0,5e1d9f0a,d41efa3,72c810d0,8ea31706,ed75aaf2,2fc326f4,22da7cf9,,1fde3d15,45bbd831,c2e7b32f,18ecda94,475241de,d4f51c23,8c2267c2,d10811f4,6e87ca90,7edc07b9,ca0f9ea9,328b3016,d951c64c,90479ab2,30ac97a,93065ff3,b39bd48,91c4a450,4d316476,e45b67b7,db7eacbd,a4093974,4c4a8200,,248a9c87,af3c6a0f,1aaa15e3,4506fe72,45f071a3,876dfd04,cddc3856,ba1db405,b4d8f69a,cd0b52ed,ddb316fc,,c5d9a996,4d213964,cd1355be,bb7632c4,f55b6ef3,7d77e411,,288e96d6,e5251ecc,69d8645b,b66a8bfd,af792270,2e3346e0,607b4e92,1837938e,380e21a6,de954d27,92125d72,c8b87980,c7de7c05,6441f479,a1868d29,eecf8f01,7e5636c4,700edec5,4dc1ec28,7bceb593,b87aff58,23d780f4,e72e769e,3c29ef0a,efd00039,45541561,3fe076ef,2e3346e0,a27f1ff,5a3e44c8,ac041dcf,3b76ad78,b4ca7347,3ff2a3ab,ce5c0f7,919abf3b,2e7d4188,cecd2cb0,985157e8,,,4e942e42,566cbc4f,130ce030,dd3b10c1,97b5dbf3,17dd004f,22e8eb0f,b930963,2e3346e0,fa837765,bba39616,a551e29f,7f70e622,b130e4e4,68c19de4,3fab2898,e69ae6b0,58486942,9c6d5d8b,1336ecf8,f2f43add'.split(
    ',',
  )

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

/** A fixed sequence of numbers, so every run asks the same questions. */
function sampler() {
  let state = 12345
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T
  return { next, pick }
}

const presets = ['none', 'home', 'full-gym'] as const
const weekdaySets = [[1, 3, 5], [1, 2, 4, 5], [2, 4], [1, 2, 3, 4, 5, 6], [1, 3, 5, 6, 7], [3]]

const CASES = 240

/** The plans and the routines asked for, from one sequence. */
function cases() {
  const { next, pick } = sampler()
  const plans = Array.from({ length: CASES }, (_, index) => {
    const goal = generatorGoalIds[index % generatorGoalIds.length] as GeneratorOptions['goal']
    const options: GeneratorOptions = {
      goal,
      sport: goal === 'sport' ? pick(sportIds) : null,
      experience: pick(experienceLevelIds),
      weekdays: pick(weekdaySets),
      sessionMinutes: pick([20, 30, 45, 60, 75, 90]),
      equipment: [...equipmentPresets[pick(presets)]],
      easeOn: next() < 0.3 ? [pick(easeOnAreaIds)] : [],
      ...(next() < 0.3 ? { balance: next() < 0.5 } : {}),
    }
    return { options, seed: Math.floor(next() * 100000), useLibrary: index % 5 === 0 }
  })
  const routines = Array.from({ length: CASES }, (_, index) => {
    const request: RoutineRequest = {
      focus: routineFocusIds[index % routineFocusIds.length] as RoutineRequest['focus'],
      sport: pick(sportIds),
      goal: pick(routineGoalIds),
      minutes: pick([20, 30, 45, 60, 75]),
      experience: pick(experienceLevelIds),
      equipment: [...equipmentPresets[pick(presets)]],
      easeOn: next() < 0.3 ? [pick(easeOnAreaIds)] : [],
      ...(next() < 0.2 ? { balance: true } : {}),
      ...(next() < 0.15 ? { easyStart: true } : {}),
    }
    return { request, seed: Math.floor(next() * 100000) }
  })
  return { plans, routines }
}

const withoutIds = (value: unknown): string =>
  JSON.stringify(value, (key, item: unknown) => (key === 'id' ? undefined : item))

const hash = (value: unknown): string => hashString(withoutIds(value)).toString(16)

describe('generators against the model of block kinds', () => {
  it('make the same plans', () => {
    const made = cases()
      .plans.slice(0, PLAN_HASHES.length)
      .map(({ options, seed, useLibrary }) => {
        const { source } = generatePlan(options, {
          seed,
          t: translate,
          language: 'en',
          favoriteKeys: [],
          performedCatalogIds: [],
          useLibrary,
        })
        const compiled = compilePlanSource(source, {
          catalog: exerciseCatalog,
          existingRoutines: [],
          today: '2026-01-05',
          language: 'en',
        })
        return hash(compiled.routines.map(({ blocks }) => blocks))
      })

    expect(PLAN_HASHES.length).toBeGreaterThanOrEqual(60)
    expect(made.filter((_, index) => PLAN_HASHES[index] !== '')).toEqual(
      PLAN_HASHES.filter((value) => value !== ''),
    )
  })

  it('make the same routines', () => {
    const made = cases()
      .routines.slice(0, ROUTINE_HASHES.length)
      .map(({ request, seed }) =>
        hash(
          generateRoutine(request, {
            seed,
            t: translate,
            language: 'en',
            favoriteKeys: [],
            performedCatalogIds: [],
          }).routine.blocks,
        ),
      )

    expect(ROUTINE_HASHES.length).toBeGreaterThanOrEqual(60)
    expect(made.filter((_, index) => ROUTINE_HASHES[index] !== '')).toEqual(
      ROUTINE_HASHES.filter((value) => value !== ''),
    )
  })
})
