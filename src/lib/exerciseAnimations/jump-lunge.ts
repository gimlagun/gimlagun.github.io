import type { ExerciseAnimation } from '../exerciseAnimation'

export const jumpLunge: ExerciseAnimation = {
  catalogId: 'jump-lunge',
  frames: 84,
  keys: [
    // Bottom of the lunge.
    {
      t: 0.0,
      hip: [0.1, 0.54],
      lean: [9, 3],
      feet: { L: [-0.28, 0.09], R: [0.32, 0.19] },
      foot: { L: 0, R: 70 },
      armAngle: 25,
      elbowAngle: -35,
    },
    // Drive up onto the toes, swinging the arms.
    {
      t: 0.13,
      hip: [0.04, 0.96],
      lean: [3, 0],
      feet: { L: [-0.12, 0.15], R: [0.16, 0.17] },
      foot: { L: 45, R: 55 },
      armAngle: -80,
    },
    // Airborne: the legs scissor past each other.
    {
      t: 0.25,
      hip: [0.02, 1.25],
      feet: { L: [0.08, 0.5], R: [-0.08, 0.42] },
      foot: { L: 25, R: 25 },
      armAngle: -150,
    },
    // Land on the toes, the other foot in front.
    {
      t: 0.37,
      hip: [0.04, 0.9],
      feet: { L: [0.18, 0.17], R: [-0.14, 0.15] },
      foot: { L: 55, R: 45 },
      armAngle: -60,
    },
    // Bottom of the lunge.
    {
      t: 0.5,
      hip: [0.1, 0.54],
      lean: [9, 3],
      feet: { L: [0.32, 0.19], R: [-0.28, 0.09] },
      foot: { L: 70, R: 0 },
      armAngle: 25,
    },
    // Drive up onto the toes, swinging the arms.
    {
      t: 0.63,
      hip: [0.04, 0.96],
      lean: [3, 0],
      feet: { L: [0.16, 0.17], R: [-0.12, 0.15] },
      foot: { L: 55, R: 45 },
      armAngle: -80,
    },
    // Airborne: the legs scissor past each other.
    {
      t: 0.75,
      hip: [0.02, 1.25],
      feet: { L: [-0.08, 0.42], R: [0.08, 0.5] },
      foot: { L: 25, R: 25 },
      armAngle: -150,
    },
    // Land on the toes, the other foot in front.
    {
      t: 0.87,
      hip: [0.04, 0.9],
      feet: { L: [-0.14, 0.15], R: [0.18, 0.17] },
      foot: { L: 45, R: 55 },
      armAngle: -60,
    },
  ],
}
