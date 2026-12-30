import { bellInHand, carried, carryChecks, onForearm } from '../carries'

// The fist by the collarbone, the elbow close to the ribs and the bell on the outside of the forearm.
export const scene = carried({
  shows: 'left',
  hands: { L: [0.15, 0.15, 0.02] },
  elbows: { L: [-0.1, -0.35, -1] },
  gear: bellInHand(onForearm),
})

export const checks = carryChecks([{ hand: 'L', what: 'kettlebell' }])
