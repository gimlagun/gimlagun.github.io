// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalogById } from '@/data/exercises'
import { dayTemplates, equipmentPresets, type DayTemplate } from '@/data/planTemplates'
import {
  blockExerciseIds,
  buildDayEntries,
  sessionBudgetSeconds,
  toRoutineBlock,
  type BuiltEntry,
  type GeneratorContext,
  type GeneratorNote,
  type GeneratorOptions,
} from '@/lib/planGenerator'
import { createRng } from '@/lib/random'
import { routineEstimatedSeconds } from '@/lib/blocks'
import { canPair, fitSession } from './sessionFit'

const context: GeneratorContext = {
  seed: 1,
  t: (key) => key,
  language: 'en',
  favoriteKeys: [],
  performedCatalogIds: [],
  useLibrary: false,
}

function options(overrides: Partial<GeneratorOptions> = {}): GeneratorOptions {
  return {
    goal: 'fitness',
    sport: null,
    experience: 'intermediate',
    weekdays: [1],
    sessionMinutes: 45,
    equipment: equipmentPresets['full-gym'],
    easeOn: [],
    ...overrides,
  }
}

function fit(key: string, answers: GeneratorOptions, seed = 1) {
  const template = dayTemplates[key] as DayTemplate
  const rng = createRng(seed)
  const used = new Set<string>()
  const notes: GeneratorNote[] = []
  const entries = buildDayEntries(template, answers, context, rng, used, notes)
  const before = entries.map((entry) => ({ ...entry, block: { ...entry.block } }))
  const fitted = fitSession({ template, entries, options: answers, context, rng, used, notes })

  return { before, fitted, notes }
}

function seconds(entries: BuiltEntry[]): number {
  return routineEstimatedSeconds({ blocks: entries.map(({ block }) => toRoutineBlock(block)) })
}

function exercises(entries: BuiltEntry[]): string[] {
  return entries
    .filter(({ kind }) => kind === 'slot')
    .flatMap(({ block }) => blockExerciseIds(block))
}

const main = (id: string) => ({ id, role: 'main' as const })
const accessory = (id: string) => ({ id, role: 'accessory' as const })

describe('canPair', () => {
  it('pairs opposite movements only', () => {
    const pair = (a: string, b: string) =>
      canPair(accessory(a), accessory(b), 'fitness', 'intermediate')

    expect(pair('push-up', 'inverted-row')).toBe(true)
    expect(pair('goblet-squat', 'plank')).toBe(true)
    expect(pair('hammer-curl', 'overhead-triceps-extension')).toBe(true)
    expect(pair('push-up', 'dumbbell-shoulder-press')).toBe(false)
    expect(pair('goblet-squat', 'walking-lunge')).toBe(false)
    // Both train the abs and the front of the shoulder.
    expect(pair('bear-crawl', 'push-up')).toBe(false)
  })

  it('never asks for two stations at once', () => {
    const pair = (a: string, b: string) =>
      canPair(accessory(a), accessory(b), 'muscle', 'intermediate')

    expect(pair('triceps-pushdown', 'barbell-curl')).toBe(false)
    expect(pair('machine-chest-press', 'chest-supported-row')).toBe(false)
    expect(pair('dumbbell-bench-press', 'chest-supported-row')).toBe(true)
  })

  it('leaves main lifts alone for beginners and strength', () => {
    expect(canPair(main('push-up'), accessory('inverted-row'), 'fitness', 'beginner')).toBe(false)
    expect(canPair(main('push-up'), accessory('inverted-row'), 'strength', 'advanced')).toBe(false)
    expect(canPair(main('push-up'), accessory('inverted-row'), 'muscle', 'advanced')).toBe(true)
  })
})

