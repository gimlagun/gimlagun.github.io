import type { ExerciseAnimation } from '../exerciseAnimation'

export const legExtension: ExerciseAnimation = {
  catalogId: 'leg-extension',
  frames: 60,
  props: [{ kind: 'legExtension' }],
  keys: [
    // Seated, thighs on the seat, shins hanging, hands on the side handles.
    {
      t: 0.0,
      hip: [0, 0.52],
      lean: [-5, -5],
      thighAngle: -90,
      kneeAngle: 90,
      hands: [-0.1, 0.5],
      foot: 'follow',
    },
    // Extend the knees until the legs are straight; the thigh stays on the seat.
    { t: 0.4, kneeAngle: 3 },
    { t: 0.55, kneeAngle: 3 },
  ],
}
