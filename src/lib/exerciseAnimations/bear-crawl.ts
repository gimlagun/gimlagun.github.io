import type { ExerciseAnimation } from '../exerciseAnimation'

export const bearCrawl: ExerciseAnimation = {
  catalogId: 'bear-crawl',
  frames: 48,
  keys: [
    {
      t: 0.0,
      hip: [0.05, 0.5],
      lean: [80, 0],
      hands: [-0.4, 0.06],
      feet: [0.45, 0.09],
      foot: 0,
    },
    {
      t: 0.25,
      hip: [0.02, 0.48],
      hands: { L: [-0.25, 0.06], R: [-0.5, 0.06] },
      feet: { L: [0.35, 0.12], R: [0.5, 0.09] },
    },
    { t: 0.5, hip: [0.05, 0.5], hands: [-0.4, 0.06], feet: [0.45, 0.09] },
    {
      t: 0.75,
      hip: [0.08, 0.47],
      hands: { L: [-0.5, 0.06], R: [-0.25, 0.06] },
      feet: { L: [0.5, 0.09], R: [0.35, 0.12] },
    },
  ],
}
