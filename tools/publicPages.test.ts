// @vitest-environment node
import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRoutineFromDefault, defaultRoutines } from '../src/data/defaultRoutines'
import { libraryPlans } from '../src/data/libraryPlans'
import en from '../src/i18n/locales/en.json'
import es from '../src/i18n/locales/es.json'
import eu from '../src/i18n/locales/eu.json'
import { exerciseName } from '../src/lib/exerciseRef'
import { preferredLanguage, type Language } from '../src/i18n'
import { planTitles, routineTitles, sportTitles } from '../src/data/pageTitles'
import { sportPageById, sportPageTexts } from '../src/data/sportPages'
import { sportPageIds, sportPagePath } from '../src/data/sportsWithRoutines'
import { plansWithRoutine, similarRoutines } from '../src/data/relatedRoutines'
import { publicAddress } from '../src/lib/publicAddress'
import { prerenderPage } from './prerender'
import {
  alternates,
  breadcrumbsScript,
  fallbackHtml,
  languageScript,
  publicPageHtml,
  longestDescription,
  publicPages,
  shortDescription,
  sitemapXml,
} from './publicPages'

const site = 'https://gimlagun.github.io'
const pages = publicPages(defaultRoutines, libraryPlans, sportPageTexts)
const languages: Language[] = ['en', 'es', 'eu']
const catalogs = { en, es, eu }

const titleOf = (page: string) => page.match(/<title>(.*)<\/title>/)?.[1]
const canonicalOf = (page: string) => page.match(/<link rel="canonical" href="([^"]*)"/)?.[1]

