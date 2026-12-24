import type { ExerciseAnimation } from '../exerciseAnimation'

export const benchThoracicExtension: ExerciseAnimation = {
  catalogId: 'bench-thoracic-extension',
  frames: 96,
  props: [{ kind: 'bench', at: [-0.2, 0.45], length: 0.3 }],
  keys: [
    {
      // Kneeling facing the bench, elbows on it, hips over the knees.
      t: 0.0,
      hip: [0.4, 0.47],
      lean: [55, 45],
      feet: [0.83, 0.06],
      hands: [-0.35, 0.5],
      legBend: -1,
      // Shins and laces rest on the floor.
      foot: 180,
    },
    // The hips sit back and the chest sinks toward the floor, arching the upper back.
    { t: 0.5, hip: [0.5, 0.47], lean: [65, 90], hands: [-0.35, 0.5] },
    { t: 0.6, hip: [0.5, 0.47], lean: [65, 90], hands: [-0.35, 0.5] },
  ],
}
