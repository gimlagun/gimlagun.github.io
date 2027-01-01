// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { planAddressNames, routineAddressNames, sportAddressNames } from '@/data/addressNames'
import { defaultRoutines } from '@/data/defaultRoutines'
import { libraryPlans } from '@/data/libraryPlans'
import { sportPageIds } from '@/data/sportsWithRoutines'
import { addressLanguage, pathOfAddress, publicAddress } from './publicAddress'

const paths = [
  '/',
  '/library',
  '/plans',
  '/about',
  '/install',
  '/privacy',
  '/terms',
  ...defaultRoutines.map(({ id }) => `/library/${id}`),
  ...libraryPlans.map(({ id }) => `/plans/library/${id}`),
  ...sportPageIds.map((id) => `/sports/${id}`),
]

describe('public addresses', () => {
  it('translates the whole path, and leaves the English one as it is', () => {
    expect(publicAddress('/', 'es')).toBe('/es')
    expect(publicAddress('/library/push-day', 'es')).toBe('/es/rutinas/dia-de-empuje')
    expect(publicAddress('/plans/library/big-three', 'eu')).toBe('/eu/planak/hiru-handiak')
    expect(publicAddress('/library/push-day', 'en')).toBe('/library/push-day')
  })

  it('leaves personal screens without a language', () => {
    for (const path of ['/routines', '/plans/my-plan', '/history', '/library/gone']) {
      expect(publicAddress(path, 'es')).toBe(path)
      expect(pathOfAddress(path)).toBe(path)
    }
  })

  it('gives every public page its own address in each language, and finds the way back', () => {
    const addresses = ['en', 'es', 'eu'].flatMap((language) =>
      paths.map((path) => {
        const address = publicAddress(path, language)
        expect(address).toMatch(/^\/[a-z0-9/-]*$/)
        expect(pathOfAddress(address)).toBe(path)
        expect(addressLanguage(address)).toBe(language === 'en' ? null : language)
        return address
      }),
    )
    expect(new Set(addresses).size).toBe(paths.length * 3)
  })

  it('has a name for each routine, plan and sport page, and for nothing else', () => {
    expect(Object.keys(routineAddressNames).sort()).toEqual(defaultRoutines.map((r) => r.id).sort())
    expect(Object.keys(planAddressNames).sort()).toEqual(libraryPlans.map((p) => p.id).sort())
    expect(Object.keys(sportAddressNames).sort()).toEqual([...sportPageIds].sort())
  })

  it('ignores a slash at the end, and does not guess unknown addresses', () => {
    expect(pathOfAddress('/es/')).toBe('/')
    expect(pathOfAddress('/library/')).toBe('/library')
    expect(pathOfAddress('/es/rutinas/nada')).toBe('/es/rutinas/nada')
  })
})
