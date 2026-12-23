import type { ExerciseAnimation } from '../exerciseAnimation'

export const wristCurl: ExerciseAnimation = {
  catalogId: 'wrist-curl',
  frames: 48,
  load: 'dumbbell-end',
  props: [{ kind: 'bench', at: [0.1, 0.45], length: 0.5 }],
  keys: [
    // Seated, forearms resting on the thighs, wrists extended over the knees, hands dropped
    {
      t: 0.0,
      hip: [0.1, 0.5],
      lean: [50, 10],
      feet: [-0.4, 0.09],
      hands: [-0.5, 0.58],
      wrist: 65,
    },
    // Curl the wrists up
    { t: 0.45, wrist: -65 },
    { t: 0.55, wrist: -65 },
  ],
}
