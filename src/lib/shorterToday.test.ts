import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import {
  clearActiveWorkout,
  getActiveWorkout,
  openWorkout,
  setActiveWorkout,
} from './activeWorkout'
import { amountTop, createBlock, createExercise, createTarget } from './blockHelpers'
import type { Block } from './blockModel'
import { nextSteps } from './nextStep'
import { catalogExerciseRef, type Routine, type WorkoutSession } from './routines'
import { createRun, doLater, editEntry, setLoad, start, toggleEntry } from './runClock'
import type { Run } from './runState'
import { sessionBlocks, timelineOf } from './runTimeline'
import { leftOut, shortenToday, wholeToday } from './shorterToday'
import { routineEstimate } from './timeEstimate'
import { isActiveWorkout } from './validators'
import { buildSession } from './workout'

const NOW = Date.parse('2026-12-30T10:00:00Z')
const TODAY = '2026-12-30'

const sets = (id: string, rounds: number, weightKg: number | null = null): Block =>
  createBlock(
    { kind: 'untilDone', rounds, restBetweenExercises: 0, restBetweenRounds: 120 },
    {
      id: `${id}-block`,
      exercises: [
        createExercise({
          id,
          ref: catalogExerciseRef(id),
          targets: [createTarget({ metric: 'reps', value: 10, weightKg })],
        }),
      ],
    },
  )

