import type { ExerciseAnimation } from '../exerciseAnimation'

export const tableRow: ExerciseAnimation = {
  catalogId: 'table-row',
  frames: 60,
  props: [{ kind: 'table', at: [-0.22, 0.78], width: 1.1 }],
  keys: [
    {
      // Hanging under the near edge of the table: arms straight up, hips
      // lifted, knees bent with the feet flat. The hands never move.
      t: 0.0,
      hip: [0.23, 0.3],
      lean: [95, 0],
      hands: [-0.2, 0.8],
      wrist: 180,
      feet: [0.7, 0.09],
      foot: 180,
      legBend: 1,
      armBend: -1,
    },
    // The chest rises to the edge as the elbows bend down and back.
    { t: 0.45, hip: [0.2, 0.45], lean: [72, 0] },
    { t: 0.55 },
  ],
}
