// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { exerciseCatalogById } from '@/data/exercises'
import {
  agilityDoses,
  easeOnAreaIds,
  equipmentPresetIds,
  equipmentPresets,
  experienceLevelIds,
  fitnessCardioSeconds,
  groundedPowerIds,
  jumpLadder,
  steadyCardioIds,
} from '@/data/planTemplates'
import { defaultWeekdays, mapRotation } from './planDays'
import { fitnessWeek, weekdayGap } from './fitnessWeek'
import {
  blockExerciseIds,
  estimateEntries,
  generatePlan,
  sessionBudgetSeconds,
  type GeneratorContext,
  type GeneratorOptions,
} from './planGenerator'
import type { PlanSource, PlanSourceBlock, PlanSourceRoutine } from './planSource'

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
    timesPerWeek: 3,
    sessionMinutes: 45,
    equipment: equipmentPresets['full-gym'],
    easeOn: [],
    ...overrides,
  }
}

/** A session, on a weekday of the usual week for how often the plan trains. */
type Day = PlanSourceRoutine<PlanSourceBlock> & { weekday: number }

function weekOf(source: PlanSource<PlanSourceBlock>): Day[] {
  return mapRotation(source.days, defaultWeekdays(source.timesPerWeek)).flatMap(
    ({ weekday, item: day }) => {
      const name = 'routine' in day ? day.routine : null
      const routine = source.routines.find((item) => item.name === name)
      return routine ? [{ ...routine, weekday }] : []
    },
  )
}

function week(overrides: Partial<GeneratorOptions> = {}, extra: Partial<GeneratorContext> = {}) {
  return weekOf(generatePlan(options(overrides), { ...context, ...extra }).source)
}

const isJump = (id: string) => id in jumpLadder
const opensFast = ({ blocks }: Day) =>
  blocks.some(
    (block) =>
      block.kind === 'sets' &&
      (isJump(block.exercise) ||
        block.exercise in agilityDoses ||
        groundedPowerIds.includes(block.exercise)),
  )
const isSteady = (block: PlanSourceBlock) =>
  block.kind === 'sets' && steadyCardioIds.includes(block.exercise)
const hasIntervals = ({ blocks }: Day) => blocks.some(({ kind }) => kind === 'interval')
const hasCardio = (day: Day) => hasIntervals(day) || day.blocks.some(isSteady)
const seconds = ({ blocks }: Day) =>
  estimateEntries(blocks.map((block) => ({ kind: 'slot' as const, block })))

/** The leg, push and pull exercises, without the ones done fast. */
function regions({ blocks }: Day): Set<string> {
  return new Set(
    blocks.flatMap(blockExerciseIds).flatMap((id) => {
      const pattern = exerciseCatalogById.get(id)?.pattern ?? ''
      return ['squat', 'lunge', 'hinge'].includes(pattern)
        ? ['legs']
        : pattern.endsWith('-push') || pattern.endsWith('-pull')
          ? [pattern.slice(2)]
          : []
    }),
  )
}

type Case = { days: Day[]; answers: GeneratorOptions; label: string }
const cases: Case[] = []

/** The weeks of every mix of answers that shapes them, built once. */
function buildWeeks() {
  for (const experience of experienceLevelIds) {
    for (const preset of equipmentPresetIds) {
      for (const sessionMinutes of [30, 45, 60, 75]) {
        for (const timesPerWeek of [1, 2, 3, 4, 5, 6, 7]) {
          for (const seed of [1, 2]) {
            const answers = options({
              experience,
              equipment: equipmentPresets[preset],
              sessionMinutes,
              timesPerWeek,
            })
            const { source } = generatePlan(answers, { ...context, seed })
            const label = `${experience} ${preset} ${sessionMinutes} ${timesPerWeek}x #${seed}`
            cases.push({ days: weekOf(source), answers, label })
          }
        }
      }
    }
  }
}