describe('public pages', () => {
  it('describes the page in its title, address and preview, and keeps the rest', () => {
    const page = publicPageHtml(
      html,
      {
        path: '/library/push-pull',
        language: 'en',
        title: 'Push & pull',
        description: 'The "big" lifts for $1.',
        picture: true,
      },
      '<h1>Costs $1 & $& more</h1>',
    )

    expect(titleOf(page)).toBe('Push &amp; pull - Gimlagun')
    expect(canonicalOf(page)).toBe(`${site}/library/push-pull`)
    expect(page).toMatch(/property="og:title"\s+content="Push &amp; pull · Gimlagun"/)
    expect(page).toMatch(
      /property="og:description"\s+content="The &quot;big&quot; lifts for \$1\."/,
    )
    expect(page).toMatch(/name="description"\s+content="The &quot;big&quot; lifts for \$1\."/)
    expect(page).toMatch(
      /property="og:url"\s+content="https:\/\/gimlagun\.github\.io\/library\/push-pull"/,
    )
    expect(page).toContain(`content="${site}/library/push-pull.png"`)
    expect(page).toContain('name="google-site-verification"')
    expect(page).toMatch(
      /<div id="root"><div data-static lang="en">.*<h1>Costs \$1 & \$& more<\/h1>/,
    )
  })

  it('has the general picture in its language on a page without its own', () => {
    const pictureOf = (language: Language) =>
      publicPageHtml(
        html,
        { path: '/about', language, title: 'About', description: 'What it is' },
        '',
      ).match(/property="og:image"\s+content="([^"]*)"/)?.[1]
    expect(languages.map(pictureOf)).toEqual([
      `${site}/share.png`,
      `${site}/share.es.png`,
      `${site}/share.eu.png`,
    ])
  })

  it('speaks its language, and links to the page in the others', () => {
    const page = publicPageHtml(
      html,
      {
        path: '/library/push-day',
        language: 'es',
        title: 'Día de empuje',
        description: 'Pecho',
        picture: true,
      },
      '',
    )

    expect(page).toContain('<html lang="es">')
    expect(page).toContain('href="/manifest.es.webmanifest"')
    expect(canonicalOf(page)).toBe(`${site}/es/rutinas/dia-de-empuje`)
    expect(page).toContain(`content="${site}/es/rutinas/dia-de-empuje.png"`)
    expect(page).toContain('<div data-static lang="es"><noscript>')
    expect(page).toContain('Puedes leer esta página')
    expect([...page.matchAll(/hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => m.slice(1))).toEqual(
      [
        ['en', `${site}/library/push-day`],
        ['es', `${site}/es/rutinas/dia-de-empuje`],
        ['eu', `${site}/eu/errutinak/bultza-egiteko-eguna`],
        ['x-default', `${site}/library/push-day`],
      ],
    )
  })

  it('says where a routine and a plan are, in the language of the page', () => {
    const breadcrumbsOf = (path: string, language: Language) => {
      const page = pages.find((item) => item.path === path && item.language === language)
      if (!page) throw new Error(`No page ${path}`)
      const json = publicPageHtml(html, page, '').match(
        /<script type="application\/ld\+json">(.*)<\/script>/,
      )?.[1]
      return json ? (JSON.parse(json) as unknown) : null
    }

    expect(breadcrumbsOf('/library/push-day', 'es')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Biblioteca', item: `${site}/es/rutinas` },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Día de empuje',
          item: `${site}/es/rutinas/dia-de-empuje`,
        },
      ],
    })
    expect(breadcrumbsOf('/plans/library/big-three', 'en')).toMatchObject({
      itemListElement: [
        { name: 'Training plans', item: `${site}/plans` },
        { name: 'Big three', item: `${site}/plans/library/big-three` },
      ],
    })
    expect(breadcrumbsOf('/library', 'en')).toBeNull()
  })

  it('keeps a name from closing the script of the breadcrumbs', () => {
    const script = breadcrumbsScript({
      language: 'en',
      breadcrumbs: [{ name: '</script><b>', path: '/library' }],
    })
    expect(script.match(/<\/script>/g)).toHaveLength(1)
  })

  it('links the home to the home in the other languages', () => {
    expect(html).toContain(alternates('/').trim())
  })

  it('fails when index.html loses a tag', () => {
    const page = { path: '/a', language: 'en' as const, title: '', description: '' }
    expect(() => publicPageHtml('<html></html>', page, '')).toThrow('index.html has no')
    expect(() => fallbackHtml('<html></html>')).toThrow('index.html has no')
  })

  it('has every library routine, ready-made plan and sport, with a title and a description each', () => {
    for (const language of languages) {
      const paths = pages.filter((page) => page.language === language).map(({ path }) => path)
      expect(paths).toEqual(
        expect.arrayContaining([
          '/library',
          ...defaultRoutines.map(({ id }) => `/library/${id}`),
          '/plans',
          ...libraryPlans.map(({ id }) => `/plans/library/${id}`),
          ...sportPageIds.map((id) => `/sports/${id}`),
          '/about',
        ]),
      )
    }
    const addresses = pages.map(({ path, language }) => publicAddress(path, language))
    expect(new Set(addresses).size).toBe(pages.length)
    for (const { path, title, description } of pages) {
      expect(title, path).not.toBe('')
      expect(description, path).not.toBe('')
    }
  })

  it.each(languages)(
    'writes the content of every page in %s, with nothing left for a script to load',
    async (language) => {
      for (const { path } of pages.filter((page) => page.language === language)) {
        const content = await prerenderPage(path, language)
        expect(content.match(/<h1[ >]/g), path).toHaveLength(1)
        expect(content, path).not.toContain(catalogs[language].common.loading)
        expect(content, path).not.toMatch(/<script|<template/)
      }
    },
    60_000,
  )

  it.each(languages)('names the exercises and links to the other pages in %s', async (language) => {
    const [routine] = defaultRoutines
    const [plan] = libraryPlans
    if (!routine || !plan) throw new Error('The library is empty')
    const link = (path: string) => `href="${publicAddress(path, language)}"`

    const page = await prerenderPage(`/library/${routine.id}`, language)
    const shown = createRoutineFromDefault(routine, language)
    for (const exercise of shown.blocks.flatMap(({ exercises }) => exercises)) {
      expect(page).toContain(renderToStaticMarkup(exerciseName(exercise.ref, language)))
    }
    expect(page).toContain(link('/library'))
    for (const { id } of plansWithRoutine(routine.id)) {
      expect(page).toContain(link(`/plans/library/${id}`))
    }
    for (const { id } of similarRoutines(routine)) expect(page).toContain(link(`/library/${id}`))

    for (const id of sportPageIds) {
      const sport = sportPageById(id)
      const sportPage = await prerenderPage(`/sports/${id}`, language)
      for (const { id } of sport?.plans ?? []) {
        expect(sportPage).toContain(link(`/plans/library/${id}`))
      }
      for (const { id } of sport?.routines ?? [])
        expect(sportPage).toContain(link(`/library/${id}`))
    }
    const home = await prerenderPage('/', language)
    for (const id of sportPageIds) expect(home).toContain(link(`/sports/${id}`))
    const runner = await prerenderPage('/library/runner-strength-a', language)
    expect(runner).toContain(link(sportPagePath('running') ?? ''))

    const library = await prerenderPage('/library', language)
    for (const { id } of defaultRoutines) expect(library).toContain(link(`/library/${id}`))
    const plans = await prerenderPage('/plans', language)
    for (const { id } of libraryPlans) expect(plans).toContain(link(`/plans/library/${id}`))
    const planPage = await prerenderPage(`/plans/library/${plan.id}`, language)
    for (const id of plan.rotation) expect(planPage).toContain(link(`/library/${id}`))
  })

  it('hides the content from the people who get the app in another language', () => {
    const hides = (
      page: Language,
      languages: string[],
      { stored = null, tab = null }: { stored?: string | null; tab?: string | null } = {},
    ) => {
      let hidden = false
      const run = new Function(
        'localStorage',
        'sessionStorage',
        'navigator',
        'document',
        languageScript(page),
      )
      run(
        { getItem: () => stored },
        { getItem: () => tab },
        { languages },
        { head: { insertAdjacentHTML: () => (hidden = true) } },
      )
      return hidden
    }

    for (const languages of [
      ['en-GB', 'es'],
      ['es-MX', 'en'],
      ['fr', 'eu'],
      ['fr'],
      ['de', 'en'],
    ]) {
      expect(hides('en', languages), languages.join()).toBe(preferredLanguage(languages) !== 'en')
      // The address asks for Spanish, whatever the browser prefers.
      expect(hides('es', languages), languages.join()).toBe(false)
    }
    expect(hides('en', ['es'], { stored: '"en"' })).toBe(false)
    expect(hides('en', ['en'], { stored: '"eu"' })).toBe(true)
    expect(hides('en', ['en'], { stored: 'broken' })).toBe(false)
    expect(hides('en', ['en'], { tab: 'es' })).toBe(true)
    expect(hides('es', ['es'], { stored: '"eu"' })).toBe(true)
    expect(hides('es', ['en'], { stored: 'broken', tab: 'eu' })).toBe(false)
  })

  it('fits every title and description in a search result, and repeats none', () => {
    for (const language of languages) {
      const own = pages.filter((page) => page.language === language)
      expect(new Set(own.map(({ title }) => title)).size).toBe(own.length)
      for (const { path, title, description } of own) {
        expect(`${title} - Gimlagun`.length, `${language} ${title}`).toBeLessThanOrEqual(60)
        expect(description.length, `${language} ${path}`).toBeLessThanOrEqual(longestDescription)
        expect(description, `${language} ${path}`).toMatch(/[.!?]$/)
        expect(description, `${language} ${path}`).not.toMatch(/\*\*|\n/)
      }
    }
  })

  it('has a title for every routine, plan and sport, and for nothing else', () => {
    expect(Object.keys(routineTitles).sort()).toEqual(defaultRoutines.map(({ id }) => id).sort())
    expect(Object.keys(planTitles).sort()).toEqual(libraryPlans.map(({ id }) => id).sort())
    expect(Object.keys(sportTitles).sort()).toEqual([...sportPageIds].sort())
  })

  it('shortens a description to whole sentences', () => {
    const long = 'x'.repeat(155)
    expect(shortDescription('Add 2.5 kg. Then rest.')).toBe('Add 2.5 kg. Then rest.')
    expect(shortDescription(`Short. ${long}. Last.`)).toBe('Short.')
    expect(shortDescription(`Lehena. Egin 2. astean ${long}.`)).toBe('Lehena.')
    expect(shortDescription(`All in one week: ${long}.`)).toBe('All in one week.')
    expect(() => shortDescription(`${long}${long}.`)).toThrow('too long')
  })

  it('gives the home the title that the app gives it', () => {
    expect(titleOf(html)).toBe(`${en.landing.pageTitle} - Gimlagun`)
    expect(canonicalOf(html)).toBe(`${site}/`)
  })

  it('does not call the other addresses the home', () => {
    const page = fallbackHtml(html)
    expect(page).not.toContain('canonical')
    expect(page).not.toContain('hreflang')
    expect(page).toContain('<div id="root"></div>')
  })

  it('lists the addresses in the sitemap', () => {
    const xml = sitemapXml(['/', '/a&b'])
    expect(xml).toContain(`<loc>${site}/</loc>`)
    expect(xml).toContain(`<loc>${site}/a&amp;b</loc>`)
  })
})
