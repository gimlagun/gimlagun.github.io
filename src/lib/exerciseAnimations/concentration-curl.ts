import type { ExerciseAnimation } from '../exerciseAnimation'

export const concentrationCurl: ExerciseAnimation = {
  catalogId: 'concentration-curl',
  frames: 48,
  load: 'dumbbell',
  loadSide: 'L',
  props: [{ kind: 'bench', at: [0.1, 0.45], length: 0.5 }],
  keys: [
    // Seated, leaning forward, working arm hanging inside the thigh
    {
      t: 0.0,
      hip: [0.1, 0.5],
      lean: [45, 10],
      feet: { L: [-0.4, 0.09], R: [-0.4, 0.09] },
      hands: { L: [-0.15, 0.3], R: [-0.28, 0.58] },
    },
    // Curl toward the shoulder
    { t: 0.45, hands: { L: [-0.3, 0.75], R: [-0.28, 0.58] } },
    { t: 0.55, hands: { L: [-0.3, 0.75], R: [-0.28, 0.58] } },
  ],
}
