import type { ExerciseAnimation } from '../exerciseAnimation'

export const cableCrunch: ExerciseAnimation = {
  catalogId: 'cable-crunch',
  frames: 48,
  props: [{ kind: 'cable', at: [0.5, 2.0] }],
  keys: [
    // Kneeling upright, rope held beside the head
    {
      t: 0.0,
      hip: [0.2, 0.55],
      lean: [0, 0],
      feet: [0.62, 0.06],
      // Shins and laces rest on the floor.
      foot: 180,
      hands: [-0.05, 1.45],
    },
    // Crunch: round the spine down toward the knees
    { t: 0.45, hip: [0.3, 0.5], lean: [85, 60], hands: [-0.3, 0.8] },
    { t: 0.55, hip: [0.3, 0.5], lean: [85, 60], hands: [-0.3, 0.8] },
  ],
}