const routine: Routine = {
  id: 'full',
  name: 'Full',
  description: '',
  blocks: [
    sets('back-squat', 4, 60),
    sets('bench-press', 4, 50),
    sets('seated-cable-row', 4, 40),
    sets('biceps-curl', 3, 10),
    sets('plank', 3),
  ],
  libraryRoutineId: null,
  readySeconds: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const open = (blocks = routine.blocks) => createRun({ ...routine, blocks }, { readySeconds: 10 })

function shorter(run: Run): Run {
  const next = shortenToday(run, NOW, TODAY)
  if (!next) {
    throw new Error('Not shorter')
  }
  return next
}

const weightsOf = (run: Run, id: string) => run.entries[id]?.map(({ weightKg }) => weightKg)

/** Every set done as asked, and the session it leaves. */
function finished(run: Run): WorkoutSession {
  let done = start(run, NOW)
  for (const [id, entries] of Object.entries(run.entries)) {
    entries.forEach((_, index) => {
      done = toggleEntry(done, NOW, id, index)
    })
  }
  return buildSession({ run: done, now: NOW + 60_000, language: 'en' })
}

afterEach(() => {
  clearActiveWorkout()
  vi.useRealTimers()
})

describe('shorter today', () => {
  it('fits every library routine, says what it took out, and gives it back', () => {
    let count = 0
    for (const definition of defaultRoutines) {
      const run = open(createRoutineFromDefault(definition, 'en').blocks)
      let next = shortenToday(run, NOW, TODAY)
      for (let press = 0; next && press < 3; press += 1) {
        count += 1
        expect(isActiveWorkout(JSON.parse(JSON.stringify(next))), definition.id).toBe(true)
        expect(timelineOf(next).some(({ id }) => id === next?.position?.segmentId)).toBe(true)
        expect(
          routineEstimate(run.routine.blocks) - routineEstimate(next.routine.blocks),
        ).toBeGreaterThanOrEqual(180)
        expect(Object.values(leftOut(next)).flat().length, definition.id).toBeGreaterThan(0)

        const whole = wholeToday(next, NOW)
        expect(whole.shortened).toBeUndefined()
        expect(sessionBlocks(whole)).toEqual(sessionBlocks(run))
        expect(whole.entries).toEqual(run.entries)
        next = shortenToday(next, NOW, TODAY)
      }
    }
    expect(count).toBeGreaterThan(50)
  })

  it('says what went and what has fewer sets', () => {
    const run = shorter(open())
    const out = leftOut(run)
    expect(out.exercises).toEqual([catalogExerciseRef('plank')])
    expect(out.sets.length).toBeGreaterThan(0)
    expect(out.rounds).toEqual([])
    expect(out.time).toEqual([])
  })

  it('keeps the weights picked before and after, also for what comes back', () => {
    const before = setLoad(open(), 'back-squat', 0, 70)
    // The main lifts are the last to lose sets.
    const short = shorter(shorter(shorter(before)))
    const rounds = weightsOf(short, 'back-squat')?.length ?? 0
    expect(rounds).toBeLessThan(4)
    expect(weightsOf(short, 'back-squat')).toEqual(Array(rounds).fill(70))
    // No rounds appear in the prescription because of a weight per round.
    expect(sessionBlocks(short)[0]?.exercises[0]?.targets.length).toBeLessThanOrEqual(rounds)

    const whole = wholeToday(setLoad(short, 'back-squat', 0, 80), NOW)
    expect(weightsOf(whole, 'back-squat')).toEqual([80, 80, 80, 80])
    expect(weightsOf(whole, 'bench-press')).toEqual([50, 50, 50, 50])
  })

  it('keeps the reps and the order that the user set', () => {
    const moved = doLater(editEntry(open(), 'bench-press', 0, { value: 12 }), NOW)
    const run = shorter(moved)
    expect(run.entries['bench-press']?.[0]?.value).toBe(12)
    expect(run.blockOrder.at(-1)).toBe('back-squat-block')
    expect(run.position?.segmentId).toContain('bench-press')
    expect(wholeToday(run, NOW).blockOrder.filter((id) => id !== 'plank-block')).toEqual(
      moved.blockOrder.filter((id) => id !== 'plank-block'),
    )
  })

  it('does nothing once the workout has started', () => {
    expect(shortenToday(start(open(), NOW), NOW, TODAY)).toBeNull()
  })
})

describe('opening it again', () => {
  function openShorter(): Run {
    vi.useFakeTimers({ now: NOW })
    const run = openWorkout(routine.id, routine)
    if (!run) {
      throw new Error('Nothing opened')
    }
    const next = shorter(run)
    setActiveWorkout(next)
    return next
  }

  it('stays shorter that day, and follows an edited routine', () => {
    const run = openShorter()
    expect(openWorkout(routine.id, routine)).toBe(run)

    const edited = {
      ...routine,
      blocks: routine.blocks.slice(0, 2),
      updatedAt: '2026-12-30T11:00:00.000Z',
    }
    expect(openWorkout(routine.id, edited)?.routine.blocks).toEqual(edited.blocks)
  })

  it('is whole again on another day, unless it has started', () => {
    openShorter()
    vi.setSystemTime(NOW + 24 * 3600_000)
    expect(openWorkout(routine.id, routine)?.routine.blocks).toEqual(routine.blocks)
    expect(getActiveWorkout()?.shortened).toBeUndefined()

    vi.setSystemTime(NOW)
    const run = start(shorter(open()), NOW)
    setActiveWorkout(run)
    vi.setSystemTime(NOW + 24 * 3600_000)
    expect(openWorkout(routine.id, routine)).toEqual(run)
  })
})

describe('the next load', () => {
  const steps = (sessions: WorkoutSession[]) =>
    nextSteps(routine, sessions, {
      logged: [],
      language: 'en',
      unit: 'kg',
      now: new Date(NOW + 3 * 24 * 3600_000),
    })

  it('takes nothing left out for a missed set', () => {
    expect(steps([finished(open())])['back-squat']?.kind).toBe('load')

    const run = shorter(shorter(open()))
    const session = finished(run)
    expect(session.routineId).toBe(routine.id)
    const cut = routine.blocks.filter(
      ({ id, exercises }) =>
        run.routine.blocks.some((block) => block.id === id) &&
        (run.entries[exercises[0]?.id ?? '']?.length ?? 0) <
          (open().entries[exercises[0]?.id ?? '']?.length ?? 0),
    )
    expect(cut.length).toBeGreaterThan(0)
    for (const { exercises } of cut) {
      expect(amountTop(exercises[0]?.targets[0]?.value ?? null)).toBe(10)
      expect(steps([session])[exercises[0]?.id ?? '']).toBeUndefined()
    }
    expect(
      Object.values(steps([session, session, session])).map(({ reason }) => reason),
    ).not.toContain('missedAgain')
  })
})
