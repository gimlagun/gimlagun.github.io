import type { ExerciseAnimation } from '../exerciseAnimation'

export const cableCurl: ExerciseAnimation = {
  catalogId: 'cable-curl',
  frames: 48,
  props: [{ kind: 'cable', at: [-0.7, 0.12] }],
  keys: [
    // Standing facing a low pulley, arms extended
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: -8, elbowAngle: -5 },
    // Curl all the way up with the elbows pinned to the sides
    { t: 0.45, elbowAngle: -137, lean: [-3, 0] },
    { t: 0.55, elbowAngle: -137, lean: [-3, 0] },
  ],
}
