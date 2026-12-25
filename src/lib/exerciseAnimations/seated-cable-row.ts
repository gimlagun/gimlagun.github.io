import type { ExerciseAnimation } from '../exerciseAnimation'

export const seatedCableRow: ExerciseAnimation = {
  catalogId: 'seated-cable-row',
  frames: 60,
  props: [{ kind: 'rowStation' }, { kind: 'cable', at: [-1.0, 0.6] }, { kind: 'barEnd' }],
  keys: [
    // Seated tall, knees soft, arms extended to the handle.
    {
      t: 0.0,
      hip: [0.3, 0.25],
      lean: [6, 0],
      feet: [-0.5, 0.15],
      foot: -70,
      legBend: -1,
      hands: [-0.28, 0.62],
    },
    // Handle to the lower ribs, elbows back, chest tall.
    { t: 0.45, lean: [-4, 0], hands: [0.12, 0.58] },
    { t: 0.55, lean: [-4, 0], hands: [0.12, 0.58] },
  ],
}
