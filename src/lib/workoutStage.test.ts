import { describe, expect, it } from 'vitest'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createIntervalBlock,
  createSetsBlock,
} from './blocks'
import {
  catalogExerciseRef,
  createExercise,
  customExerciseRef,
  type ActiveWorkout,
  type Metric,
  type Routine,
  type RoutineBlock,
} from './routines'
import { buildSteps, isStepDone } from './workout'
import { trainingStatus } from './trainingStatus'
import {
  advance,
  completeRound,
  blockSeconds,
  createActiveWorkout,
  sessionRoutine,
  startBlock,
  startHold,
  startTimedRound,
  startWorkout,
  toggleSet,
} from './workoutClock'
import { blockOfStep, hasFigures, timedRoundOf, workoutStage } from './workoutStage'

const T0 = 1_000_000

const exercise = (id: string, catalogId: string, metric: Metric, value: number, perSide = false) =>
  createExercise({
    id,
    ref: catalogExerciseRef(catalogId),
    target: { metric, value, weightKg: null },
    perSide,
  })

function open(blocks: RoutineBlock[]): ActiveWorkout {
  const routine: Routine = {
    id: 'r',
    name: 'Routine',
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  return startWorkout({ ...createActiveWorkout(routine), readySeconds: 0 }, T0)
}

/** The stage as the page works it out, `seconds` after the workout opened. */
function stageAt(workout: ActiveWorkout, seconds: number) {
  const now = T0 + seconds * 1000
  const current = advance(workout, now, true).workout
  const routine = sessionRoutine(current)
  const steps = buildSteps(routine, (key) => key, 'en')
  const left = steps.filter(
    (step) => !isStepDone(step, current.entries, (id) => blockSeconds(current, id, now)),
  )
  const currentStep = left[0]
  const block = currentStep ? blockOfStep(routine, currentStep) : null
  const round = currentStep ? timedRoundOf(block, currentStep) : null
  // Past the exercises that share the round.
  const nextStep = left.find(
    (step) => step !== currentStep && !(round && blockOfStep(routine, step) === block),
  )
  return workoutStage({
    workout: current,
    routine,
    steps,
    currentStep,
    nextStep,
    language: 'en',
    now,
  })
}

const figures = (stage: ReturnType<typeof stageAt>) => stage.items.map((item) => item.catalogId)

describe('workoutStage', () => {
  const squats = createSetsBlock({
    id: 'sets',
    exercise: exercise('squat', 'back-squat', 'reps', 5),
    sets: 2,
    restSeconds: 60,
  })
  const rows = createSetsBlock({
    id: 'rows',
    exercise: exercise('row', 'barbell-row', 'reps', 8),
    sets: 1,
    restSeconds: 60,
  })

  it('shows the exercise of the set, with no clock while the user counts', () => {
    const stage = stageAt(open([squats]), 1)
    expect(stage).toMatchObject({ state: 'now', clock: null, round: { number: 1, total: 2 } })
    expect(figures(stage)).toEqual(['back-squat'])
  })

  it('shows what comes next while resting, also when it is another exercise', () => {
    let workout = toggleSet(open([squats, rows]), T0, 'squat', 0)
    expect(stageAt(workout, 10)).toMatchObject({
      state: 'next',
      clock: { kind: 'rest', seconds: 50, running: true },
      round: { number: 2, total: 2 },
    })

    workout = toggleSet(workout, T0 + 20_000, 'squat', 1)
    expect(figures(stageAt(workout, 30))).toEqual(['barbell-row'])
  })

  it('follows a hold started out of turn', () => {
    const plank = createSetsBlock({
      id: 'holds',
      exercise: exercise('plank', 'side-plank', 'time', 30, true),
      sets: 1,
    })
    const stage = stageAt(startHold(open([squats, plank]), T0, 'plank', 1), 10)
    expect(figures(stage)).toEqual(['side-plank'])
    expect(stage).toMatchObject({ state: 'now', side: 'right', clock: { seconds: 20 } })
  })

  it('goes with the clock through a called-out circuit: work, change, and the rest at the end', () => {
    const circuit = createCircuitBlock({
      id: 'circuit',
      exercises: [
        exercise('a', 'plank', 'time', 30),
        exercise('b', 'side-plank', 'time', 20, true),
      ],
      rounds: 1,
      restBetweenExercisesSeconds: 10,
      restBetweenRoundsSeconds: 0,
      roundDurationSeconds: 100,
    })
    const waiting = open([circuit, rows])
    expect(stageAt(waiting, 5)).toMatchObject({
      state: 'now',
      clock: { seconds: 100, running: false },
    })

    const started = startTimedRound(waiting, T0)
    // A short round leads in with a countdown.
    const lead = started.activity?.kind === 'ready' ? started.activity.seconds : 0
    expect(figures(stageAt(started, lead + 10))).toEqual(['plank'])

    const change = stageAt(started, lead + 35)
    expect(change).toMatchObject({ state: 'next', clock: { kind: 'getReady', seconds: 5 } })
    expect(figures(change)).toEqual(['side-plank'])

    expect(stageAt(started, lead + 45)).toMatchObject({ state: 'now', side: 'left' })
    expect(stageAt(started, lead + 65)).toMatchObject({ state: 'now', side: 'right' })

    const after = stageAt(started, lead + 85)
    expect(after).toMatchObject({ state: 'next', clock: { kind: 'rest', seconds: 15 } })
    expect(figures(after)).toEqual(['barbell-row'])
  })

  it('shows the whole list when the user picks the pace', () => {
    const amrap = createAmrapBlock({
      id: 'amrap',
      exercises: [exercise('a', 'burpee', 'reps', 5), exercise('b', 'air-squat', 'reps', 15)],
      durationSeconds: 300,
    })
    const stage = stageAt(startBlock(open([amrap]), T0, 'amrap'), 60)
    expect(figures(stage)).toEqual(['burpee', 'air-squat'])
    expect(stage.clock).toEqual({ kind: 'remaining', seconds: 240, running: true })
  })

  it('counts the minute of an EMOM, not the whole block', () => {
    const emom = createEmomBlock({
      id: 'emom',
      exercises: [exercise('a', 'kettlebell-swing', 'reps', 15)],
      rounds: 4,
      everySeconds: 60,
    })
    expect(stageAt(startBlock(open([emom]), T0, 'emom'), 75)).toMatchObject({
      round: { number: 2, total: 4 },
      clock: { kind: 'remaining', seconds: 45 },
    })
  })

  it('finds the figure of an interval by its link or by its name', () => {
    const interval = (name: string, catalogId?: string) =>
      figures(stageAt(open([createIntervalBlock({ id: 'i', name, catalogId })]), 1))

    expect(interval('Squats', 'air-squat')).toEqual(['air-squat'])
    expect(interval('Jump rope')).toEqual(['jump-rope'])
    expect(interval('Hard minute')).toEqual([null])
  })

  it('knows when there is nothing to show', () => {
    const custom = createSetsBlock({
      exercise: createExercise({ id: 'x', ref: customExerciseRef('My lift') }),
    })
    expect(hasFigures(stageAt(open([custom]), 1))).toBe(false)
    expect(hasFigures(stageAt(open([squats]), 1))).toBe(true)

    const done = stageAt(toggleSet(open([rows]), T0, 'row', 0), 1)
    expect(done).toMatchObject({ state: 'done', items: [], clock: null })
    expect(hasFigures(done)).toBe(false)
  })
})

describe('the rest after Done in a timed window', () => {
  const window2 = createSetsBlock({
    id: 'win',
    exercise: exercise('squat', 'back-squat', 'reps', 10),
    sets: 3,
    restSeconds: 0,
    setDurationSeconds: 120,
  })

  it('shows the coming set with rest colors and what is left of the window', () => {
    const running = startTimedRound(open([window2]), T0)
    expect(stageAt(running, 30)).toMatchObject({ state: 'now', clock: { kind: 'remaining' } })

    const logged = completeRound(running, T0 + 30_000)
    expect(stageAt(logged, 40)).toMatchObject({
      state: 'next',
      round: { number: 2, total: 3 },
      clock: { kind: 'rest', seconds: 80, running: true },
    })
    // The window ends and the next set is under way, on time.
    expect(stageAt(logged, 125)).toMatchObject({
      state: 'now',
      round: { number: 2, total: 3 },
      clock: { kind: 'remaining', seconds: 115 },
    })
  })

  it('tells the training bar that it rests, and what is next', () => {
    const logged = completeRound(startTimedRound(open([window2]), T0), T0 + 30_000)
    const now = T0 + 40_000
    const routine = sessionRoutine(logged)
    const steps = buildSteps(routine, (key) => key, 'en')
    const status = (workout: ActiveWorkout) =>
      trainingStatus(workout, routine, steps, now, (key) => key, 'en')

    expect(status(logged)).toMatchObject({ main: 'workout.rest 1:20' })
    expect(status(logged).detail).toContain('workout.next')
    expect(status(startTimedRound(open([window2]), T0)).main).not.toContain('workout.rest')
  })
})
