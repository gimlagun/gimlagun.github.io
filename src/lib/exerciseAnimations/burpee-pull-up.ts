import type { ExerciseAnimation } from '../exerciseAnimation'

export const burpeePullUp: ExerciseAnimation = {
  catalogId: 'burpee-pull-up',
  frames: 156,
  props: [{ kind: 'pullupBar' }],
  keys: [
    // Hang from the bar after the jump.
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
    // Pull the chin over the bar.
    { t: 0.12, hip: [0.04, 1.45], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
    { t: 0.2, hip: [0.04, 1.45], hands: [0, 2.05], lean: [-6, 0], feet: [0.05, 0.68] },
    // Let go and drop: the feet reach the floor as the hands leave the bar.
    { t: 0.25, hip: [0.02, 1.0], hands: [0.02, 1.5], feet: [0, 0.18], lean: [0, 0] },
    // Land and fold into the burpee.
    {
      t: 0.3,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [0.05, 0.86],
      thighAngle: 0,
      kneeAngle: 0,
    },
    { t: 0.38, hip: [0.06, 0.45], lean: [72, 8], hands: [-0.45, 0.07] },
    // Airborne: hips up while the feet travel.
    { t: 0.44, hip: [0, 0.55], lean: [84, 0], feet: [0.4, 0.26], foot: 55 },
    { t: 0.5, hip: [-0.013, 0.447], lean: [71.9, 0], feet: [0.77, 0.19], foot: 70 },
    { t: 0.58, hip: [-0.049, 0.299], lean: [82.4, 0] },
    { t: 0.66, hip: [-0.013, 0.447], lean: [71.9, 0] },
    { t: 0.71, hip: [0, 0.55], lean: [84, 0], feet: [0.45, 0.26], foot: 55 },
    // Feet in, jump up and grab the bar.
    { t: 0.76, hip: [0.06, 0.45], lean: [72, 8], feet: [0.12, 0.09], foot: 0 },
    { t: 0.88, hip: [0, 1.05], lean: [0, 0], hands: [0, 2.05], feet: [0, 0.23] },
    { t: 0.95, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
  ],
}
