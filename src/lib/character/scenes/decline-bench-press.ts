import type { Gear, V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { benchPost, tiltedPad } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { BENCH_CAMERA, equipped, lying, onBench, lyingSides, pressing } from '../poses'

// Head down, knees over the end of the bench and the feet locked under a roller.
const DECLINE = -18
const HIP: V3 = [0.08, 0, 0.66]
const ANKLE: V3 = [0.5, 0.11, 0.36]
const body = {
  ...lying({ hip: HIP, incline: DECLINE }),
  feet: lyingSides((side): V3 => [ANKLE[0], side * ANKLE[1], ANKLE[2]]),
  toes: lyingSides((side): V3 => [1, side * 0.1, 0]),
  instep: [0, 0, 1] as V3,
  heels: undefined,
  knees: [0.5, 0, 1] as V3,
}
const hands = pressing(body, { low: [0.137, 0.225], wide: [0.3, 0.3], elbows: [1.4, 1, -1] })

const roller = (x: number, z: number, r: number, half: number): Gear => ({
  kind: 'rod',
  a: [x, -half, z],
  b: [x, half, z],
  r,
  name: 'roller',
})
const bench: Gear[] = [
  { kind: 'rod', a: [-0.36, 0, 0.02], b: [0.38, 0, 0.02], r: 0.022, name: 'bench' },
  benchPost(-0.36, 0.27),
  benchPost(0.38, 0.62),
  { kind: 'rod', a: [0.38, 0, 0.435], b: [0.565, 0, 0.435], r: 0.018, name: 'roller' },
  roller(0.565, 0.435, 0.045, 0.2),
  tiltedPad(HIP, DECLINE, 0.79, -0.32),
]

export const scene = onBench(
  equipped(
    'decline-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: BENCH_CAMERA, still: 0.25, reps: 1 },
  ),
  bench,
)

export const checks: SceneChecks = {
  planted: [
    ...onItsBench.slice(0, 3),
    { point: 'ankleL', on: 'roller' },
    { point: 'ankleR', on: 'roller' },
  ],
  holds: holding('barbell'),
}
