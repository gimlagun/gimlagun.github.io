// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { alternatingExerciseIds } from '@/lib/exerciseRef'
import type { Body, V3 } from './body'
import { FRAMES_PER_SECOND, performanceAt, poseNow, type Task } from './performance'
import type { CharacterScene } from './scene'
import { characterScenes, findCharacterScene } from './scenes'

function subject(id: string) {
  const scene = findCharacterScene(id)
  const animation = findExerciseAnimation(id)
  if (!scene || !animation) throw new Error(`No figure: ${id}`)
  const loopSeconds = animation.frames / FRAMES_PER_SECOND
  return {
    scene,
    loopSeconds,
    at: (task: Task, seconds: number) => performanceAt(scene, loopSeconds, task, seconds),
  }
}

const work = (task: Partial<Extract<Task, { kind: 'work' }>>): Task => ({
  kind: 'work',
  side: null,
  metric: 'reps',
  value: 8,
  sides: 'one',
  ends: 'clock',
  inPosition: true,
  ...task,
})
const ready = (task: Partial<Extract<Task, { kind: 'ready' }>>): Task => ({
  kind: 'ready',
  side: null,
  seconds: 10,
  wait: 10,
  after: null,
  ...task,
})

/** Every frame of a stretch of time. */
const frames = (from: number, to: number) =>
  Array.from(
    { length: Math.round((to - from) * FRAMES_PER_SECOND) },
    (_, frame) => from + (frame + 0.5) / FRAMES_PER_SECOND,
  )

/** Times the figure passes the middle of the loop: the bottom of a squat, the top of a row. */
function repetitions(at: (seconds: number) => { t: number }, from: number, to: number) {
  const ts = frames(from, to).map((seconds) => at(seconds).t)
  return ts.filter((t, index) => index > 0 && t >= 0.5 && (ts[index - 1] ?? 0) < 0.5).length
}

describe('a hold: deep squat, 20 s', () => {
  const { at } = subject('deep-squat-hold')
  const hold = work({ metric: 'time', value: 20 })

  it('stands during the countdown and goes down in its last second', () => {
    expect(at(ready({}), 0)).toEqual({ t: 0, flipped: false, moving: false })
    expect(at(ready({}), 8.9).t).toBe(0)
    expect(at(ready({}), 9.5).t).toBeCloseTo(0.125)
    expect(at(ready({}), 10).t).toBeCloseTo(0.25)
    // The clock of the workout may arrive a moment late.
    expect(at(ready({}), 10.4).t).toBeCloseTo(0.25)
  })

  it('stays at the bottom for the whole hold', () => {
    const outside = frames(0, 20).filter((s) => at(hold, s).t < 0.25 || at(hold, s).t >= 0.71)
    expect(outside).toEqual([])
    expect(at(hold, 8).t).toBeCloseTo(at(hold, 0).t)
  })

  it('stands up in the rest and then shows the exercise until the next set', () => {
    const rest = ready({ seconds: 30, wait: 3, after: { side: null } })
    expect(at(rest, 0).t).toBeCloseTo(0.71)
    expect(at(rest, 0.5).t).toBeCloseTo(0.835)
    // It loops, always ending in the start position, and waits before going down again.
    expect(frames(3, 27).every((s) => at(rest, s).moving)).toBe(true)
    expect(at(rest, 27.5)).toMatchObject({ t: 0, moving: false })
    expect(at(rest, 29.5).t).toBeCloseTo(0.125)
  })

  it('gets into position in the first second when nothing came before', () => {
    const sudden = work({ metric: 'time', value: 20, inPosition: false })
    expect(at(sudden, 0).t).toBe(0)
    expect(at(sudden, 0.5).t).toBeCloseTo(0.125)
    expect(at(sudden, 1).t).toBeCloseTo(0.25)
  })

  it('gets out of it when a window has time left', () => {
    const window = work({ metric: 'time', value: 20, ends: 'window' })
    expect(at(window, 19.9).t).toBeLessThan(0.71)
    expect(at(window, 20.5).t).toBeGreaterThan(0.71)
    expect(at(window, 25)).toMatchObject({ t: 0, moving: false })
  })
})

