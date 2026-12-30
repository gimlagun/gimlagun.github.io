import { HIP, RAD } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, onToes, type Pose } from '../poses'
import { authored } from '../scene'
import { both, LEG, plantedPressUp, WRIST } from './push-up'

const WRISTS = -0.6

/** How steep the straight legs are, how far the back leans, how much it is arched and how high the heels
 * are, all in degrees. */
type Shape = [legs: number, back: number, arch: number, heels: number]
const pike: Shape = [56.5, 134, 0, 45]
const dive: Shape = [29, 121, 0, 58]
const skim: Shape = [7.8, 93, 8, 72]
const rise: Shape = [7, 60, 18, 76]
const upwardDog: Shape = [5.2, 28, 24, 78]
const stops: [number, Shape][] = [
  [0, pike],
  [0.17, dive],
  [0.29, skim],
  [0.38, rise],
  [0.48, upwardDog],
  [0.56, upwardDog],
  [0.66, rise],
  [0.75, skim],
  [0.86, dive],
  [0.97, pike],
]

/** Flows through the stops and only rests where two are the same or the movement turns round. */
function shapeAt(t: number): Shape {
  const count = stops.length
  const stop = (i: number) => stops[((i % count) + count) % count] as [number, Shape]
  const time = (i: number) => stop(i)[0] + Math.floor(i / count)
  const i = stops.findLastIndex(([at]) => at <= t)
  const long = time(i + 1) - time(i)
  const u = (t - time(i)) / long
  return stop(i)[1].map((_, part) => {
    const v = (k: number) => stop(k)[1][part] as number
    const slope = (k: number) => (v(k + 1) - v(k)) / (time(k + 1) - time(k))
    const tangent = (k: number) => {
      const [a, b] = [slope(k - 1), slope(k)]
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
    }
    return (
      v(i) * (2 * u ** 3 - 3 * u ** 2 + 1) +
      v(i + 1) * (3 * u ** 2 - 2 * u ** 3) +
      long * (tangent(i) * (u ** 3 - 2 * u ** 2 + u) + tangent(i + 1) * (u ** 3 - u ** 2))
    )
  }) as Shape
}

function pose([legs, back, arch, heels]: Shape): Pose {
  const foot = both((side) => onToes({ ball: [WRISTS + 1.05, side * HIP, 0], toward: 0 }, heels))
  const [ax, , az] = foot.L.ankle
  const chest = { pitch: back - arch * 0.75 }
  return {
    hip: [ax - LEG * Math.cos(legs * RAD), 0, az + LEG * Math.sin(legs * RAD)],
    pelvis: { pitch: back + arch * 1.25 },
    chest,
    face: { pitch: chest.pitch - 12 },
    ...feet(foot),
    knees: [-0.3, 0, -1],
    hands: both((side) => [WRISTS, side * 0.23, WRIST]),
    elbows: both((side) => [1, side * 0.5, 0.1]),
  }
}

const movement: Movement = { fingers: [-1, 0, 0], keys: dense(42, (t) => pose(shapeAt(t))) }

export const scene = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.3, reps: 1 })

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }
