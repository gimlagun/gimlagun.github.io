import { bendToes, type Side } from '../body'
import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { authored, type CharacterScene } from '../scene'
import { pressUp, repetition } from './push-up'

const BOX = 0.45
const pose = pressUp({ toes: BOX, ahead: -11, low: 0.21, heel: 80 })
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => pose(repetition(t))),
  // The text asks for a box; the mannequin has a bench.
  gear: () => [{ ...plyoBox(0.97, 0.5, BOX), name: 'box' }],
}

const onFloor = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.54, reps: 1 })
/** By themselves the toes only bend for the floor, and would go into the box. */
export const scene: CharacterScene = {
  ...onFloor,
  body: (t) => {
    const body = onFloor.body(t)
    const leg = (k: Side) => ({ ...body.legs[k], shoe: bendToes(body.legs[k].shoe, BOX) })
    return { ...body, legs: { L: leg('L'), R: leg('R') } }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'ballL', on: 'box' },
    { point: 'ballR', on: 'box' },
  ],
  holds: [],
}