describe('repetitions: air squat, 8', () => {
  const { at, loopSeconds } = subject('air-squat')

  it('does 8 in a window and waits for the rest of it', () => {
    const task = work({ ends: 'window' })
    expect(repetitions((s) => at(task, s), 0, 45)).toBe(8)
    expect(frames(0, 8 * loopSeconds).every((s) => at(task, s).moving)).toBe(true)
    expect(at(task, 8 * loopSeconds + 0.01)).toEqual({ t: 0, flipped: false, moving: false })
    expect(at(task, 44)).toEqual({ t: 0, flipped: false, moving: false })
  })

  it('waits 3 s and does them again when the user ends the set', () => {
    const task = work({ ends: 'user' })
    expect(at(task, 22.9).moving).toBe(false)
    expect(at(task, 23.5).moving).toBe(true)
    expect(repetitions((s) => at(task, s), 0, 46)).toBe(16)
  })

  it('goes on until the end without an amount, and with a time', () => {
    for (const value of [null, 30]) {
      const task = work({ metric: 'time', value })
      expect(frames(0, 30).every((s) => at(task, s).moving)).toBe(true)
    }
  })

  it('finishes the repetition it is in when the time of a window is over', () => {
    const task = work({ metric: 'time', value: 6, ends: 'window' })
    expect(at(task, 7.4).moving).toBe(true)
    expect(at(task, 7.6).moving).toBe(false)
  })
})

describe('sides: dumbbell row, 8 a side', () => {
  const { at } = subject('single-arm-dumbbell-row')

  it('shows the side of the work', () => {
    expect(at(work({ side: 'left' }), 1).flipped).toBe(false)
    expect(at(work({ side: 'right' }), 1).flipped).toBe(true)
    expect(at({ kind: 'loop', side: 'right' }, 1).flipped).toBe(true)
  })

  it('changes once, after the eighth, when both share one clock', () => {
    const task = work({ sides: 'inTurn', ends: 'window' })
    const flips = frames(0, 60).map((s) => at(task, s).flipped)
    expect(flips.filter((flip, index) => index > 0 && flip !== flips[index - 1])).toEqual([true])
    expect(at(task, 20.9).flipped).toBe(false)
    expect(at(task, 21.1)).toMatchObject({ flipped: true, moving: true })
    expect(repetitions((s) => at(task, s), 0, 20.5)).toBe(8)
    expect(repetitions((s) => at(task, s), 20.5, 60)).toBe(8)
  })
})

describe('the sides of a hold', () => {
  const { scene, loopSeconds } = subject('deep-squat-hold')
  const sided: CharacterScene = { ...scene, shows: 'left' }

  it('gets out of one side and into the other in the change', () => {
    const change = ready({ side: 'right', seconds: 5, after: { side: 'left' } })
    const at = (seconds: number) => performanceAt(sided, loopSeconds, change, seconds)
    expect(at(0.5)).toMatchObject({ flipped: false, moving: true })
    expect(at(2)).toEqual({ t: 0, flipped: true, moving: false })
    expect(at(4.5)).toMatchObject({ flipped: true, moving: true })
  })
})

it('is at the same pose after a pause, which only moves the start', () => {
  const { scene, loopSeconds } = subject('air-squat')
  const task = work({})
  const before = { task, startedAt: 1000, frozenAt: 6200 }
  const after = { task, startedAt: 61_000, frozenAt: null }
  expect(poseNow(scene, loopSeconds, before, 99_000)).toEqual(
    poseNow(scene, loopSeconds, after, 66_200),
  )
})

it('keeps looping when the scene does not say what its parts are', () => {
  const { scene, loopSeconds } = subject('air-squat')
  const plain: CharacterScene = { ...scene, reps: undefined }
  const at = (task: Task, seconds: number) => performanceAt(plain, loopSeconds, task, seconds)
  expect(at(ready({}), 1).moving).toBe(true)
  expect(at(work({}), loopSeconds * 9 + 1).t).toBeCloseTo(at(work({}), 1).t)
})

