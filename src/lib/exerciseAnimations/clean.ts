import type { ExerciseAnimation } from '../exerciseAnimation'

export const clean: ExerciseAnimation = {
  catalogId: 'clean',
  frames: 144,
  props: [{ kind: 'barEnd' }],
  keys: [
    // Bar on the floor, hips high, back flat.
    {
      t: 0.0,
      hip: [0.12, 0.55],
      lean: [50, 15],
      feet: [0, 0.09],
      hands: [-0.15, 0.25],
      bar: [-0.15, 0.25],
      wrist: 8,
    },
    // Pull: extend hips, bar passes the knees.
    { t: 0.2, hip: [0, 0.92], lean: [8, 0], hands: [-0.12, 0.8], bar: [-0.12, 0.8], wrist: -9 },
    // Triple extension, shrug, elbows whip around.
    {
      t: 0.3,
      hip: [0, 0.98],
      lean: [-3, 0],
      feet: [0, 0.14],
      hands: [-0.1, 1.2],
      bar: [-0.1, 1.2],
      wrist: -91,
    },
    // Catch in a front-rack quarter squat.
    {
      t: 0.42,
      hip: [0.12, 0.5],
      lean: [12, 6],
      feet: [0, 0.09],
      hands: [-0.06, 1.06],
      bar: [-0.09, 1.0],
      wrist: -180,
    },
    // Stand tall with the bar racked.
    { t: 0.6, hip: [0, 0.92], lean: [0, 0], hands: [-0.06, 1.5], bar: [-0.08, 1.45] },
    { t: 0.75, hip: [0, 0.92], lean: [0, 0], hands: [-0.06, 1.5], bar: [-0.08, 1.45] },
    // Lower the bar back to the floor.
    {
      t: 0.85,
      hip: [0.1, 0.7],
      lean: [30, 10],
      hands: [-0.14, 0.7],
      bar: [-0.14, 0.7],
      wrist: -45,
    },
  ],
}
