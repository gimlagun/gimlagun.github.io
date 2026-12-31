import { useContext, useEffect, useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  parsePath,
  UNSAFE_LocationContext as LocationContext,
  UNSAFE_NavigationContext as NavigationContext,
  useLocation,
  useNavigationType,
  type To,
} from 'react-router-dom'
import { pathOfAddress, publicAddress } from '@/lib/publicAddress'

/**
 * Between the router and the app: the app reads and links to its own paths (`/library`), and the
 * browser shows the address in the language on screen (`/es/rutinas`). Routes and links need to know
 * nothing about it.
 */
export function AddressRouter({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigation = useContext(NavigationContext)
  const location = useLocation()
  const navigationType = useNavigationType()

  // The same object until there is a navigation: a change of language is not one.
  const inside = useMemo(
    () => ({
      navigationType,
      location: { ...location, pathname: pathOfAddress(location.pathname) },
    }),
    [location, navigationType],
  )

  const translated = useMemo(() => {
    const { navigator } = navigation
    const toAddress = (to: To): To => {
      const parts = typeof to === 'string' ? parsePath(to) : to
      return parts.pathname === undefined
        ? to
        : { ...parts, pathname: publicAddress(parts.pathname, language) }
    }
    return {
      ...navigation,
      navigator: {
        ...navigator,
        createHref: (to: To) => navigator.createHref(toAddress(to)),
        push: (to: To, ...rest: [unknown?]) => navigator.push(toAddress(to), ...rest),
        replace: (to: To, ...rest: [unknown?]) => navigator.replace(toAddress(to), ...rest),
      },
    }
  }, [navigation, language])

  // The first page can come in another language than the one the user chose, which can also change.
  const address = publicAddress(inside.location.pathname, language)
  useEffect(() => {
    const { pathname, search, hash } = window.location
    if (pathname !== address && pathOfAddress(pathname) === pathOfAddress(address)) {
      window.history.replaceState(window.history.state, '', address + search + hash)
    }
  }, [address])

  return (
    <NavigationContext.Provider value={translated}>
      <LocationContext.Provider value={inside}>{children}</LocationContext.Provider>
    </NavigationContext.Provider>
  )
}