const joints = ({ hip, waist, neck, head, arms, legs }: Body): V3[] => [
  hip,
  waist,
  neck,
  head,
  ...[arms.L, arms.R, legs.L, legs.R].flatMap(({ mid, end }) => [mid, end]),
]

describe('scenes with parts', () => {
  const holds = [...characterScenes].filter(([, { parts }]) => parts)
  it.each(holds)('%s holds and starts again without a seam', (_, { body, parts }) => {
    if (!parts) return
    const { enter, work: held, exit } = parts
    const gap = (a: number, b: number) => {
      const [from, to] = [joints(body(a)), joints(body(b))]
      return Math.max(
        ...from.map((p, index) => {
          const q = to[index] ?? p
          return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
        }),
      )
    }
    expect(enter[1]).toBe(held[0])
    expect(held[1]).toBe(exit[0])
    expect(gap(held[0], held[1])).toBeLessThan(0.01)
    expect(gap(enter[0], exit[1])).toBeLessThan(0.01)
  })

  it.each(holds)('%s breathes through the hold without a jump', (id) => {
    const { at, scene } = subject(id)
    const { workSeconds } = scene.parts ?? { workSeconds: 0 }
    const task = work({ metric: 'time', value: 20 })
    // Two passes, so that the seam between them is in the middle.
    const poses = frames(0, workSeconds * 2).map((s) => joints(scene.body(at(task, s).t)))
    const moved = (a: V3[], b: V3[]) =>
      Math.max(...a.map((p, i) => Math.hypot(...p.map((v, k) => v - (b[i]?.[k] ?? v)))))
    const steps = poses.slice(1).map((pose, index) => moved(pose, poses[index] ?? pose))
    // Centimetres per frame: no faster than a slow breath, and never a photograph.
    expect(Math.max(...steps) * 100).toBeLessThan(0.4)
    const start = poses[0] ?? []
    expect(Math.max(...poses.map((pose) => moved(pose, start))) * 100).toBeGreaterThan(0.3)
  })
})

/** Done for a time without staying in one position. */
const continuous = [
  'bear-crawl',
  'bike-sprints',
  'box-shuffle',
  'crab-walk',
  'elliptical',
  'front-rack-carry',
  'high-knees',
  'incline-walk',
  'jump-rope',
  'lateral-shuffle',
  'line-hop',
  'mountain-climber',
  'rowing-intervals',
  'running-intervals',
  'shadow-boxing',
  'stair-climbing',
  'stair-sprints',
  'suitcase-carry',
  // Repeated gently, on one side and then the other.
  'world-greatest-stretch',
]
/** Several positions that share the time: they need more than one `work`. */
const severalPositions = ['neck-isometric', 'neck-stretch', 'wrist-stretch']

it('says which side it shows for every exercise done on each side, and for no other', () => {
  const wrong = exerciseCatalog
    .filter(({ id, perSide = false }) => {
      const scene = findCharacterScene(id)
      return scene !== undefined && perSide !== (scene.shows !== undefined)
    })
    .map(({ id }) => id)
  expect(wrong).toEqual([])
})

it('shows both sides of the exercises that change side at each repetition', () => {
  const oneSided = alternatingExerciseIds.filter((id) => findCharacterScene(id)?.shows !== 'both')
  expect(oneSided).toEqual([])
})

describe('a hold whose loop does both sides: supine twist', () => {
  const { at } = subject('supine-twist')

  it('stays on the side of the work, and mirrors it for the other', () => {
    for (const [side, flipped] of [
      ['right', false],
      ['left', true],
    ] as const) {
      const poses = frames(0, 20).map((s) => at(work({ side, metric: 'time', value: 20 }), s))
      expect(poses.every((pose) => pose.t < 0.5 && pose.flipped === flipped)).toBe(true)
    }
  })
})

it('has the parts of every exercise that is held for a time', () => {
  const looping = exerciseCatalog
    .filter(({ id, metric }) => metric === 'time' && !findCharacterScene(id)?.parts)
    .map(({ id }) => id)
  expect(looping.sort()).toEqual([...continuous, ...severalPositions].sort())
})
