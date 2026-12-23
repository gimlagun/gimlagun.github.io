import type { ExerciseAnimation } from '../exerciseAnimation'

// Quadruped rotation: thread the arm under the chest, open it to the ceiling,
// hold, and come back. The arms are driven by angle so the moving one sweeps an
// arc; the chest rises as it turns, which keeps the supporting hand planted.
export const thoracicRotation: ExerciseAnimation = {
  catalogId: 'thoracic-rotation',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.5],
      lean: [83, 0],
      armAngle: { L: 35, R: 0 },
      elbowAngle: { L: 30, R: 0 },
      feet: [0.43, 0.06],
      foot: 180,
      twist: -20,
      wrist: 0,
    },
    { t: 0.4, lean: [70, 0], armAngle: { L: -180, R: 0 }, elbowAngle: { L: 0, R: 0 }, twist: 60 },
    { t: 0.6 },
  ],
}
