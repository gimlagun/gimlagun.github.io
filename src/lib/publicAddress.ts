// Not `@/`: the build configuration reads this file too, and does not know the alias.
import {
  planAddressNames,
  routineAddressNames,
  sportAddressNames,
  type AddressNames,
} from '../data/addressNames'
import type { Language } from '@/i18n'

/**
 * The public pages have an address in each language: `/library/push-day` is `/es/rutinas/...` in
 * Spanish. The app only knows the English one, its path: `AddressRouter` changes one into the other.
 */
const addressNames: Record<string, AddressNames> = {
  '/': { es: '', eu: '' },
  '/library': { es: '/rutinas', eu: '/errutinak' },
  '/plans': { es: '/planes', eu: '/planak' },
  '/about': { es: '/acerca-de', eu: '/honi-buruz' },
  '/install': { es: '/instalar', eu: '/instalatu' },
  '/privacy': { es: '/privacidad', eu: '/pribatutasuna' },
  '/terms': { es: '/condiciones', eu: '/baldintzak' },
}
for (const [id, { es, eu }] of Object.entries(routineAddressNames)) {
  addressNames[`/library/${id}`] = { es: `/rutinas/${es}`, eu: `/errutinak/${eu}` }
}
for (const [id, { es, eu }] of Object.entries(planAddressNames)) {
  addressNames[`/plans/library/${id}`] = { es: `/planes/${es}`, eu: `/planak/${eu}` }
}
for (const [id, { es, eu }] of Object.entries(sportAddressNames)) {
  addressNames[`/sports/${id}`] = { es: `/deportes/${es}`, eu: `/kirolak/${eu}` }
}

const addresses = new Map(Object.entries(addressNames))
const paths = new Map(
  Object.entries(addressNames).flatMap(([path, { es, eu }]) => [
    [`/es${es}`, path],
    [`/eu${eu}`, path],
  ]),
)

/** The address of a path in a language. Screens that are not public have only one. */
export function publicAddress(path: string, language: string): string {
  const names = addresses.get(path)
  return names && (language === 'es' || language === 'eu') ? `/${language}${names[language]}` : path
}

/** The path of the app that an address opens. An unknown address is its own path. */
export function pathOfAddress(address: string): string {
  const trimmed = address.replace(/(.)\/+$/, '$1')
  return paths.get(trimmed) ?? (addresses.has(trimmed) ? trimmed : address)
}

/** The language that an address asks for. English addresses serve every language, so they ask for none. */
export function addressLanguage(address: string): Language | null {
  const [, prefix] = address.split('/')
  return prefix === 'es' || prefix === 'eu' ? prefix : null
}
