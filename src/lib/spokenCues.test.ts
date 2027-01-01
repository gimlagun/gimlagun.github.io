import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { catalogExerciseRef } from './routines'
import {
  advance,
  createRun,
  doLater,
  doNow,
  finishWork,
  laterMove,
  pause,
  resume,
  start,
  undoDoLater,
} from './runClock'
import type { Run } from './runState'
import { cueForRunChange } from './runCues'
import { setSoundEnabled } from './sounds'
import { speechForChange } from './spokenCues'
import { setVoiceEnabled } from './voice'
import { playChange, playCountdown } from './workoutRun'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

const ex = (
  id: string,
  options: {
    sides?: Sides
    metric?: Target['metric']
    value?: Target['value']
    targets?: Target[]
    note?: string
  } = {},
): Exercise =>
  createExercise({
    id: `${id}-ex`,
    ref: catalogExerciseRef(id),
    sides: options.sides ?? 'together',
    note: options.note ?? '',
    targets: options.targets ?? [
      createTarget({
        metric: options.metric ?? 'reps',
        value: options.value === undefined ? 5 : options.value,
      }),
    ],
  })

const blk = (id: string, format: Format, exercises: Exercise[]): Block =>
  createBlock(format, { id, exercises })

const sets = (rounds: number, rest = 60): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: rest,
})
const timed = (rounds: number, workSeconds: number, restSeconds = 0): Format => ({
  kind: 'timed',
  rounds,
  workSeconds,
  restSeconds,
  restBetweenRounds: null,
})
const every = (rounds: number, seconds: number): Format => ({
  kind: 'every',
  rounds,
  seconds,
  per: 'round',
  restBetweenRounds: 0,
})

const make = (blocks: Block[], ready = 0): Run =>
  createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: ready },
  )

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
      { lang: 'es-ES', localService: true, default: false },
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
function transcript(run: Run, seconds: number): string[] {
  const said: string[] = []
  let current = run
  for (let second = 0; second <= seconds; second += 1) {
    const { run: after, events } = advance(current, at(second), true)
    playChange({ before: current, after, events, now: at(second), byUser: false })
    current = after
    playCountdown(current, at(second))
    vi.runAllTimers()
    said.push(...spoken.splice(0).map((text) => `${second} ${text}`))
  }
  return said
}

/** What the voice says for a change made by the user. */
function said(before: Run, after: Run, now = at(0)): string[] {
  playChange({ before, after, events: [], now, byUser: true })
  vi.runAllTimers()
  return spoken.splice(0)
}

/** The recorded clips for a change made by the user. */
function clips(before: Run, after: Run, now = at(0)): string[] | undefined {
  const change = { before, after, events: [], now, byUser: true }
  return speechForChange(change, cueForRunChange(change), i18n.t, 'eu')?.clips
}

describe('the recorded clips', () => {
  const begin = (...blocks: Block[]) => {
    const before = make(blocks)
    return clips(before, start(before, at(0)))
  }
  const own = (name: string): Exercise => ({
    ...ex('push-up'),
    ref: { source: 'custom', name, description: '' },
  })

  it('follow the text piece by piece', () => {
    const range = ex('push-up', { value: { min: 8, max: 12 } })
    expect(begin(blk('s', sets(3), [range]))).toEqual([
      'say-first',
      'ex-push-up',
      'range-8-12',
      'set-1-of-3',
    ])

    const run = start(make([blk('a', sets(2, 20), [ex('push-up')])]), at(0))
    expect(clips(run, finishWork(run, at(0)))).toEqual([
      'say-rest',
      'say-next',
      'ex-push-up',
      'reps-5',
      'say-last-set',
    ])
  })

  it('call a long list by its kind', () => {
    const list = [ex('push-up'), ex('burpee'), ex('pull-up'), ex('plank')]
    expect(begin(blk('e', every(1, 60), list))).toEqual([
      'say-first',
      'say-kind-emom',
      'ex-push-up',
      'reps-5',
    ])
  })

  it('never name an exercise of the user, nor call it next when it is not', () => {
    expect(begin(blk('s', sets(3), [own('Aitonaren flexioa')]))).toEqual([
      'say-first',
      'reps-5',
      'set-1-of-3',
    ])

    const run = start(make([blk('a', sets(2, 20), [own('Aitonaren flexioa')])]), at(0))
    expect(clips(run, finishWork(run, at(0)))).toEqual([
      'say-rest',
      'say-next-exercise',
      'reps-5',
      'say-last-set',
    ])
    const paused = pause(run, at(5))
    expect(clips(paused, resume(paused, at(9)), at(9))).toEqual(['reps-5', 'set-1-of-2'])
  })
})