describe('fitSession', () => {
  it('pairs before it removes an exercise', () => {
    const answers = options({
      goal: 'muscle',
      sessionMinutes: 30,
      equipment: equipmentPresets.home,
    })
    const { before, fitted } = fit('upper', answers)

    expect(seconds(before)).toBeGreaterThan(sessionBudgetSeconds(30))
    expect(seconds(fitted)).toBeLessThanOrEqual(sessionBudgetSeconds(30))
    const paired = fitted.filter(({ kind, block }) => kind === 'slot' && block.kind === 'circuit')
    expect(paired.length).toBeGreaterThan(0)
  })

  it("never pairs a beginner's or a strength routine's main lifts", () => {
    const broken: string[] = []
    for (const key of ['full-body-a', 'full-body-b', 'upper', 'upper-b', 'lower', 'push']) {
      for (const goal of ['strength', 'muscle', 'fitness'] as const) {
        for (const experience of ['beginner', 'advanced'] as const) {
          for (const sessionMinutes of [20, 30, 45]) {
            const { fitted } = fit(key, options({ goal, experience, sessionMinutes }))
            // A pair carries the higher role of its two exercises.
            const roles = fitted
              .filter(({ kind, block }) => kind === 'slot' && block.kind === 'circuit')
              .map(({ role }) => role)
            const allowed =
              experience === 'beginner'
                ? roles.every((role) => role === 'accessory')
                : goal !== 'strength' || !roles.includes('main')
            if (!allowed) {
              broken.push(`${key} ${goal} ${experience} ${sessionMinutes}`)
            }
          }
        }
      }
    }
    expect(broken).toEqual([])
  })

  it('rests less on the main lifts of a strength day short of time, never under 90 s', () => {
    const rests = new Set<number>()
    for (const key of ['full-body-a', 'full-body-b', 'full-body-c']) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const answers = options({ goal: 'strength', sessionMinutes: 20 })
        const { fitted, notes } = fit(key, answers, seed)
        for (const { role, block } of fitted) {
          if (role === 'main' && block.kind === 'sets') {
            rests.add(block.restSeconds ?? 0)
          }
        }
        if (seconds(fitted) > sessionBudgetSeconds(20)) {
          expect(notes.map(({ code }) => code)).toContain('over-budget')
        }
      }
    }

    expect(Math.min(...rests)).toBeGreaterThanOrEqual(90)
    expect(Math.min(...rests)).toBeLessThan(150)
  })

  it('adds exercises and then sets to a short day', () => {
    const answers = options({ goal: 'muscle', sessionMinutes: 75, experience: 'advanced' })
    const { before, fitted } = fit('push', answers)
    const sets = (entries: BuiltEntry[]) =>
      entries.reduce((sum, { block }) => sum + (block.kind === 'sets' ? block.sets : 0), 0)

    expect(exercises(fitted).length).toBeGreaterThan(exercises(before).length)
    expect(sets(fitted)).toBeGreaterThan(sets(before))
    expect(seconds(fitted)).toBeGreaterThan(seconds(before))
  })

  it('grows no lift past four sets, three for a beginner, and keeps a longer prescription', () => {
    const sets = (experience: 'beginner' | 'intermediate' | 'advanced') =>
      fit('push', options({ goal: 'strength', sessionMinutes: 75, experience }))
        .fitted.filter(({ kind }) => kind === 'slot')
        .map(({ block }) => (block.kind === 'sets' ? block.sets : 0))

    expect(Math.max(...sets('beginner'))).toBe(3)
    expect(Math.max(...sets('intermediate'))).toBe(4)
    expect(sets('advanced')[0]).toBe(5)
    expect(Math.max(...sets('advanced').slice(1))).toBeLessThanOrEqual(4)
  })

  it('takes sets from the longest lifts before leaving one with a single set', () => {
    for (const key of ['upper', 'lower', 'push', 'pull']) {
      for (const sessionMinutes of [30, 45]) {
        for (let seed = 1; seed <= 10; seed += 1) {
          const { fitted } = fit(key, options({ goal: 'strength', sessionMinutes }), seed)
          const sets = fitted.flatMap(({ kind, block }) =>
            kind === 'slot' && block.kind === 'sets' ? [block.sets] : [],
          )
          expect(Math.min(...sets) > 1 || Math.max(...sets) < 3, `${key} ${sets.join()}`).toBe(true)
        }
      }
    }
  })

  it('keeps warm-up, main, secondary, accessories, finisher and cardio in that order', () => {
    const rank = ({ kind, role }: BuiltEntry) =>
      kind === 'slot'
        ? { main: 1, secondary: 2, accessory: 3 }[role ?? 'accessory']
        : { warmup: 0, balance: 0, power: 0, finisher: 4, steady: 5 }[kind]

    for (const key of ['full-body-c', 'upper', 'lower', 'push', 'pull', 'core']) {
      for (const sessionMinutes of [20, 45, 75]) {
        const { fitted } = fit(key, options({ sessionMinutes }))
        const ranks = fitted.map(rank)
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
      }
    }
  })

  it('grows a mobility flow to three rounds at most and says it is short', () => {
    const { fitted, notes } = fit('mobility-flow', options({ sessionMinutes: 75 }))

    expect(fitted.map(({ block }) => (block.kind === 'circuit' ? block.rounds : 0))).toEqual([3])
    expect(notes.map(({ code }) => code)).toContain('short-on-purpose')
  })

  it('adds easy cardio only for general fitness', () => {
    const steady = (goal: 'fitness' | 'muscle') =>
      // A seed whose extras leave room to fill.
      fit('lower', options({ goal, sessionMinutes: 75 }), 3).fitted.filter(
        ({ kind }) => kind === 'steady',
      )

    expect(steady('fitness')).toHaveLength(1)
    expect(steady('muscle')).toHaveLength(0)
  })

  it('uses only exercises of the catalog, each once', () => {
    const { fitted } = fit('pull', options({ sessionMinutes: 75 }))
    const ids = exercises(fitted)

    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => exerciseCatalogById.has(id))).toBe(true)
  })
})
