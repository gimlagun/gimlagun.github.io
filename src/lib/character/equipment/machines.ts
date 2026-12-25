// Machines.
import type { Area } from './types'

/** No hints yet: what this area needs from an exercise goes here. */
export type MachineHints = object

export const machines = {
  props: {
    chestPress: {},
    legPress: {},
    legExtension: {},
    legRoller: {},
    calfRaise: {},
    rower: {},
    rowStation: {},
    rowMachine: {},
    latPulldown: {},
    pecDeck: {},
    hipMachine: {},
    kneePad: {},
    bike: {},
    airBike: {},
    elliptical: {},
  },
} satisfies Area
