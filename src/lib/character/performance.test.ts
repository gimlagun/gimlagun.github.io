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

/** Positions in which the body rocks instead of staying. */
const rocking = ['wrist-stretch']

/** Holds that repeat a movement, and the most a joint moves in a frame, in cm. The others only breathe. */
const repeating: Record<string, number> = { 'world-greatest-stretch': 5 }

describe('scenes with parts', () => {
  const holds = [...characterScenes].filter(([, { parts }]) => parts)
  it.each(holds)('%s holds and starts again without a seam', (_, { body, parts }) => {
    if (!parts) return
    const { enter, work: held, then = [], exit } = parts
    const last = then.at(-1) ?? held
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
    expect(last[1]).toBe(exit[0])
    for (const [from, to] of [held, ...then]) expect(gap(from, to)).toBeLessThan(0.01)
    expect(gap(enter[0], exit[1])).toBeLessThan(0.01)
  })

  const still = holds
    .filter(([id]) => !rocking.includes(id))
    .flatMap(([id, { parts }]) =>
      [parts?.work, ...(parts?.then ?? [])].map((_, position) => [id, position] as const),
    )
  it.each(still)('%s breathes through the hold without a jump, position %i', (id, position) => {
    const { scene, loopSeconds } = subject(id)
    const { parts } = scene
    if (!parts) return
    const held = [parts.work, ...(parts.then ?? [])][position] ?? parts.work
    const one = { ...scene, parts: { ...parts, work: held, then: undefined } }
    const task = work({ metric: 'time', value: 20 })
    // Two passes, so that the seam between them is in the middle.
    const poses = frames(0, parts.workSeconds * 2).map((s) =>
      joints(scene.body(performanceAt(one, loopSeconds, task, s).t)),
    )
    const moved = (a: V3[], b: V3[]) =>
      Math.max(...a.map((p, i) => Math.hypot(...p.map((v, k) => v - (b[i]?.[k] ?? v)))))
    const steps = poses.slice(1).map((pose, index) => moved(pose, poses[index] ?? pose))
    // Centimetres per frame: no faster than a slow breath, and never a photograph.
    expect(Math.max(...steps) * 100).toBeLessThan(repeating[id] ?? 0.4)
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
]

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

describe("a hold that repeats a turn: world's greatest stretch, 45 s a side", () => {
  const { scene, at } = subject('world-greatest-stretch')
  const task = work({ sides: 'inTurn', metric: 'time', value: 45, ends: 'window' })
  const poses = frames(0, 100).map((s) => at(task, s))
  /** Times that the figure passes a loop time on its way forward. */
  const passes = (t: number, side: typeof poses) =>
    side.filter((pose, i) => i > 0 && pose.t >= t && (side[i - 1]?.t ?? 0) < t).length

  it('stays in the lunge and opens the arm again and again', () => {
    const [from, to] = scene.parts?.work ?? [0, 0]
    const held = frames(0, 45).map((s) => at(task, s).t)
    expect(held.every((t) => t >= from && t <= to)).toBe(true)
    expect(
      passes(
        0.58,
        poses.filter(({ flipped }) => !flipped),
      ),
    ).toBe(8)
  })

  it('stands up once at the end of each side and steps in once for the second', () => {
    const [first, second] = [false, true].map((side) => poses.filter((p) => p.flipped === side))
    expect(passes(0.9, first ?? [])).toBe(1)
    expect(passes(0.9, second ?? [])).toBe(1)
    expect(passes(0.2, second ?? [])).toBe(1)
    expect(poses.at(-1)).toMatchObject({ t: 0, moving: false })
  })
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
  expect(looping.sort()).toEqual([...continuous].sort())
})

describe('several positions share the time', () => {
  /** Seconds in each position of a scene, out of a whole. */
  const shares = (id: string, seconds: number, task: Task) => {
    const { scene, at } = subject(id)
    const positions = scene.parts ? [scene.parts.work, ...(scene.parts.then ?? [])] : []
    const ts = frames(0, seconds).map((s) => at(task, s).t)
    return positions.map(
      ([from, to]) => ts.filter((t) => t >= from && t < to).length / FRAMES_PER_SECOND,
    )
  }

  it.each([
    ['neck-isometric', 4],
    ['neck-stretch', 4],
    ['wrist-stretch', 2],
  ])('%s has %i of the same length', (id, count) => {
    const times = shares(id, 40, work({ metric: 'time', value: 40 }))
    expect(times).toHaveLength(count)
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(0.3)
    expect(Math.min(...times)).toBeGreaterThan(30 / count)
  })

  it('gets out of the last one when a window has time left', () => {
    const { at } = subject('neck-stretch')
    const task = work({ metric: 'time', value: 40, ends: 'window' })
    expect(at(task, 39.5).t).toBeGreaterThan(0.8)
    expect(at(task, 45)).toEqual({ t: 0, flipped: false, moving: false })
  })

  it('goes round again without an end', () => {
    const { at } = subject('neck-stretch')
    const task = work({ metric: 'time', value: null })
    const ts = frames(0, 100).map((s) => at(task, s).t)
    expect(ts.filter((t, i) => t < 0.1 && (ts[i - 1] ?? 0) > 0.9)).toHaveLength(2)
  })

  it('never jumps', () => {
    for (const id of ['neck-isometric', 'neck-stretch', 'wrist-stretch']) {
      const { at } = subject(id)
      for (const value of [30, null]) {
        const task = work({ metric: 'time', value, inPosition: false })
        const ts = frames(0, value ?? 90).map((s) => at(task, s).t)
        const { scene } = subject(id)
        // The same few frames come back in every breath.
        const drawn = new Map([...new Set(ts)].map((t) => [t, joints(scene.body(t))]))
        const poses = ts.map((t) => drawn.get(t) ?? [])
        const steps = poses.slice(1).map((pose, i) =>
          Math.max(
            ...pose.map((p, k) => {
              const q = poses[i]?.[k] ?? p
              return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
            }),
          ),
        )
        expect(Math.max(...steps), `${id} ${value}`).toBeLessThan(0.08)
      }
    }
  })
})

/** Exercises with more than one repetition in a loop, and how many. */
const severalInALoop: Record<string, number> = {
  // One side and then the other.
  'archer-pull-up': 2,
  'archer-push-up': 2,
  'band-hip-flexor-march': 2,
  'bicycle-crunch': 2,
  'cossack-squat': 2,
  'dead-bug': 2,
  'dumbbell-box-step-over': 2,
  'hanging-windshield-wiper': 2,
  'hip-90-90-switch': 2,
  'jump-lunge': 2,
  'jump-turn': 2,
  'lunge-to-press': 2,
  'plank-shoulder-tap': 2,
  'renegade-row': 2,
  'russian-twist': 2,
  'saxon-side-bend': 2,
  'walking-lunge': 2,
  // Two leaps to each side.
  'skater-jump': 4,
  // Quick ones, and circles that grow.
  'arm-circles': 6,
  'double-unders': 4,
  'jumping-jack': 3,
  'lateral-band-walk': 2,
  'pogo-jump': 6,
}

describe('repetitions of every exercise', () => {
  const byReps = exerciseCatalog.filter(
    ({ id, metric }) => metric === 'reps' && findCharacterScene(id),
  )

  it('says how many a loop has', () => {
    const found = byReps.map(({ id }) => [id, findCharacterScene(id)?.reps])
    expect(found).toEqual(byReps.map(({ id }) => [id, severalInALoop[id] ?? 1]))
  })

  it('has whole frames for each one', () => {
    const uneven = byReps.filter(({ id }) => {
      const frames = findExerciseAnimation(id)?.frames ?? 0
      return frames % (severalInALoop[id] ?? 1) !== 0
    })
    expect(uneven.map(({ id }) => id)).toEqual([])
  })
})

describe('sets that do not fill the last loop', () => {
  it('waits where the last repetition ends, and goes on with the other side', () => {
    const { at, loopSeconds } = subject('dead-bug')
    const task = work({ value: 5, ends: 'user' })
    const done = 2.5 * loopSeconds
    expect(at(task, done + 1)).toMatchObject({ t: 0.5, moving: false })
    expect(at(task, done + 3 + loopSeconds / 4).t).toBeCloseTo(0.75)
  })

  it('counts both sides of an exercise that alternates', () => {
    const { at, loopSeconds } = subject('saxon-side-bend')
    const task = work({ value: 5, sides: 'alternating', ends: 'window' })
    expect(at(task, 5 * loopSeconds - 0.1).moving).toBe(true)
    expect(at(task, 5 * loopSeconds + 0.1)).toMatchObject({ t: 0, moving: false })
  })

  it('begins and waits in the start position of a loop that starts elsewhere', () => {
    const { at, loopSeconds } = subject('wall-ball')
    const task = work({ value: 3, ends: 'window' })
    expect(at(ready({}), 9)).toMatchObject({ moving: false })
    expect(at(ready({}), 9).t).toBeCloseTo(0.6)
    expect(at(task, 0).t).toBeCloseTo(0.6)
    expect(at(task, 3 * loopSeconds + 1).t).toBeCloseTo(0.6)
  })
})
