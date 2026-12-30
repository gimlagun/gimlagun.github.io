// @vitest-environment node
import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRoutineFromDefault, defaultRoutines } from '../src/data/defaultRoutines'
import { libraryPlans } from '../src/data/libraryPlans'
import en from '../src/i18n/locales/en.json'
import { exerciseName } from '../src/lib/exerciseRef'
import { preferredLanguage } from '../src/i18n'
import { prerenderPage } from './prerender'
import {
  fallbackHtml,
  languageScript,
  publicPageHtml,
  publicPages,
  sitemapXml,
} from './publicPages'

const site = 'https://gimlagun.github.io'
const pages = publicPages(defaultRoutines, libraryPlans)

const titleOf = (page: string) => page.match(/<title>(.*)<\/title>/)?.[1]
const canonicalOf = (page: string) => page.match(/<link rel="canonical" href="([^"]*)"/)?.[1]

describe('public pages', () => {
  it('describes the page in its title, address and preview, and keeps the rest', () => {
    const page = publicPageHtml(
      html,
      {
        path: '/library/push-pull',
        title: 'Push & pull',
        description: 'The "big" lifts for $1.',
        picture: '/library/push-pull.png',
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
    expect(page).toMatch(/<div id="root"><div data-static>.*<h1>Costs \$1 & \$& more<\/h1>/)
  })

  it('keeps the general picture on a page without its own', () => {
    const page = publicPageHtml(
      html,
      { path: '/about', title: 'About', description: 'What it is' },
      '',
    )
    expect(page).toContain(`content="${site}/share.png"`)
  })

  it('fails when index.html loses a tag', () => {
    const page = { path: '/a', title: '', description: '' }
    expect(() => publicPageHtml('<html></html>', page, '')).toThrow('index.html has no')
    expect(() => fallbackHtml('<html></html>')).toThrow('index.html has no')
  })

  it('has every library routine and ready-made plan, with a title and a description each', () => {
    const paths = pages.map(({ path }) => path)
    expect(paths).toEqual(
      expect.arrayContaining([
        '/library',
        ...defaultRoutines.map(({ id }) => `/library/${id}`),
        '/plans',
        ...libraryPlans.map(({ id }) => `/plans/library/${id}`),
        '/about',
      ]),
    )
    expect(new Set(paths).size).toBe(paths.length)
    for (const { path, title, description } of pages) {
      expect(title, path).not.toBe('')
      expect(description, path).not.toBe('')
    }
  })

  it('writes the content of every page, with nothing left for a script to load', async () => {
    for (const { path } of pages) {
      const content = await prerenderPage(path)
      expect(content.match(/<h1[ >]/g), path).toHaveLength(1)
      expect(content, path).not.toContain(en.common.loading)
      expect(content, path).not.toMatch(/<script|<template/)
    }
  }, 60_000)

  it('names the exercises of a routine and links to the other pages', async () => {
    const [routine] = defaultRoutines
    const [plan] = libraryPlans
    if (!routine || !plan) throw new Error('The library is empty')

    const page = await prerenderPage(`/library/${routine.id}`)
    const shown = createRoutineFromDefault(routine, 'en')
    for (const exercise of shown.blocks.flatMap(({ exercises }) => exercises)) {
      expect(page).toContain(renderToStaticMarkup(exerciseName(exercise.ref, 'en')))
    }
    expect(page).toContain('href="/library"')

    const library = await prerenderPage('/library')
    for (const { id } of defaultRoutines) expect(library).toContain(`href="/library/${id}"`)
    const plans = await prerenderPage('/plans')
    for (const { id } of libraryPlans) expect(plans).toContain(`href="/plans/library/${id}"`)
    const planPage = await prerenderPage(`/plans/library/${plan.id}`)
    for (const id of plan.rotation) expect(planPage).toContain(`href="/library/${id}"`)
  }, 60_000)

  it('hides the English content from the people who get the app in another language', () => {
    const hides = (languages: string[], stored: string | null = null) => {
      let hidden = false
      const run = new Function('localStorage', 'navigator', 'document', languageScript)
      run(
        { getItem: () => stored },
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
      expect(hides(languages), languages.join()).toBe(preferredLanguage(languages) !== 'en')
    }
    expect(hides(['es'], '"en"')).toBe(false)
    expect(hides(['en'], '"eu"')).toBe(true)
    expect(hides(['en'], 'broken')).toBe(false)
  })

  it('gives the home the title that the app gives it', () => {
    expect(titleOf(html)).toBe(`${en.landing.eyebrow} - Gimlagun`)
    expect(canonicalOf(html)).toBe(`${site}/`)
  })

  it('does not call the other addresses the home', () => {
    const page = fallbackHtml(html)
    expect(page).not.toContain('canonical')
    expect(page).toContain('<div id="root"></div>')
  })

  it('lists the addresses in the sitemap', () => {
    const xml = sitemapXml(['/', '/a&b'])
    expect(xml).toContain(`<loc>${site}/</loc>`)
    expect(xml).toContain(`<loc>${site}/a&amp;b</loc>`)
  })
})
