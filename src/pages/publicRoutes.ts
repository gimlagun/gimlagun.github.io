import { matchPath } from 'react-router-dom'
import { lazyPage } from '@/lib/lazyPage'

/**
 * The pages whose content is already in the HTML that the build writes (`tools/prerender.tsx`).
 * The home has it too, but its code is in the entry chunk and there is nothing to load.
 */
export const publicRoutes = [
  { path: '/library', Page: lazyPage(async () => (await import('./LibraryPage')).LibraryPage) },
  {
    path: '/library/:routineId',
    Page: lazyPage(async () => (await import('./LibraryRoutinePage')).LibraryRoutinePage),
  },
  { path: '/plans', Page: lazyPage(async () => (await import('./PlansPage')).PlansPage) },
  {
    path: '/plans/library/:libraryPlanId',
    Page: lazyPage(async () => (await import('./LibraryPlanPage')).LibraryPlanPage),
  },
  {
    path: '/sports/:sportId',
    Page: lazyPage(async () => (await import('./SportPage')).SportPage),
  },
  { path: '/about', Page: lazyPage(async () => (await import('./AboutPage')).AboutPage) },
  { path: '/install', Page: lazyPage(async () => (await import('./InstallPage')).InstallPage) },
  { path: '/privacy', Page: lazyPage(async () => (await import('./PrivacyPage')).PrivacyPage) },
  { path: '/terms', Page: lazyPage(async () => (await import('./TermsPage')).TermsPage) },
]

/** Loads the code of the public page at an address, so that its first render is the whole page. */
export async function preloadPublicPage(pathname: string): Promise<void> {
  await publicRoutes.find(({ path }) => matchPath(path, pathname))?.Page.preload()
}
