import type { AmountRange, Exercise } from './blockModel'
import type { BlockPreset } from './blockPreset'
import { catalogExercise } from './exerciseRef'

/**
 * The recorded clips that say each piece of the voice guide. What has no clip, such as 250
 * reps, is not said: it is on the screen. `voicePack.test.ts` checks that the rest is there.
 */

/** The set phrases. */
export const phraseClips = [
  'say-on',
  'say-first',
  'say-next',
  'say-next-exercise',
  'say-rest',
  'say-get-ready',
  'say-press-start',
  'say-switch',
  'say-ten-seconds',
  'say-halfway',
  'say-one-minute',
  'say-finish',
  'say-time-cap',
  'say-as-many',
  'say-as-long',
  'say-new-weight',
  'say-per-side',
  'say-left',
  'say-right',
  'say-last-set',
  'say-last-round',
  'say-or-more',
  'say-and',
  'say-reps-between',
  'say-kind-amrap',
  'say-kind-emom',
  'say-kind-for-time',
  'say-kind-ladder',
  'say-kind-circuit',
] as const

export type PhraseClip = (typeof phraseClips)[number]

/** Stands for an exercise with a name of the user's own, which no clip can say. */
export const UNNAMED_CLIP: PhraseClip = 'say-next-exercise'

/** Reps and numbers of a list. */
export const MAX_NUMBER = 100
/** A range up to here is one clip, and up to `MAX_JOINED_RANGE` two without a pause. */
export const MAX_RANGE = 20
export const MAX_JOINED_RANGE = 50
/** "Set 2 of 3" is one clip up to here. Longer work joins two. */
export const MAX_WHOLE_TOTAL = 10
export const MAX_TOTAL = { set: 30, round: 60 } as const

const hasNumber = (value: number | null): value is number =>
  value !== null && Number.isInteger(value) && value >= 1 && value <= MAX_NUMBER

export function exerciseClip({ ref }: Pick<Exercise, 'ref'>): string {
  const catalog = ref.source === 'catalog' && ref.name === null ? catalogExercise(ref) : undefined
  return catalog ? `ex-${catalog.id}` : UNNAMED_CLIP
}

export const repClips = (reps: number): string[] => (hasNumber(reps) ? [`reps-${reps}`] : [])

export function rangeClips({ min, max }: AmountRange): string[] {
  if (!hasNumber(min) || (max !== null && !hasNumber(max))) {
    return []
  }
  if (max === null) {
    return [`reps-${min}`, 'say-or-more']
  }
  if (min >= max) {
    return [`reps-${max}`]
  }
  if (max <= MAX_RANGE) {
    return [`range-${min}-${max}`]
  }
  return max <= MAX_JOINED_RANGE
    ? [`from-${min}`, `to-${max}`]
    : [`num-${min}`, 'say-and', `num-${max}`, 'say-reps-between']
}

/** "21, 15, 9 reps". */
export function schemeClips(reps: (number | null)[]): string[] {
  return reps.every(hasNumber)
    ? reps.map((value, index) => `${index === reps.length - 1 ? 'reps' : 'num'}-${value}`)
    : []
}

export function roundClips(
  kind: 'set' | 'round',
  { number, total }: { number: number; total: number },
): string[] {
  if (number === total) {
    return [`say-last-${kind}`]
  }
  if (total <= MAX_WHOLE_TOTAL) {
    return [`${kind}-${number}-of-${total}`]
  }
  return total <= MAX_TOTAL[kind] ? [`${kind}-${number}`, `of-${total}`] : []
}

export const kindClips: Record<BlockPreset, PhraseClip[]> = {
  sets: [],
  interval: [],
  amrap: ['say-kind-amrap'],
  emom: ['say-kind-emom'],
  forTime: ['say-kind-for-time'],
  ladder: ['say-kind-ladder'],
  circuit: ['say-kind-circuit'],
}
