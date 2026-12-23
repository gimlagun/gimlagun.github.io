import type { ExerciseAnimation } from '../exerciseAnimation'

export const hackSquat: ExerciseAnimation = {
  catalogId: 'hack-squat',
  frames: 72,
  // The tilted back pad of the machine: the carriage slides down along it.
  props: [{ kind: 'bench', at: [0.27, 0.4], angle: 110, length: 1.05 }],
  keys: [
    {
      t: 0.0,
      hip: [0.3, 0.9],
      lean: [-20, -20],
      feet: [0.08, 0.09],
      hands: [0.28, 1.0],
    },
    // Down to a parallel femur or deeper, back glued to the pad.
    { t: 0.45, hip: [0.13, 0.44], hands: [0.1, 0.62] },
    { t: 0.55, hip: [0.13, 0.44], hands: [0.1, 0.62] },
  ],
}
