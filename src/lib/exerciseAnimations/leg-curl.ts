import type { ExerciseAnimation } from '../exerciseAnimation'

export const legCurl: ExerciseAnimation = {
  catalogId: 'leg-curl',
  frames: 60,
  props: [{ kind: 'bench', at: [0.2, 0.4], length: 0.9 }, { kind: 'legRoller' }],
  hand: 'fist',
  keys: [
    // Lying face down, hands on the handles below the pad, legs straight with
    // the roller behind the ankles and the toes pointing to the floor.
    {
      t: 0.0,
      hip: [0, 0.49],
      lean: [90, 0],
      thighAngle: 90,
      kneeAngle: 3,
      foot: 90,
      hands: [-0.64, 0.28],
    },
    // Curl the heels toward the glutes.
    { t: 0.45, kneeAngle: 135, foot: 222 },
    { t: 0.55, kneeAngle: 135, foot: 222 },
  ],
}
