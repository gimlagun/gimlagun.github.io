import type { ExerciseAnimation } from '../exerciseAnimation'

export const bearCrawl: ExerciseAnimation = {
  catalogId: 'bear-crawl',
  frames: 48,
  keys: [
    {
      // Right hand and left foot mid-swing, lifted over the floor.
      t: 0.0,
      hip: [0.05, 0.58],
      lean: [92, 3],
      hands: { L: [-0.4, 0.06], R: [-0.4, 0.15] },
      feet: { L: [0.42, 0.18], R: [0.42, 0.14] },
      foot: 40,
      wrist: 0,
    },
    {
      // Right hand and left foot plant forward; left hand and right foot at the back.
      t: 0.25,
      hip: [0.07, 0.565],
      hands: { L: [-0.3, 0.06], R: [-0.5, 0.06] },
      feet: { L: [0.35, 0.14], R: [0.49, 0.14] },
    },
    {
      // Mirrored swing: left hand and right foot lifted.
      t: 0.5,
      hip: [0.05, 0.58],
      hands: { L: [-0.4, 0.15], R: [-0.4, 0.06] },
      feet: { L: [0.42, 0.14], R: [0.42, 0.18] },
    },
    {
      // Mirrored plant: left hand and right foot forward, right hand and left foot back.
      t: 0.75,
      hip: [0.03, 0.565],
      hands: { L: [-0.5, 0.06], R: [-0.3, 0.06] },
      feet: { L: [0.49, 0.14], R: [0.35, 0.14] },
    },
  ],
}
