// Not `@/`: the build configuration reads this file too, and does not know the alias.
import { planTitles, routineTitles, sportTitles } from '../data/pageTitles'
import type { LocalizedText } from '../data/exercises'
import type { Language } from '@/i18n'

/** The public pages whose title is a text of the app, because their heading is a slogan or too short. */
export const pageTitleKeys: Record<string, string> = {
  '/': 'landing.pageTitle',
  '/library': 'library.pageTitle',
  '/plans': 'plans.pageTitle',
}

const titles = new Map<string, LocalizedText>([
  ...Object.entries(routineTitles).map(([id, title]) => [`/library/${id}`, title] as const),
  ...Object.entries(planTitles).map(([id, title]) => [`/plans/library/${id}`, title] as const),
  ...Object.entries(sportTitles).map(([id, title]) => [`/sports/${id}`, title] as const),
])

/** The title of a library routine, a ready-made plan or a sport, by its path. Other pages have none here. */
export function libraryPageTitle(path: string, language: string): string | undefined {
  return titles.get(path)?.[language as Language]
}
