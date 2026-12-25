import type { ExerciseAnimation } from '../exerciseAnimation'

export const frontLever: ExerciseAnimation = {
  catalogId: 'front-lever',
  frames: 144,
  props: [{ kind: 'pullupBar' }],
  keys: [
    {
      t: 0.0,
      hip: [0.45, 1.5],
      lean: [84, 0],
      hands: [0, 2.05],
      thighAngle: 85,
      kneeAngle: 3,
      // Toes pointed along the legs: the front lever faces up, unlike the
      // back lever where they point down.
      foot: 170,
    },
    { t: 0.5, hip: [0.45, 1.46], thighAngle: 83 },
    { t: 0.6, hip: [0.45, 1.46], thighAngle: 83 },
  ],
}
