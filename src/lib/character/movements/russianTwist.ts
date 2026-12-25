import type { Key, Movement } from '../perform'

const seat = {
  hip: [0, 0, 0.13],
  feet: { L: [-0.6, -0.1, 0.16], R: [-0.6, 0.1, 0.16] },
  toes: { L: [-0.6, 0, 0.5], R: [-0.6, 0, 0.5] },
  knees: [-0.3, 0, 1],
} satisfies Partial<Key>
const twist = (t: number, yaw: number): Key => ({
  ...seat,
  t,
  pelvis: { yaw: yaw * 0.12, pitch: -32 },
  chest: { yaw, pitch: -20 },
  hands: { L: [0.29, 0.05, -0.11], R: [0.29, -0.05, -0.11] },
})
export const russianTwist: Movement = {
  handsOnChest: true,
  holdsBall: true,
  keys: [twist(0, 0), twist(0.25, 62), twist(0.5, 0), twist(0.75, -62)],
}