describe('the voice', () => {
  describe('when the workout starts', () => {
    const reps = blk('s', sets(3), [ex('push-up')])

    it('names the first exercise at once, with its set', () => {
      const before = make([reps])
      expect(said(before, start(before, at(0)))).toEqual(['First: Push-up, 5 reps, set 1 of 3'])
    })

    it('says to get ready when a countdown leads in', () => {
      const before = make(
        [blk('t', timed(1, 20), [ex('plank', { metric: 'time', value: 20 })])],
        10,
      )
      expect(said(before, start(before, at(0)))).toEqual(['First: Plank. Get ready'])
    })

    it('asks for Start when the first block still waits for it', () => {
      // With nothing to prepare, a clock begins at once: it is a setup that waits.
      const block = blk('t', timed(2, 30), [ex('burpee', { value: null })])
      const before = make([block], 0)
      expect(said(before, start(before, at(0)))).toEqual([
        'First: Burpee, as many as you can, set 1 of 2',
      ])
    })

    it('says a range, a limit open to the top and an effort as they are asked', () => {
      const range = make([blk('s', sets(1), [ex('push-up', { value: { min: 8, max: 12 } })])])
      expect(said(range, start(range, at(0)))).toEqual(['First: Push-up, 8 to 12 reps'])
      const more = make([blk('s', sets(1), [ex('push-up', { value: { min: 5, max: null } })])])
      expect(said(more, start(more, at(0)))).toEqual(['First: Push-up, 5 or more reps'])
    })

    it('leaves the note to the screen, and asks for a hold for as long as possible', () => {
      const note = make([blk('s', sets(1), [ex('push-up', { note: '3 s down' })])])
      expect(said(note, start(note, at(0)))).toEqual(['First: Push-up, 5 reps'])
      const open = make([blk('s', sets(1), [ex('plank', { metric: 'time', value: null })])], 0)
      expect(said(open, start(open, at(0)))[0]).toContain('as long as you can')
    })

    it('names the exercises of a window and calls a long list by its kind', () => {
      const window = make([blk('e', every(2, 60), [ex('push-up'), ex('burpee')])])
      expect(said(window, start(window, at(0)))).toEqual([
        'First: Push-up, 5 reps; Burpee, 5 reps, round 1 of 2',
      ])
      const long = make([
        blk('e', every(1, 60), [ex('push-up'), ex('burpee'), ex('pull-up'), ex('plank')]),
      ])
      expect(said(long, start(long, at(0)))).toEqual(['First: EMOM, Push-up, 5 reps'])
    })
  })

  describe('when the user moves a block or resumes', () => {
    const blocks = () => [blk('a', sets(1), [ex('push-up')]), blk('b', sets(1), [ex('burpee')])]

    it('names the exercise that Do later, its undo and Do now bring up', () => {
      const run = start(make(blocks()), at(0))
      const move = laterMove(run, at(1))
      if (!move) throw new Error('no move')
      const later = doLater(run, at(1))
      expect(said(run, later, at(1))).toEqual(['Next: Burpee, 5 reps'])
      const back = undoDoLater(later, at(2), move)
      expect(said(later, back, at(2))).toEqual(['Next: Push-up, 5 reps'])
      expect(said(back, doNow(back, at(3), 'b'), at(3))).toEqual(['Next: Burpee, 5 reps'])
    })

    it('says nothing about a move before the start', () => {
      const run = make(blocks())
      expect(said(run, doLater(run, at(1)), at(1))).toEqual([])
    })

    it('reminds of the exercise it resumes, and is silent while paused', () => {
      const run = start(make(blocks()), at(0))
      const paused = pause(run, at(5))
      expect(said(run, paused, at(5))).toEqual([])
      expect(said(paused, resume(paused, at(9)), at(9))).toEqual(['Push-up, 5 reps'])
    })
  })

  it('numbers sets that follow each other, and the last one', () => {
    let run = start(make([blk('a', sets(3, 0), [ex('push-up')])]), at(0))
    const before = run
    run = finishWork(run, at(5))
    expect(said(before, run, at(5))).toEqual(['set 2 of 3'])
    const second = run
    run = finishWork(run, at(8))
    expect(said(second, run, at(8))).toEqual(['last set'])
  })

  it('says what comes next when a rest begins, and leaves the start to the beep', () => {
    const run = make([blk('a', sets(2, 20), [ex('push-up')])])
    const begun = start(run, at(0))
    const rested = finishWork(begun, at(0))
    expect(said(begun, rested)).toEqual(['Rest. Next: Push-up, 5 reps, last set'])
    expect(transcript(rested, 20)).toEqual(['10 Ten seconds'])
  })

  it('names the next station as the break to it begins, and the side that changes', () => {
    const run = start(
      make([
        blk('t', timed(1, 20, 5), [
          ex('plank', { sides: 'inTurn', metric: 'time', value: null }),
          ex('burpee'),
        ]),
      ]),
      at(0),
    )
    expect(transcript(run, 70)).toEqual([
      '20 Switch sides',
      '45 Rest. Next: Burpee, 5 reps',
      '70 Workout complete',
    ])
  })

  it('says when to finish', () => {
    const run = start(make([blk('t', timed(1, 5), [ex('burpee', { value: null })])]), at(0))
    expect(transcript(run, 6).at(-1)).toBe('5 Workout complete')
  })

  it('tells where long work is, and warns ten seconds before work after a long break', () => {
    const hold = start(
      make([blk('t', timed(1, 300), [ex('plank', { metric: 'time', value: null })])]),
      at(0),
    )
    expect(transcript(hold, 300).filter((line) => /Halfway|minute/.test(line))).toEqual([
      '150 Halfway',
      '240 One minute left',
    ])

    const rest = start(make([blk('a', sets(2, 30), [ex('push-up')])]), at(0))
    expect(transcript(finishWork(rest, at(0)), 30)).toContain('20 Ten seconds')
  })

  it('answers Done in a window with what comes after the rest', () => {
    const run = start(make([blk('e', every(2, 60), [ex('push-up')])]), at(0))
    expect(said(run, finishWork(run, at(20)), at(20))).toEqual([
      'Rest. Next: Push-up, 5 reps, last set',
    ])
  })

  it('says a weight that changes between sets, and the reps of a list that changes', () => {
    const pyramid = ex('burpee', {
      targets: [createTarget({ value: 5, weightKg: 60 }), createTarget({ value: 3, weightKg: 70 })],
    })
    const run = start(make([blk('a', sets(2, 30), [pyramid])]), at(0))
    expect(said(run, finishWork(run, at(5)), at(5))).toEqual([
      'Rest. Next: Burpee, 3 reps, change the weight, last set',
    ])

    const ladder = ex('push-up', {
      targets: [
        createTarget({ value: 21 }),
        createTarget({ value: 15 }),
        createTarget({ value: 9 }),
      ],
    })
    const list = make([
      blk('f', { kind: 'forTime', rounds: 3, capSeconds: null }, [ladder, ex('burpee')]),
    ])
    expect(said(list, start(list, at(0)))[0]).toContain('21, 15, 9 reps')
  })

  it('is silent when it is off, with the sound off, and in a language the device cannot speak', async () => {
    const run = () =>
      transcript(start(make([blk('t', timed(2, 40, 0), [ex('push-up')])]), at(0)), 81)

    setVoiceEnabled(false)
    expect(run()).toEqual([])

    setVoiceEnabled(true)
    setSoundEnabled(false)
    expect(run()).toEqual([])

    // Basque has its own recordings, and never the voice of this device that runs on a server.
    setSoundEnabled(true)
    await i18n.changeLanguage('eu')
    expect(run()).toEqual([])
  })

  it('speaks in Spanish and Basque with the same moments', async () => {
    const before = make([blk('s', sets(1), [ex('push-up', { value: { min: 8, max: 12 } })])])
    await i18n.changeLanguage('es')
    expect(said(before, start(before, at(0)))[0]).toContain('de 8 a 12 repeticiones')
    await i18n.changeLanguage('eu')
    expect(i18n.t('voice.repRange', { min: 8, max: 12 })).toBe('8 eta 12 errepikapen artean')
  })
})
