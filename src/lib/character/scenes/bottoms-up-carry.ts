import { bellInHand, carried, carryChecks } from '../carries'

// The elbow bent in front of the ribs, the forearm upright and the bell balanced right above the fist, in one
// line with it. The eyes watch it. Seen almost
// from the side, or it would hide the face.
const camera = { yaw: 14, pitch: 8 }
export const scene = carried({
  shows: 'left',
  hands: { L: [0.24, 0.23, 0.04] },
  elbows: { L: [-0.6, -0.1, -1] },
  face: { yaw: 16 },
  gear: bellInHand((fore) => fore, camera),
  camera,
})

export const checks = carryChecks([{ hand: 'L', what: 'kettlebell' }])
