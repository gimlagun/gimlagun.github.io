import type { ExerciseAnimation } from '../exerciseAnimation'

export const preacherCurl: ExerciseAnimation = {
  catalogId: 'preacher-curl',
  frames: 48,
  props: [{ kind: 'bench', at: [-0.02, 0.6], angle: 48, length: 0.5 }],
  keys: [
    {
      t: 0.0,
      hip: [0.05, 0.75],
      lean: [20, 5],
      feet: [0, 0.09],
      hands: [-0.494, 0.786],
      bar: [-0.494, 0.786],
    },
    { t: 0.15, hands: [-0.566, 1.015], bar: [-0.566, 1.015] },
    { t: 0.3, hands: [-0.42, 1.206], bar: [-0.42, 1.206] },
    { t: 0.45, hands: [-0.208, 1.209], bar: [-0.208, 1.209] },
    { t: 0.55, hands: [-0.208, 1.209], bar: [-0.208, 1.209] },
  ],
}
