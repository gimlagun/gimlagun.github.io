import type { ExerciseAnimation } from '../exerciseAnimation'

export const hopAndHold: ExerciseAnimation = {
  catalogId: 'hop-and-hold',
  frames: 132,
  keys: [
    // Standing on one leg.
    {
      t: 0.0,
      hip: [0.2, 0.91],
      lean: [0, 0],
      feet: { L: [0.2, 0.09], R: [0.36, 0.34] },
      foot: { L: 0, R: 40 },
      armAngle: 0,
      elbowAngle: -20,
    },
    // Load the leg, arms back.
    {
      t: 0.12,
      hip: [0.27, 0.76],
      lean: [26, 6],
      feet: { L: [0.2, 0.09], R: [0.48, 0.3] },
      armAngle: 45,
    },
    // Push off the toes.
    {
      t: 0.18,
      hip: [0.08, 0.95],
      lean: [12, 2],
      feet: { L: [0.18, 0.16], R: [0.3, 0.36] },
      foot: { L: 50, R: 40 },
      armAngle: -60,
    },
    // Short flight.
    {
      t: 0.24,
      hip: [-0.1, 1.02],
      feet: { L: [-0.14, 0.27], R: [0.14, 0.42] },
      foot: { L: 10, R: 40 },
    },
    // Land on the same foot and absorb.
    {
      t: 0.3,
      hip: [-0.17, 0.87],
      lean: [18, 4],
      feet: { L: [-0.24, 0.09], R: [0.08, 0.34] },
      foot: { L: 0, R: 40 },
      armAngle: -45,
    },
    { t: 0.36, hip: [-0.15, 0.76], lean: [26, 6], feet: { L: [-0.24, 0.09], R: [0.1, 0.28] } },
    // Hold the landing still.
    { t: 0.66 },
    // Step back to the start.
    {
      t: 0.76,
      hip: [0.02, 0.86],
      lean: [6, 0],
      feet: { L: [-0.24, 0.09], R: [0.24, 0.09] },
      foot: { L: 0, R: 0 },
      armAngle: 0,
    },
    {
      t: 0.86,
      hip: [0.2, 0.91],
      lean: [0, 0],
      feet: { L: [0.06, 0.2], R: [0.22, 0.09] },
    },
    { t: 0.92, feet: { L: [0.2, 0.09], R: [0.22, 0.1] } },
  ],
}
