import type { ExerciseAnimation } from '../exerciseAnimation'

// Front view: straight arms at chest height, held out in front at shoulder width, open into a T.
// The forward reach is foreshortened, so the start shows mostly the hands.
export const bandPullApart: ExerciseAnimation = {
  catalogId: 'band-pull-apart',
  frames: 48,
  view: 'front',
  props: [{ kind: 'band' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      // Abducted a quarter turn, the arm angle swings the arm horizontally: -90
      // points at the viewer and 0 out to the side.
      armAbduct: 90,
      armAngle: -72,
      elbowAngle: 0,
    },
    { t: 0.45, armAngle: 0 },
    { t: 0.55, armAngle: 0 },
  ],
}
