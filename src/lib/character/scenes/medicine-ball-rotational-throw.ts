import type { SceneChecks } from '../checks/types'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

const stance = { R: [-0.36, 0.02, 0.085], L: [0.39, -0.1, 0] } satisfies Key['feet']
const movement: Movement = {
  holdsBall: true,
  // The back foot pushes off its ball.
  onBall: ['L'],
  keys: [
    {
      t: 0,
      hip: [0.12, 0, 0.77],
      pelvis: { yaw: 112, pitch: 14 },
      chest: { yaw: 150, pitch: 18 },
      hands: { L: [0.5, -0.12, 0.82], R: [0.42, -0.26, 0.82] },
      feet: stance,
      toes: { R: [-0.4, -1, 0], L: [0.3, -1, 0] },
      knees: [0, -1, 0.1],
    },
    {
      t: 0.2,
      hip: [-0.02, 0, 0.8],
      pelvis: { yaw: 50, pitch: 8 },
      chest: { yaw: 82, pitch: 10 },
      hands: { L: [0.06, -0.46, 0.98], R: [-0.08, -0.46, 0.98] },
      feet: stance,
      toes: { R: [-0.7, -1, 0], L: [-0.6, -1, 0] },
      knees: [-0.5, -1, 0.1],
    },
    {
      t: 0.34,
      hip: [-0.1, 0, 0.82],
      pelvis: { yaw: 14, pitch: 6 },
      chest: { yaw: 0, pitch: 10 },
      hands: { L: [-0.66, -0.12, 1.2], R: [-0.66, 0.1, 1.2] },
      feet: stance,
      toes: { R: [-1, -0.8, 0], L: [-1, -0.3, 0] },
      knees: [-1, -0.6, 0.1],
      heels: { L: 40 },
      ball: 'hands',
    },
    {
      t: 0.5,
      hip: [-0.1, 0, 0.82],
      pelvis: { yaw: 14, pitch: 6 },
      chest: { yaw: -6, pitch: 12 },
      hands: { L: [-0.62, -0.14, 1.12], R: [-0.62, 0.12, 1.12] },
      feet: stance,
      toes: { R: [-1, -0.8, 0], L: [-1, -0.3, 0] },
      knees: [-1, -0.6, 0.1],
      heels: { L: 40 },
      ball: [-1.28, 0, 1.1],
    },
    {
      t: 0.68,
      hip: [-0.06, 0, 0.8],
      pelvis: { yaw: 30, pitch: 6 },
      chest: { yaw: 20, pitch: 10 },
      hands: { L: [-0.52, -0.24, 1.05], R: [-0.56, -0.02, 1.05] },
      feet: stance,
      toes: { R: [-1, -0.8, 0], L: [-0.8, -0.6, 0] },
      knees: [-0.8, -0.8, 0.1],
      heels: { L: 15 },
      ball: 'hands',
    },
    // Back to the hip, round the front of the body.
    {
      t: 0.84,
      hip: [0.04, 0, 0.79],
      pelvis: { yaw: 75, pitch: 10 },
      chest: { yaw: 90, pitch: 14 },
      hands: { L: [0.08, -0.5, 0.95], R: [-0.06, -0.5, 0.95] },
      feet: stance,
      toes: { R: [-0.7, -1, 0], L: [-0.3, -1, 0] },
      knees: [-0.4, -1, 0.1],
    },
  ],
}

export const scene = authored(movement, {
  camera: { yaw: 8, pitch: 6 },
  still: 0.34,
  reps: 1,
  shows: 'left',
  wall: -1.42,
})

export const checks: SceneChecks = {
  planted: [{ point: 'ankleR' }, { point: 'ballL' }],
  holds: [
    { hand: 'L', what: 'ball', from: 0.67, to: 0.35 },
    { hand: 'R', what: 'ball', from: 0.67, to: 0.35 },
  ],
  quick: 14,
  accepted: [
    { rule: 'jump', parts: ['ball'], upTo: 11, why: 'The ball bounces off the wall.' },
    {
      rule: 'through',
      parts: ['handR-ball'],
      upTo: 5,
      why: 'The ball lands in the hand one frame before the catch.',
    },
  ],
}
