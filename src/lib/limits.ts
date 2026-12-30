/**
 * Upper limits for what a routine can prescribe. Far above real training, they keep a typo or a
 * bad import from building a workout the browser cannot handle.
 */
export const MAX_SETS = 100
/** Reps, meters, seconds or kcal of one set. */
export const MAX_TARGET_VALUE = 100_000
export const MAX_SECONDS = 86_400
export const MAX_WEIGHT_KG = 1000
/** Characters of the note of an exercise: a cue, not a paragraph. */
export const MAX_NOTE_LENGTH = 200
