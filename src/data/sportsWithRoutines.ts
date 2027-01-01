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

/** The sports with a page of their own (`/sports/...`): those with a ready-made plan. Padel and tennis share theirs. */
export const sportPageIds = [
  'running',
  'cycling',
  'swimming',
  'hiking',
  'football',
  'basketball',
  'climbing',
  'skiing',
  'surfing',
  'padel-and-tennis',
] as const

export type SportPageId = (typeof sportPageIds)[number]

/** The page of a sport, or nothing if it has none. */
export function sportPagePath(sport: SportId): string | undefined {
  const page = sport === 'padel' || sport === 'tennis' ? 'padel-and-tennis' : sport
  return sportPageIds.some((id) => id === page) ? `/sports/${page}` : undefined
}
