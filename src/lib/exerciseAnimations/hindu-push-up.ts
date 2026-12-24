import type { ExerciseAnimation } from '../exerciseAnimation'

export const hinduPushUp: ExerciseAnimation = {
  catalogId: 'hindu-push-up',
  frames: 84,
  keys: [
    // Downward dog: an inverted V with straight arms, back and legs.
    {
      t: 0.0,
      hip: [0, 0.78],
      lean: [136, 0],
      hands: [-0.69, 0.06],
      feet: [0.5, 0.12],
      foot: 40,
      wrist: 0,
    },
    // Dive down and forward, the chest skimming low between the hands.
    { t: 0.22, hip: [-0.2, 0.33], lean: [100, 0] },
    // Sweep through to upward dog: hips low, chest up, arms straight.
    { t: 0.45, hip: [-0.3, 0.22], lean: [38, 0] },
    { t: 0.55 },
    // Push the hips back and up to the start.
    { t: 0.78, hip: [-0.12, 0.5], lean: [115, 0] },
  ],
}
