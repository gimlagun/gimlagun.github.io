// A closed door in front of the figure with two knotted sheets over its top, one for each hand.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, SHOULDER, sub, unit, type Body, type Gear, type Side, type V3 } from './body'
import { taut } from './cables'
import type { Camera } from './draw'
import { wallPanel } from './equipment/furniture'
import { layers, palm } from './overhead'

const HEIGHT = 2.03
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.0015
const SIDES: Side[] = ['L', 'R']
/** Where a sheet comes over the door, `out` from the middle. */
const over = (face: number, out: number): V3 => [face + 0.01, out, HEIGHT - 0.01]

/** A hand that never slides along its sheet: on the line from the door toward `to`, as far from the
 * door as `held`. */
export function onSheet(face: number, held: V3): (to: V3) => V3 {
  const from = over(face, held[1])
  const length = Math.hypot(...sub(held, from))
  return (to) => add(from, unit(sub(to, from)), length)
}

/** How much a straight arm has to spare from a neck to a hand: below 0 it does not reach. */
export const spare = (neck: V3, hand: V3) =>
  ARM - Math.hypot(...sub(hand, add(neck, [0, Math.sign(hand[1]) * SHOULDER, 0])))

export function doorWithSheets(
  camera: Camera,
  body: Pick<Body, 'arms'>,
  face: number,
  out: number,
) {
  const { inHand } = layers(camera)
  const door: Gear = { ...wallPanel(face, 1, HEIGHT), tone: undefined, name: 'door' }
  const knob: V3 = [face + 0.03, -0.24, 1]
  return [
    door,
    {
      kind: 'rod',
      a: knob,
      b: knob,
      r: 0.025,
      tone: 'light',
      back: door.back,
      name: 'door',
    } as Gear,
    ...SIDES.flatMap((k): Gear[] => {
      const from = over(face, k === 'L' ? -out : out)
      const hand = palm(body, k)
      const name = `sheet${k}`
      const end = add(hand, unit(sub(hand, from)), 0.06)
      const tail = add(end, [0, 0, -0.16])
      return [
        ...taut(from, hand, { name, r: 0.017 }).map((item) => ({
          ...item,
          tone: 'light' as const,
        })),
        { ...inHand(body, k, { kind: 'rod', a: hand, b: end, r: 0.02 }), tone: 'light', name },
        { kind: 'rod', a: end, b: tail, r: 0.02, tone: 'light', name },
      ]
    }),
  ]
}
