import type { ExerciseAnimation, Vec2 } from '../exerciseAnimation'

const FRAMES = 36

/** Ankle over a pedal: forward along the top of the oval, back along the bottom. */
const pedalAt = (angle: number): Vec2 => [
  0.02 - 0.2 * Math.sin(angle),
  0.32 + 0.07 * Math.cos(angle),
]

/** Moving handle, opposite to the pedal on its side. */
const gripAt = (angle: number): Vec2 => [-0.36 + 0.12 * Math.sin(angle), 1.24]

export const elliptical: ExerciseAnimation = {
  catalogId: 'elliptical',
  frames: FRAMES,
  props: [{ kind: 'elliptical' }],
  // The feet ride flat ovals half a turn apart and never leave the pedals; each
  // handle comes back as the pedal on its side goes forward.
  keys: Array.from({ length: FRAMES }, (_, frame) => {
    const angle = (frame / FRAMES) * 2 * Math.PI
    return {
      t: frame / FRAMES,
      hip: [0.05, 1.06] satisfies Vec2,
      lean: [4, 0] satisfies Vec2,
      feet: { L: pedalAt(angle), R: pedalAt(angle + Math.PI) },
      foot: { L: 8 - 8 * Math.sin(angle), R: 8 + 8 * Math.sin(angle) },
      hands: { L: gripAt(angle), R: gripAt(angle + Math.PI) },
    }
  }),
}
