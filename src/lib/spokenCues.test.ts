import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createLadderBlock,
  createSetsBlock,
} from './blocks'
import { catalogExerciseRef, createExercise, type ActiveWorkout } from './routines'
import type { RoutineBlock } from './routines'
import { setSoundEnabled } from './sounds'
import { setVoiceEnabled } from './voice'
import {
  advance,
  createActiveWorkout,
  doLater,
  doNow,
  laterMove,
  pause,
  resume,
  startBlock,
  startHold,
  startTimedRound,
  startWorkout,
  toggleSet,
  undoDoLater,
} from './workoutClock'
import { playChange, playCountdown } from './workoutCues'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

const exercise = (id: string, seconds: number | null = null, perSide = false) => ({
  ...createExercise({ id: `${id}-ex`, ref: catalogExerciseRef(id) }),
  perSide,
  target:
    seconds === null
      ? { metric: 'reps' as const, value: 5, weightKg: null }
      : { metric: 'time' as const, value: seconds, weightKg: null },
})

const timedSets = (id: string, sets: number, restSeconds = 0) =>
  createSetsBlock({
    id,
    exercise: exercise(id),
    sets,
    setDurationSeconds: 40,
    restSeconds,
  })

function unstarted(blocks: RoutineBlock[]) {
  return {
    ...createActiveWorkout({
      id: 'r',
      name: 'R',
      description: '',
      blocks,
      libraryRoutineId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }),
    readySeconds: 0,
  }
}

const started = (blocks: RoutineBlock[]) => startWorkout(unstarted(blocks), T)

let spoken: string[]

beforeEach(async () => {
  vi.useFakeTimers()
  await i18n.changeLanguage('en')
  spoken = []
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(public text: string) {}
    },
  )
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [
      { lang: 'en-US', localService: true, default: true },
      { lang: 'eu-ES', localService: false, default: false },
    ],
    speak: (utterance: { text: string }) => spoken.push(utterance.text),
    cancel: () => {},
  })
  setVoiceEnabled(true)
})

afterEach(async () => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  await i18n.changeLanguage('en')
})

/** Runs a workout second by second and lists what was said, with when it was due. */
function transcript(workout: ActiveWorkout, seconds: number): string[] {
  const said: string[] = []
  let current = workout
  for (let second = 0; second <= seconds; second += 1) {
    const { workout: after, events } = advance(current, at(second), true)
    playChange({ before: current, after, events, now: at(second), byUser: false })
    current = after
    playCountdown(current, at(second))
    vi.runAllTimers()
    said.push(...spoken.splice(0).map((text) => `${second} ${text}`))
  }
  return said
}

