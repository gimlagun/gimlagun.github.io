import type { SportId } from './exercises'

/** Sports with routines written for them, not those that only have general routines with their tag. */
export const sportsWithRoutines = [
  'running',
  'cycling',
  'swimming',
  'rowing',
  'hiking',
  'padel',
  'tennis',
  'football',
  'basketball',
  'climbing',
  'skiing',
  'surfing',
  'martial-arts',
  'yoga',
] as const satisfies readonly SportId[]
