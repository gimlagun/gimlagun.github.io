import type { ExerciseAnimation } from '../exerciseAnimation'

export const concentrationCurl: ExerciseAnimation = {
  catalogId: 'concentration-curl',
  frames: 84,
  load: 'dumbbell',
  loadSide: 'L',
  props: [{ kind: 'bench', at: [0.1, 0.45], length: 0.5 }],
  keys: [
    // Seated, leaning forward, working arm extended inside the thigh and the
    // other hand resting on its leg
    {
      t: 0.0,
      hip: [0.1, 0.5],
      lean: [45, 10],
      feet: [-0.4, 0.09],
      armAngle: { L: 10, R: 54 },
      elbowAngle: { L: -8, R: -133 },
    },
    // Curl toward the shoulder
    { t: 0.45, elbowAngle: { L: -140, R: -133 } },
    { t: 0.55, elbowAngle: { L: -140, R: -133 } },
  ],
}
