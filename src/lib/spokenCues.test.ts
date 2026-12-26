import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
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
  startBlock,
  startTimedRound,
  startWorkout,
  toggleSet,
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

function started(blocks: RoutineBlock[]) {
  return startWorkout(
    createActiveWorkout({
      id: 'r',
      name: 'R',
      description: '',
      blocks,
      libraryId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }),
    T,
  )
}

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
    const workout = startTimedRound(started([block]), at(0))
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
