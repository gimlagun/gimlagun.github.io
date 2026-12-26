import type { ExerciseAnimation } from '../exerciseAnimation'

export const snatch: ExerciseAnimation = {
  catalogId: 'snatch',
  frames: 156,
  props: [{ kind: 'barEnd' }],
  keys: [
    // Wide grip, bar on the floor, hips high.
    {
      t: 0.0,
      hip: [0.14, 0.55],
      lean: [55, 15],
      feet: [0, 0.09],
      hands: [-0.17, 0.25],
      bar: [-0.17, 0.25],
    },
    { t: 0.2, hip: [0, 0.92], lean: [8, 0], hands: [-0.12, 0.8], bar: [-0.12, 0.8] },
    // Explosive extension, bar flies up close to the body.
    {
      t: 0.3,
      hip: [0, 0.98],
      lean: [-3, 0],
      feet: [0, 0.14],
      hands: [-0.1, 1.4],
      bar: [-0.1, 1.4],
    },
    // Catch overhead in a deep squat.
    {
      t: 0.45,
      hip: [0.12, 0.45],
      lean: [10, 5],
      feet: [0, 0.09],
      hands: [-0.03, 1.44],
      bar: [-0.03, 1.44],
    },
    // Stand with the bar locked overhead.
    { t: 0.62, hip: [0, 0.92], lean: [-3, 0], hands: [-0.03, 1.88], bar: [-0.03, 1.88] },
    { t: 0.78, hip: [0, 0.92], lean: [-3, 0], hands: [-0.03, 1.88], bar: [-0.03, 1.88] },
    // Drop the bar back to the floor.
    { t: 0.88, hip: [0.1, 0.7], lean: [30, 10], hands: [-0.14, 0.7], bar: [-0.14, 0.7] },
  ],
}
