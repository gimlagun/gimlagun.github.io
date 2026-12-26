import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from the side of the body, like the side plank: forearm on the floor, the
// top leg straight with its foot on the bench, the bottom leg hanging under it,
// and the hips lowered and then lifted into a straight line. The torso lean
// follows the hips so the propping shoulder stays put.
export const copenhagenPlank: ExerciseAnimation = {
  catalogId: 'copenhagen-plank',
  frames: 144,
  view: 'front',
  props: [{ kind: 'bench', at: [0.88, 0.43], length: 0.15 }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.38],
      lean: [0, 0],
      leanSide: 68,
      // The propping forearm points at the camera, so it looks short; the free
      // arm reaches up.
      armAngle: { L: 180, R: 0 },
      elbowAngle: { L: 0, R: -80 },
      legAbduct: { L: 95, R: -65 },
    },
    { t: 0.4, hip: [0, 0.47], leanSide: 80, legAbduct: { L: 89, R: -65 } },
    { t: 0.55, hip: [0, 0.47] },
  ],
}