function everyWeek(check: (days: Day[], answers: GeneratorOptions, label: string) => void) {
  for (const { days, answers, label } of cases) {
    check(days, answers, label)
  }
}

describe('a general fitness week', () => {
  beforeAll(buildWeeks, 60_000)

  it('has cardio and power, and keeps legs, push and pull within the time', () => {
    everyWeek((days, answers, label) => {
      expect(days.some(hasCardio), `${label}: cardio`).toBe(true)
      // A single short day has no room for everything.
      if (days.length > 1 || answers.sessionMinutes > 30) {
        expect(days.some(opensFast), `${label}: power`).toBe(true)
      }
      expect(new Set(days.flatMap((day) => [...regions(day)])).size, `${label}: regions`).toBe(3)
      for (const day of days) {
        expect(seconds(day), `${label}: ${day.name}`).toBeLessThanOrEqual(
          sessionBudgetSeconds(answers.sessionMinutes),
        )
        if (day.name.includes('full-body')) {
          expect(regions(day).size, `${label}: ${day.name}`).toBe(3)
        }
      }
    })
  })

  it('opens at most two days fast, never back to back, and leaves one without', () => {
    everyWeek((days, _, label) => {
      const fast = days.filter(opensFast)
      expect(fast.length, label).toBeLessThanOrEqual(Math.min(2, Math.max(1, days.length - 1)))
      const [first, second] = fast
      if (first && second) {
        expect(weekdayGap(first.weekday, second.weekday), label).toBeGreaterThan(1)
      }
    })
  })

  it('has the promised easy cardio on the days without power', () => {
    everyWeek((days, { sessionMinutes }, label) => {
      for (const day of days) {
        if (opensFast(day) || hasIntervals(day) || day.name.endsWith('.mobility')) {
          continue
        }
        const steady = day.blocks.find(isSteady)
        expect(steady?.kind === 'sets' && steady.seconds, `${label}: ${day.name}`).toBe(
          fitnessCardioSeconds(sessionMinutes),
        )
      }
    })
  })

  it('closes one upper-body day with intervals, from intermediate, three days and 45 minutes', () => {
    everyWeek((days, { experience, sessionMinutes }, label) => {
      const hard = days.filter(hasIntervals)
      const due = experience !== 'beginner' && days.length >= 3 && sessionMinutes >= 45
      expect(hard.length, label).toBe(due ? 1 : 0)
      for (const day of hard) {
        expect(opensFast(day), label).toBe(false)
        expect(day.name, label).toMatch(/push|pull|upper/)
      }
    })
  })

  it('goes for the longer efforts when they fit', () => {
    const work = (sessionMinutes: number) =>
      week({ sessionMinutes }).flatMap(({ blocks }) =>
        blocks.flatMap((block) => (block.kind === 'interval' ? [block.workSeconds] : [])),
      )
    expect(work(45)).toEqual([30])
    expect(work(60)).toEqual([120])
  })

  it('gives less cardio to whoever does it elsewhere', () => {
    const minutes = (otherCardio: GeneratorOptions['otherCardio']) =>
      week({ otherCardio, sessionMinutes: 60 }).flatMap(({ blocks }) =>
        blocks.flatMap((block) =>
          block.kind === 'interval'
            ? ['hard']
            : isSteady(block) && 'seconds' in block
              ? ['easy']
              : [],
        ),
      )
    expect(minutes(undefined)).toContain('hard')
    expect(minutes('little')).toEqual(minutes(undefined))
    expect(minutes('some')).not.toContain('hard')
    expect(minutes('some')).toContain('easy')
    expect(minutes('plenty')).toEqual([])
  })

  it('has cardio with any sore area, no jumps for sore knees, and no hard walking', () => {
    for (const area of easeOnAreaIds) {
      for (const preset of equipmentPresetIds) {
        for (const seed of [1, 2, 3, 4]) {
          const answers = { easeOn: [area], equipment: equipmentPresets[preset] }
          const days = week(answers, { seed })
          expect(days.some(hasCardio), `${area} ${preset}`).toBe(true)
          for (const block of days.flatMap(({ blocks }) => blocks)) {
            if (block.kind === 'interval') {
              expect(block.exercise).not.toBe('walking')
            }
          }
          if (area === 'knees' || area === 'jumping') {
            expect(
              days.flatMap(({ blocks }) => blocks.flatMap(blockExerciseIds)).some(isJump),
            ).toBe(false)
          }
        }
      }
    }
  })

  it('trains two different things on its two fast days', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const fast = week({ timesPerWeek: 4 }, { seed })
        .filter(opensFast)
        .map(({ blocks }) =>
          blocks
            .flatMap((block) => (block.kind === 'sets' ? [block.exercise] : []))
            .find((id) => isJump(id) || id in agilityDoses || groundedPowerIds.includes(id)),
        )
      expect(fast).toHaveLength(2)
      expect(new Set(fast).size, `#${seed}`).toBe(2)
    }
  })

  it('says what it opens and ends with', () => {
    const days = week({ sessionMinutes: 60 })
    for (const { description = '', ...day } of days) {
      expect(/descriptions\.(power|jumps|agility)/.test(description)).toBe(opensFast(day))
      expect(description.includes('closingIntervals')).toBe(hasIntervals(day))
      expect(description.includes('descriptions.easyCardio')).toBe(
        !hasIntervals(day) && hasCardio(day),
      )
    }
  })

  it('takes a ready-made plan only when it has cardio, or the user has plenty', () => {
    const answers = options({ experience: 'beginner' })
    const readyMade = (overrides: Partial<GeneratorOptions>) =>
      generatePlan({ ...answers, ...overrides }, { ...context, useLibrary: true }).notes.some(
        ({ code }) => code === 'library-plan',
      )
    expect(readyMade({})).toBe(false)
    expect(readyMade({ otherCardio: 'plenty' })).toBe(true)
    expect(readyMade({ goal: 'strength' })).toBe(true)
  })

  it('offers "Strong and fast" to the right answers only', () => {
    const answers = options({
      experience: 'intermediate',
      timesPerWeek: 3,
      sessionMinutes: 45,
      equipment: [...equipmentPresets['full-gym']],
    })
    const offered = (
      overrides: Partial<GeneratorOptions> = {},
      extra: Partial<GeneratorContext> = {},
    ) =>
      generatePlan(
        { ...answers, ...overrides },
        { ...context, ...extra, useLibrary: true },
      ).source.days.some((day) => 'library' in day && day.library === 'strength-and-jumps')

    expect(offered()).toBe(true)
    expect(offered({ otherCardio: 'little' })).toBe(true)
    expect(offered({ sessionMinutes: 60 })).toBe(true)

    expect(offered({ sessionMinutes: 30 })).toBe(false)
    expect(offered({ timesPerWeek: 4 })).toBe(false)
    expect(offered({ experience: 'beginner' })).toBe(false)
    expect(offered({ goal: 'strength' })).toBe(false)
    expect(offered({ equipment: [...equipmentPresets.home] })).toBe(false)
    // Its hard efforts and its jumps are not for everyone.
    expect(offered({ otherCardio: 'some' })).toBe(false)
    expect(offered({ otherCardio: 'plenty' })).toBe(false)
    expect(offered({ easeOn: ['jumping'] })).toBe(false)
    expect(offered({ easeOn: ['knees'] })).toBe(false)
    expect(offered({}, { age: 70 })).toBe(false)
  })

  it('leaves the other goals and the 20-minute sessions alone', () => {
    const days = [{ weekday: 1, item: 'full-body-a' }]
    expect(fitnessWeek(days, options({ goal: 'muscle' }), context).size).toBe(0)
    expect(fitnessWeek(days, options({ sessionMinutes: 20 }), context).size).toBe(0)
    expect(fitnessWeek(days, options(), context).size).toBe(1)
  })
})
