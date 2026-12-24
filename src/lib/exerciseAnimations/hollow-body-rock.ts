import type { ExerciseAnimation } from '../exerciseAnimation'

// The hollow shape stays rigid and see-saws on the lower back: the shoulders
// rise as the legs drop, so chest, arms and legs all turn by the same angle.
export const hollowBodyRock: ExerciseAnimation = {
  catalogId: 'hollow-body-rock',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [-0.04, 0.1],
      lean: [72, -10],
      // Straight arms by the ears, fingers leading away from the head.
      armAngle: -120,
      elbowAngle: 0,
      thighAngle: 88,
      kneeAngle: 4,
      // Pointed toes.
      foot: 192,
    },
    { t: 0.5, hip: [0.04, 0.1], lean: [87, -10], armAngle: -105, thighAngle: 103, foot: 207 },
  ],
}
