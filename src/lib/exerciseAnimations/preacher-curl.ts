import type { ExerciseAnimation } from '../exerciseAnimation'

export const preacherCurl: ExerciseAnimation = {
  catalogId: 'preacher-curl',
  frames: 84,
  barInHands: true,
  props: [{ kind: 'preacherBench' }],
  keys: [
    // Seated, upper arms on the pad, elbows extended
    {
      t: 0.0,
      hip: [0.05, 0.55],
      lean: [20, 5],
      feet: [-0.32, 0.09],
      armAngle: -43,
      elbowAngle: -5,
    },
    // Curl up with the upper arms resting on the pad
    { t: 0.45, elbowAngle: -125 },
    { t: 0.55, elbowAngle: -125 },
  ],
}
