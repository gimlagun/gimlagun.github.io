import type { ExerciseAnimation } from '../exerciseAnimation'

export const straightLegTableRow: ExerciseAnimation = {
  catalogId: 'straight-leg-table-row',
  frames: 60,
  props: [{ kind: 'table', at: [-0.22, 0.78], width: 1.1 }],
  keys: [
    {
      // Hanging under the near edge of the table: arms straight, one line from the head to the
      // heels. The hands and the heels never move.
      t: 0.0,
      hip: [0.27, 0.2],
      lean: [82, 0],
      hands: [-0.2, 0.8],
      wrist: 180,
      feet: [1.08, 0.06],
      foot: -90,
      legBend: 1,
      armBend: -1,
    },
    // The chest rises to the edge as the elbows bend down and back.
    { t: 0.45, hip: [0.31, 0.38], lean: [66, 0] },
    { t: 0.55 },
  ],
}
