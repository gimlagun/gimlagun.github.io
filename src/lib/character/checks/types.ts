// What a scene declares about itself for the checks. The app never loads it.
import type { Side } from '../body'

/** A stretch of the loop. It may run over the end: from 0.9 to 0.1. The whole loop when left out. */
type During = { from?: number; to?: number }

/** `foot` is the whole sole, `toe` and `heel` its ends, `ball` the ball of the foot, `ankle` what stays
 * still when a foot turns round it, `hand` the wrist. */
export type Point =
  | `${'hand' | 'elbow' | 'foot' | 'toe' | 'heel' | 'ball' | 'ankle' | 'knee'}${Side}`
  | 'hip'
  | 'back'
  | 'head'
export type Part =
  `${'upper' | 'fore' | 'hand' | 'thigh' | 'shin' | 'shoe'}${Side}` | 'torso' | 'head'

export type Rule =
  /** A planted point slides, lifts or does not reach what it stands on. */
  | 'planted'
  /** A body part or equipment goes through the floor or the wall. */
  | 'floor'
  | 'wall'
  /** Two body parts, or a body part and equipment, go through each other. */
  | 'through'
  /** A hand leaves what it holds, or slides along it. */
  | 'hold'
  /** A joint moves too far or changes its speed too much in one frame, or an elbow or knee flips to
   * the other side of its limb. */
  | 'jump'
  /** A knee or elbow bends too far or the wrong way, or the spine turns too far. */
  | 'bend'
  /** A bone of an authored movement changes its length. */
  | 'bone'

export type SceneChecks = {
  /** Points that stay on one spot of the floor or of the equipment `on`. `on` can also be a body part,
   * such as a hand on a knee: then the point only has to stay in touch with it. */
  planted: ({ point: Point; on?: string } & During)[]
  /** Hands and what they hold: `ball`, `bell` or the name of the equipment. `slides` lets a hand
   * travel along a bar. */
  holds: ({ hand: Side; what: string; slides?: boolean } & During)[]
  /** Contacts that belong to the exercise, and how deep they may go in cm. The second part can also be
   * `ball`, `bell` or the name of equipment. */
  touching?: { parts: [Part, string]; upTo: number }[]
  /** Most cm a joint may move in one frame, for explosive exercises. */
  quick?: number
  /** Known findings, each with its reason. `todo` marks a real fault that waits for a fix. */
  accepted?: { rule: Rule; parts: string[]; upTo: number; why: string; todo?: true }[]
}

export type Finding = {
  rule: Rule
  /** The body part, or the pair, that is wrong. */
  part: string
  /** What is wrong with it. */
  what: string
  /** Loop time where it is worst, and the first and last time it shows. */
  t: number
  from: number
  to: number
  /** By how much, in cm or, for `bend`, in degrees. */
  amount: number
  unit: 'cm' | '°'
  /** Why the scene accepts it. */
  accepted?: string
  /** Accepted for now: a real fault that waits for a fix. */
  todo?: true
}
