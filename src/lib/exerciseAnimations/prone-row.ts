import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, lying face down with the head to the left: the elbows sweep
// out and down to the ribs. From the side they would hide behind the head.
export const proneRow: ExerciseAnimation = {
  catalogId: 'prone-row',
  frames: 72,
  view: 'top',
  keys: [
    // Arms reaching overhead.
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      armAngle: { L: 260, R: -80 },
      elbowAngle: 0,
      thighAngle: 90,
      foot: 180,
    },
    // Elbows to the ribs, forearms still pointing ahead. Squeeze, then reach back out.
    { t: 0.4, armAngle: { L: 130, R: 50 }, elbowAngle: { L: 130, R: -130 } },
    { t: 0.6 },
  ],
}