describe('the voice', () => {
  describe('when the workout starts', () => {
    const say = (block: RoutineBlock, start: (workout: ActiveWorkout) => ActiveWorkout) => {
      const before = unstarted([block])
      playChange({ before, after: start(before), events: [], now: at(0), byUser: true })
      return spoken.splice(0)
    }
    const press = (workout: ActiveWorkout) => startWorkout(workout, at(0))
    const reps = createSetsBlock({
      id: 's',
      exercise: exercise('push-up'),
      sets: 3,
      restSeconds: 60,
    })

    it('names the first exercise at once, inside the tap', () => {
      expect(say(reps, press)).toEqual(['First: Push-up, 5 reps, set 1 of 3'])
    })

    it('says to get ready when a countdown leads in', () => {
      const block = createSetsBlock({
        id: 's',
        exercise: exercise('plank', 30),
        sets: 3,
        setDurationSeconds: 30,
      })
      expect(
        say(block, (workout) => startTimedRound({ ...workout, readySeconds: 10 }, at(0))),
      ).toEqual(['First: Plank, set 1 of 3. Get ready'])
    })

    it('names the exercise of a hold or a clock that runs at once', () => {
      const hold = createSetsBlock({ id: 's', exercise: exercise('plank', 30), sets: 2 })
      expect(say(hold, (workout) => startHold(workout, at(0), 'plank-ex', 0))).toEqual([
        'First: Plank, set 1 of 2',
      ])
      const amrap = createAmrapBlock({ id: 'm', exercises: [exercise('push-up')] })
      expect(say(amrap, (workout) => startBlock(workout, at(0), 'm'))).toEqual([
        'First: Push-up, 5 reps',
      ])
    })

    it('asks for Start when the first block still waits for it', () => {
      expect(say(timedSets('push-up', 3), press)).toEqual([
        'First: Push-up, 5 reps, set 1 of 3. Press Start when you are ready',
      ])
    })

    it('names the exercise a long list opens with', () => {
      const exercises = ['push-up', 'plank', 'back-squat', 'reverse-lunge'].map((id) =>
        exercise(id),
      )
      const block = createForTimeBlock({ id: 'f', exercises })
      expect(say(block, (workout) => startBlock(workout, at(0), 'f'))).toEqual([
        `First: ${i18n.t('workout.forTime')}, Push-up, 5 reps`,
      ])
    })

    it('says what comes after a first set ticked without pressing Start', () => {
      expect(say(reps, (workout) => toggleSet(workout, at(0), 'push-up-ex', 0))).toEqual([
        'Rest. Next: Push-up, 5 reps, set 2 of 3',
      ])
    })
  })

  describe('when the user moves a block or resumes', () => {
    const say = (before: ActiveWorkout, after: ActiveWorkout, second: number) => {
      playChange({ before, after, events: [], now: at(second), byUser: true })
      vi.runAllTimers()
      return spoken.splice(0)
    }
    const reps = createSetsBlock({
      id: 'a',
      exercise: exercise('push-up'),
      sets: 3,
      restSeconds: 60,
    })
    const holds = createSetsBlock({ id: 'b', exercise: exercise('plank', 30), sets: 2 })

    it('names the exercise that Do later, its undo and Do now bring up', () => {
      const before = started([reps, holds])
      const later = doLater(before, at(5))
      const plank = 'Next: Plank, set 1 of 2. Press Start when you are ready'
      expect(say(before, later, 5)).toEqual([plank])

      const move = laterMove(before, at(5))
      expect(move).not.toBeNull()
      if (move) {
        expect(say(later, undoDoLater(later, move), 6)).toEqual([
          'Next: Push-up, 5 reps, set 1 of 3',
        ])
      }
      expect(say(before, doNow(before, at(5), 'b'), 5)).toEqual([plank])
    })

    it('says nothing about a move before the start or over a pause', () => {
      const setup = unstarted([reps, holds])
      expect(say(setup, doLater(setup, at(5)), 5)).toEqual([])
      const paused = pause(started([reps, holds]), at(3))
      expect(say(paused, doLater(paused, at(5)), 5)).toEqual([])
    })

    const resumeAfter = (workout: ActiveWorkout) => {
      const paused = pause(workout, at(10))
      return say(paused, resume(paused, at(100)), 100)
    }

    it('reminds of the exercise, the rest or the Start it resumes', () => {
      expect(resumeAfter(started([reps]))).toEqual(['Push-up, 5 reps, set 1 of 3'])
      expect(resumeAfter(toggleSet(started([reps]), at(5), 'push-up-ex', 0))).toEqual([
        'Rest. Next: Push-up, 5 reps, set 2 of 3',
      ])
      expect(resumeAfter(startHold(started([holds]), at(5), 'plank-ex', 0))).toEqual([
        'Plank, set 1 of 2',
      ])
      expect(resumeAfter(started([holds]))).toEqual([
        'Plank, set 1 of 2. Press Start when you are ready',
      ])
    })

    it('says nothing when the workout is paused', () => {
      const before = started([reps])
      expect(say(before, pause(before, at(5)), 5)).toEqual([])
    })
  })

  it('numbers sets that follow each other, and says what comes next when Start is needed', () => {
    const workout = startTimedRound(
      started([timedSets('push-up', 3), timedSets('back-squat', 2)]),
      at(0),
    )
    expect(transcript(workout, 125)).toEqual([
      '30 Ten seconds',
      '40 set 2 of 3',
      '70 Ten seconds',
      '80 last set',
      expect.stringMatching(
        /^120 Next: .*squat.*, 5 reps, set 1 of 2\. Press Start when you are ready$/i,
      ),
    ])
  })

  it('says what comes next when the rest begins, and leaves the start to the beep', () => {
    const workout = startTimedRound(started([timedSets('push-up', 2, 30)]), at(0))
    expect(transcript(workout, 115)).toEqual([
      expect.stringMatching(/^40 Rest\. Next: Push-up, 5 reps, last set$/i),
      '60 Ten seconds',
      '110 Workout complete',
    ])
  })

  it('names the next station as the change begins, and nothing after the last one', () => {
    const block = createCircuitBlock({
      id: 'c',
      exercises: [exercise('push-up'), exercise('plank', 20)],
      rounds: 1,
      roundDurationSeconds: 75,
      restBetweenExercisesSeconds: 10,
      restBetweenRoundsSeconds: 0,
    })
    const workout = startTimedRound(started([block]), at(0))
    expect(transcript(workout, 80)).toEqual(['20 Next: Plank', '50 Rest', '75 Workout complete'])
  })

  it('says when to switch sides', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: exercise('side-plank', 20, true),
      sets: 1,
      setDurationSeconds: 40,
      restSeconds: 0,
    })
    const workout = startTimedRound({ ...started([block]), readySeconds: 10 }, at(0))
    expect(transcript(workout, 60)).toEqual(['30 Switch sides', '50 Workout complete'])
  })

  it('says reps are per side when one clock covers both, and the side when each has its own set', () => {
    const lunges = (setDurationSeconds: number | null) =>
      started([
        createSetsBlock({
          id: 's',
          exercise: exercise('reverse-lunge', null, true),
          sets: 2,
          setDurationSeconds,
          restSeconds: 30,
        }),
      ])
    expect(transcript(startTimedRound(lunges(40), at(0)), 41)).toEqual([
      expect.stringMatching(/^40 Rest\. Next: .*lunge.*, 5 reps per side, last set$/i),
    ])

    const before = lunges(null)
    const after = toggleSet(before, at(5), 'reverse-lunge-ex', 0)
    playChange({ before, after, events: [], now: at(5), byUser: true })
    vi.runAllTimers()
    expect(spoken).toEqual([expect.stringMatching(/lunge.*, 5 reps, right side, set 1 of 2/i)])
  })

  it('says the reps of each exercise in a list, and the scheme of a ladder', () => {
    const say = (block: RoutineBlock) => {
      const before = started([
        createSetsBlock({ id: 's', exercise: exercise('plank'), sets: 1, restSeconds: 0 }),
        block,
      ])
      const after = toggleSet(before, at(5), 'plank-ex', 0)
      playChange({ before, after, events: [], now: at(5), byUser: true })
      vi.runAllTimers()
      return spoken.splice(0).join(' ')
    }
    const exercises = [exercise('push-up'), exercise('reverse-lunge', null, true)]

    expect(say(createAmrapBlock({ id: 'm', exercises, durationSeconds: 600 }))).toMatch(
      /Push-up, 5 reps; .*lunge.*, 5 reps per side/i,
    )
    expect(say(createLadderBlock({ id: 'l', exercises, scheme: [21, 15, 9] }))).toMatch(
      /Push-up; .*lunge.*, per side, 21, 15, 9 reps/i,
    )
  })

  it('tells where long work is, and the last round of an EMOM', () => {
    const amrap = createAmrapBlock({
      id: 'm',
      exercises: [exercise('push-up')],
      durationSeconds: 600,
    })
    expect(transcript(startBlock(started([amrap]), at(0), 'm'), 601)).toEqual([
      '300 Halfway',
      '540 One minute left',
      '600 Workout complete',
    ])

    const emom = createEmomBlock({
      id: 'e',
      exercises: [exercise('push-up')],
      rounds: 3,
      everySeconds: 30,
    })
    expect(transcript(startBlock(started([emom]), at(0), 'e'), 91)).toEqual([
      '20 Ten seconds',
      '30 round 2 of 3',
      '50 Ten seconds',
      '60 last round',
      '90 Workout complete',
    ])
  })

  it('answers Done with what comes after the rest', () => {
    const before = started([
      createSetsBlock({ id: 's', exercise: exercise('push-up'), sets: 2, restSeconds: 60 }),
    ])
    const after = toggleSet(before, at(5), 'push-up-ex', 0)
    playChange({ before, after, events: [], now: at(5), byUser: true })
    vi.runAllTimers()
    expect(spoken).toEqual([expect.stringMatching(/^Rest\. Next: Push-up, 5 reps, last set$/i)])
  })

  it('is silent when it is off, with the sound off, and in a language the device cannot speak', async () => {
    const run = () => transcript(startTimedRound(started([timedSets('push-up', 2)]), at(0)), 81)

    setVoiceEnabled(false)
    expect(run()).toEqual([])

    setVoiceEnabled(true)
    setSoundEnabled(false)
    expect(run()).toEqual([])

    // The only Basque voice here runs on a server, which would send the exercises away.
    setSoundEnabled(true)
    await i18n.changeLanguage('eu')
    expect(run()).toEqual([])
  })
})
