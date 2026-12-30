import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { bend, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { perform } from '../perform'
import { feet, flat, kneesOver, sides, SPINE, spot } from '../poses'
import type { CharacterScene } from '../scene'
import { benchAcross, dipped } from '../supports'

const TOP = 0.45
/** The hips slide down just in front of the edge of the bench, which is at x = 0. */
const HIP_X = -0.135
/** From the middle to each wrist, and how far the hands lie on the bench. */
const [WIDE, ON] = [0.23, 0.045]
/** How far the shoulders are pushed down from the ears. */
const PRESSED = 0.02
const LEAN = 2

const { upperArm, forearm } = MANNEQUIN
const [straight, square] = [upperArm + forearm - 0.001, Math.hypot(upperArm, forearm)]
const wrists = sides((side): V3 => [ON, side * WIDE, TOP + 0.045])
const neckX = HIP_X - SPINE * Math.sin((LEAN * Math.PI) / 180)
/** Height of the shoulders for arms this long from shoulder to wrist. */
const shoulders = (reach: number) =>
  wrists.L[2] + Math.sqrt(reach ** 2 - (ON - neckX) ** 2 - (WIDE - SHOULDER) ** 2)
const on = sides((_, k) => flat(spot(k, -0.72, { out: 0.11 })))

// The figure is in front of it and on it all the time.
const bench = benchAcross(0, { top: TOP, near: -0.5, far: 0.5, back: 2 })

const body: CharacterScene['body'] = (t) => {
  const down = dipped(t)
  const z = shoulders(straight) + (shoulders(square) - shoulders(straight)) * down
  const lean = { pitch: LEAN }
  const hip: V3 = [HIP_X, 0, z + PRESSED - SPINE * Math.cos((LEAN * Math.PI) / 180)]
  const now = perform(
    {
      keys: [
        {
          t: 0,
          hip,
          pelvis: lean,
          chest: lean,
          face: { pitch: 0 },
          hands: wrists,
          ...feet(on),
          knees: kneesOver(hip, lean, on),
        },
      ],
    },
    0,
  )
  // The elbows go straight back.
  const arms = sides((side, k) => {
    const root: V3 = [neckX, side * SHOULDER, z]
    const end = wrists[k]
    const tip: V3 = [end[0] - 0.088, end[1], end[2] - 0.012]
    return { root, ...bend(root, end, upperArm, forearm, [1, 0, 0]), tip }
  })
  return { ...now, arms, gear: bench }
}

export const scene: CharacterScene = { body, camera: { yaw: 38, pitch: 10 }, still: 0.6, reps: 1 }

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', on: 'bench' },
    { point: 'handR', on: 'bench' },
    { point: 'footL' },
    { point: 'footR' },
  ],
  holds: [],
}
