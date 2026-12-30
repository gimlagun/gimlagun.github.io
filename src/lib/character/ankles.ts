// Movements of the ankle: heels that rise from the edge of a step, and a knee that goes to a wall.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bendToes, HIP, lerp, RAD, sub, type Body, type Gear, type V3 } from './body'
import type { SceneChecks } from './checks/types'
import { plyoBox, wallPanel } from './equipment/furniture'
import { dense, ease } from './keys'
import { feet, flat, onToes, rolling, sides, spot, type Pose } from './poses'
import { authored, type CharacterScene } from './scene'
import { palmsOn } from './stretches'

const { thigh, shin } = MANNEQUIN

// ---------------------------------------------------------------- Heels over the edge of a step
/** Height of the step under the balls of the feet. */
export const STEP = 0.135
const BALLS = -0.1
export const step: Gear = { ...plyoBox(BALLS - 0.06, 0.24, STEP), name: 'step' }

/** The share of the way up of `onStep` at which the feet are level. */
export const LEVEL = 17 / 62
/** On straight legs, from heels below the step at 0 to as high as they go at 1. `top` is the height under the
 * balls of the feet: 0 is the floor, where it starts at `LEVEL`. */
export function onStep(up: number, out = 0.1, top = STEP) {
  const on = sides((_, k) => onToes(spot(k, BALLS, { z: top, out, toesOut: 3 }), -17 + 62 * up))
  const x = BALLS + 0.035 - 0.03 * up
  const { ankle } = on.R
  const long = thigh + shin - 0.004
  const hip: V3 = [
    x,
    0,
    ankle[2] + Math.sqrt(long ** 2 - (ankle[0] - x) ** 2 - (Math.abs(ankle[1]) - HIP) ** 2),
  ]
  const legs = { ...feet(on), knees: [-1, 0, 0] as V3 }
  return { hip, on, legs }
}
/** Slowly down into the stretch, up, and a stop at the top. */
export const calfRaised = (t: number) =>
  ease(
    [
      [0.06, 0],
      [0.38, 1],
      [0.54, 1],
      [0.96, 0],
    ],
    t,
  )
/** The toes stay flat on the step while the heels are up. */
export const toesOnStep = (scene: CharacterScene, standing: ('L' | 'R')[]): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    const legs = { ...body.legs }
    for (const k of standing) legs[k] = { ...legs[k], shoe: bendToes(legs[k].shoe, STEP) }
    return { ...body, legs }
  },
})

// ---------------------------------------------------------------- A knee to the wall
const WALL = -0.5
/** The working foot, nearest to the viewer, a hand's width from the wall. */
const front = flat(spot('L', -0.325, { out: HIP, toesOut: 0 }))
const PALM: V3 = [WALL + 0.045, 0.25, 1.14]

function rocked(to: number): Pose {
  const angle = (3 + 24.5 * to) * RAD
  const knee = add(front.ankle, [-Math.sin(angle), 0, Math.cos(angle)], shin)
  const x = 0.06 - 0.21 * to
  const hip: V3 = [x, 0, knee[2] + Math.sqrt(thigh ** 2 - (x - knee[0]) ** 2)]
  const lean = { pitch: 9 + 3 * to }
  const behind = rolling(spot('R', 0.33, { out: HIP, toesOut: 0 }), 42 + 14 * to)
  return {
    hip,
    pelvis: lean,
    chest: lean,
    face: { pitch: 12 },
    ...feet({ L: front, R: behind }),
    knees: { L: sub(knee, lerp([x, -HIP, hip[2]], front.ankle, 0.5)), R: [-0.6, 0, -1] },
    hands: sides((side) => [PALM[0], side * PALM[1], PALM[2]]),
    elbows: sides((side) => [0.3, side * 0.6, -1]),
  }
}

/** The band goes round the crease of the front ankle and back to a post near the floor. */
function pulled({ legs: { L } }: Pick<Body, 'legs'>): Gear[] {
  const post: V3 = [0.86, -HIP, 0.1]
  const round = (x: number, y: number): V3 => add(L.end, [x, y, 0.012])
  const back = { r: 0.012, name: 'band' } as const
  return [
    { kind: 'rod', a: [post[0], post[1], 0], b: [post[0], post[1], 0.42], r: 0.028, name: 'post' },
    { kind: 'band', points: [post, round(0.03, 0.05), round(-0.045, 0.03)], ...back },
    { kind: 'band', points: [post, round(0.03, -0.055)], ...back },
    // The loop over the ankle, seen from this side.
    {
      kind: 'band',
      points: [round(0.03, -0.055), round(-0.045, -0.04), round(-0.05, 0.03)],
      ...back,
      back: -0.15,
    },
  ]
}

/** The knee travels over the toes to the wall and back, with the heel down. */
export function kneeToWall({ band = false } = {}): CharacterScene {
  const wall: Gear = { ...wallPanel(WALL, 1, 1.75), name: 'wall' }
  const scene = authored(
    {
      onBall: ['R'],
      keys: dense(36, (t) =>
        rocked(
          ease(
            [
              [0.04, 0],
              [0.4, 1],
              [0.56, 1],
              [0.96, 0],
            ],
            t,
          ),
        ),
      ),
      gear: (body) => [wall, ...(band ? pulled(body) : [])],
    },
    { camera: { yaw: 26, pitch: 9 }, still: 0.48, reps: 1, shows: 'left' },
  )
  return palmsOn(scene, ['L', 'R'])
}
export const KNEE_TO_WALL_CHECKS: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'ballR' },
    { point: 'kneeL', on: 'wall', from: 0.41, to: 0.55 },
    { point: 'handL', on: 'wall' },
    { point: 'handR', on: 'wall' },
  ],
  holds: [],
}
