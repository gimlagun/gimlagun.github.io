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
 * change sides on the clock, makes the fitting choose differently on purpose. Cases with a renegade
 * row, a cossack squat, a 90/90 switch, a lunge to press or a Saxon side bend were taken again when their sides began
 * to alternate, and those with core work or intervals that changed when loaded trunk turns began to suit any
 * level, a week with two core slots got one for rotation, and intermediates got 4 x 2 min. The general
 * fitness plans were taken again when their weeks got cardio and power, and three plans with jumps when the snap
 * down and the drop and hold joined the ladder. Those with the wall chest stretch were, when it began to be done on
 * each side for half the time. Those with two variants of a family in one session, and those that can draw the knee
 * push-up, were when the families came. Two ski and basketball plans were when the split squat hold and the calf
 * raise hold joined their lists, and two without equipment that now get a hold instead of a repeated exercise. Those
 * whose core work is drawn again were when the band chop came, for whoever has a band and no cable. The four tennis
 * plans were when tennis got slots of its own, with padel. Plans that had a session twice in the week were when
 * each came to be in the plan once.
 */
const PLAN_HASHES =
  '4441ef03,9218db14,545a5d64,74f562b,76fa92d0,117431b1,,131e1af3,b637948,98eb552a,a76d79ac,d67a8851,b5fb6eac,eac9706d,f4c963b2,75dcc739,ef6cd97b,16900bf7,9e67b5f2,151b3ff3,1c9e08b0,b4be524c,f686795e,,61669045,8c942fed,c5e3eeb9,bb4ea351,e2cd7aad,398e7912,4e3aa257,75dc17a8,cb7d16a8,6aa5392d,41acc428,14c7b3f3,aab05d01,31822853,3b81acc3,c26b3d8c,7441be43,db674c85,81833d55,79ceb124,9ea1b18,,be49b192,78ca6f9f,97d96d98,3985311c,7cf312b5,cafcc827,d885c6b6,c46678cc,e0d36e4,124e19e9,d6f64bae,67787eab,c9a7de2b,df255977,a207812e,654d9f1b,83ad3faf,8cb70fe5,e2d5cdaa,1119ac86,2e846cbc,,6b1723d6,199ed03,6b5b20e8,a38e404b,836ee447,e7d0ec4c,74a57bc9,557b906b,be7b74c7,31027f91,bb6cf90d,f0d29de0,9237ff5c,e77a40b5,7fe032c2,6b6eb7e4,bc9b6d5d,b940cb5b,2897c4d3,902313b4,99b5ef52,4e569ea3,6c73b352,7562e392,b0d305ea,496670b6,248f8adb,c9f27e42,926b461b,30bf0950,2cdb9da6,c61ceb8,3ac94b0d,c207c523,ffb622fa,b5ff90c2,7dde9810,d6955362,963a218d,a638f560,f37c6bb7,bdca5c3c,7d8c5f6d,f3a4da7e,73cf1e29,d6bc94d0,c80a24f,8c2e0622,8e119a18,15f74acd,af9a26d6,6d51acab'.split(
    ',',
  )

const ROUTINE_HASHES =
  'c57ec543,7bd77a4b,359e559f,ba4760e3,19a72341,fa88f457,619f50f0,5e1d9f0a,d41efa3,72c810d0,a65adacd,ed75aaf2,69966175,22da7cf9,,1fde3d15,45bbd831,c2e7b32f,18ecda94,475241de,d4f51c23,a8443d69,d10811f4,9c43f6ca,5b6a09b1,e2519276,328b3016,d951c64c,90479ab2,8576031b,93065ff3,b39bd48,91c4a450,4d316476,e45b67b7,db7eacbd,a4093974,4c4a8200,,fb0ddfd5,af3c6a0f,1aaa15e3,3fab1991,45f071a3,8b86669d,9a2286f,db4467bd,b4d8f69a,a17fd267,ddb316fc,,96de6967,4d213964,cd1355be,bb7632c4,369f07fa,7d77e411,,19ababd2,e5251ecc,69d8645b,b66a8bfd,af792270,2e3346e0,607b4e92,6e422558,ecea84ac,de954d27,92125d72,d432bd2c,c7de7c05,6441f479,a1868d29,e409ecc1,7e5636c4,700edec5,b78428bf,c33165d4,b87aff58,23d780f4,e72e769e,3583f982,efd00039,45541561,950119cc,2e3346e0,a27f1ff,5a3e44c8,d1aa3f5f,3b76ad78,46c5029e,358fd497,ce5c0f7,919abf3b,2e7d4188,81b0b3af,985157e8,,,4e942e42,566cbc4f,a3260f1f,dd3b10c1,97b5dbf3,17dd004f,22e8eb0f,96321028,2e3346e0,9ca86f39,bba39616,a551e29f,dded9fdd,fb7bd81f,c004b773,10ab6024,e69ae6b0,58486942,62b95b5c,1336ecf8,3868956a'.split(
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
const timesPerWeek = [3, 4, 2, 6, 5, 1]

const CASES = 240

/** Those there were when the hashes were taken: a new sport must not move every case. */
const sports = sportIds.filter((id) => id !== 'padel')

/** The plans and the routines asked for, from one sequence. */
function cases() {
  const { next, pick } = sampler()
  const plans = Array.from({ length: CASES }, (_, index) => {
    const goal = generatorGoalIds[index % generatorGoalIds.length] as GeneratorOptions['goal']
    const options: GeneratorOptions = {
      goal,
      sport: goal === 'sport' ? pick(sports) : null,
      experience: pick(experienceLevelIds),
      timesPerWeek: pick(timesPerWeek),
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
      sport: pick(sports),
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
