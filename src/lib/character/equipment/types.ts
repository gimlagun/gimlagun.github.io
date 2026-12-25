import type { ExerciseAnimation, ExerciseProp, Skeleton } from '@/lib/exerciseAnimation'
import type { Body } from '../body'
import type { FurnitureHints } from './furniture'
import type { LineHints } from './lines'
import type { MachineHints } from './machines'
import type { WeightHints } from './weights'

export type View = 'side' | 'front'
export type Load = NonNullable<ExerciseAnimation['load']>
export type PropKind = ExerciseProp['kind']
type PropOf<K extends PropKind> = Extract<ExerciseProp, { kind: K }>

/** What a side view cannot tell. Each area declares its own hints in its own file. */
export type LiftHints = WeightHints &
  FurnitureHints &
  LineHints &
  MachineHints & {
    /** How far each hand is from the middle, for a wide or a narrow grip. */
    handsOut?: number
  }

/** A converted figure at one moment, before it gets its equipment. */
export type Figure = {
  animation: ExerciseAnimation
  t: number
  hints: LiftHints
  /** The mannequin's side view. For its front view call `frontSkeletonAt(animation, t)`. */
  skeleton: Skeleton
  body: Body
}

export type Equipment = Pick<Body, 'ball' | 'bell' | 'gear'>

/** How one kind of equipment is drawn. Without a function for a view, it blocks the conversion. */
export type Drawn<Item> = {
  side?: (item: Item, figure: Figure) => Equipment
  front?: (item: Item, figure: Figure) => Equipment
  /** Names a variant that is not drawn yet, such as a tilted bench. */
  lacks?: (item: Item, animation: ExerciseAnimation) => string | undefined
}

/** The equipment of one file. */
export type Area = {
  props: { [K in PropKind]?: Drawn<PropOf<K>> }
  loads?: { [K in Load]?: Drawn<K> }
  /** The barbell of `bar` and `barInHands`. */
  bar?: Drawn<'bar'>
  /** The `band` of an animation, from the feet to the hands or shoulders. */
  band?: Drawn<NonNullable<ExerciseAnimation['band']>>
}
export type AllProps = { [K in PropKind]: Drawn<PropOf<K>> }
