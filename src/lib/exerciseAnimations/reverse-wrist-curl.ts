import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseWristCurl: ExerciseAnimation = {
  catalogId: 'reverse-wrist-curl',
  frames: 54,
  load: 'dumbbell-end',
  props: [{ kind: 'bench', at: [0.1, 0.45], length: 0.5 }],
  keys: [
    // Seated, forearms on the thighs with the palms down, the hands hanging past the knees.
    {
      t: 0.0,
      hip: [0.1, 0.5],
      lean: [50, 10],
      feet: [-0.4, 0.09],
      hands: [-0.5, 0.58],
      wrist: 70,
    },
    // Lift the knuckles; the wrist extends less than it flexes.
    { t: 0.4, wrist: -40 },
    { t: 0.55, wrist: -40 },
  ],
}
