/** The result keys of exercises the user typed (`exerciseKey`) carry the name itself. */
const TYPED_PREFIX = 'name:'

/** FNV-1a: short, and the same on every visit. */
function hash(text: string): string {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193) >>> 0
  }

  return value.toString(36)
}

/**
 * The part of the address that stands for an exercise: its catalog id, or a code for one the user
 * typed. What they typed never goes in an address, which the browser may send to the host.
 */
export function exerciseSlug(key: string): string {
  return key.startsWith(TYPED_PREFIX) ? `own-${hash(key)}` : encodeURIComponent(key)
}

/** Address of the progress of one exercise. */
export function exercisePath(key: string): string {
  return `/progress/${exerciseSlug(key)}`
}

/** The element of an exercise in the list of Progress, to return to it. */
export function exerciseRowId(key: string): string {
  return `exercise-${exerciseSlug(key)}`
}
