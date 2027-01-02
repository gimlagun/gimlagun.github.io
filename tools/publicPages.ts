import { readFileSync } from 'node:fs'
import { Resvg, type ResvgRenderOptions } from '@resvg/resvg-js'
import { createServer, type Plugin, type ResolvedConfig } from 'vite'
import type { DefaultRoutine } from '../src/data/defaultRoutines'
import type { LibraryPlan } from '../src/data/libraryPlans'
import type { SportPageText } from '../src/data/sportPages'
import type { SportPageId } from '../src/data/sportsWithRoutines'
import type { Language } from '../src/i18n'
import en from '../src/i18n/locales/en.json'
import es from '../src/i18n/locales/es.json'
import eu from '../src/i18n/locales/eu.json'
import { libraryPageTitle } from '../src/lib/pageTitle'
import { publicAddress } from '../src/lib/publicAddress'
import { lightTheme } from './plainColors'

const siteUrl = 'https://gimlagun.github.io'

/** A page for search engines and link previews. Each language has its own. */
export type PublicPage = {
  /** As the app knows it. Its address depends on the language: see `publicAddress`. */
  path: string
  language: Language
  /** As the app titles the page once it starts (`src/lib/pageTitle.ts`, or its heading). */
  title: string
  description: string
  /** Whether it has a share picture of its own, at its address with `.png`. */
  picture?: boolean
  /** The list it is in and its own name, for a page under another one. */
  breadcrumbs?: { name: string; path: string }[]
}

const languages: Language[] = ['en', 'es', 'eu']
const catalogs = { en, es, eu }

/** What the pages say that the app does not. The home in English is also in index.html. */
const texts: Record<
  Language,
  { home: string; library: string; plans: string; about: string; noScript: string }
> = {
  en: {
    home: 'Workouts for the gym and your sport. Press Start, follow along and see what to lift next. Free, no account, works offline.',
    library:
      'Ready-made workouts to follow step by step. Filter them by sport, level, equipment and time.',
    plans:
      'Weekly training plans for strength, muscle, fitness and your sport. Start from a ready-made one or build your own.',
    about:
      'Gimlagun is a free routine tracker for the gym and other sports. It runs in the browser, needs no account and works offline.',
    noScript: 'You can read this page, but Gimlagun needs JavaScript to run a workout.',
  },
  es: {
    home: 'Entrenamientos para el gimnasio y tu deporte. Pulsa Empezar, síguelo paso a paso y mira qué peso toca después. Gratis y sin cuenta. Funciona sin conexión.',
    library:
      'Entrenamientos preparados para seguir paso a paso. Fíltralos por deporte, nivel, material y tiempo.',
    plans:
      'Planes de entrenamiento semanales para ganar fuerza, músculo y forma física, y para tu deporte. Empieza con uno ya preparado o crea el tuyo.',
    about:
      'Gimlagun es una app gratuita para seguir tus rutinas de gimnasio y otros deportes. Funciona en el navegador, sin cuenta y sin conexión.',
    noScript:
      'Puedes leer esta página, pero Gimlagun necesita JavaScript para guiarte en un entrenamiento.',
  },
  eu: {
    home: 'Gimnasiorako eta zure kirolerako entrenamenduak. Sakatu Hasi, jarraitu urratsez urrats eta ikusi hurrengoan zer pisu altxatu. Doan, konturik gabe. Konexiorik gabe funtzionatzen du.',
    library:
      'Prest dauden entrenamenduak, urratsez urrats jarraitzeko. Iragazi kirolaren, mailaren, materialaren eta denboraren arabera.',
    plans:
      'Asteko entrenamendu-planak indarrerako, muskulurako, sasoian egoteko eta zure kirolerako. Hasi prest dagoen batekin edo sortu zurea.',
    about:
      'Gimlagun doako aplikazioa da, gimnasioko eta beste kirol batzuetako errutinak jarraitzeko. Nabigatzailean dabil, konturik eta konexiorik gabe.',
    noScript:
      'Orri hau irakur dezakezu, baina Gimlagunek JavaScript behar du entrenamenduan gidatzeko.',
  },
}

/** Search engines cut what is longer. */
export const longestDescription = 160

/**
 * As many sentences from the start of a text as fit in a search result. When not even the first one
 * fits, it ends where a colon introduces the details.
 */
export function shortDescription(text: string): string {
  // Not after a number: in Basque a dot makes it an ordinal.
  const sentences = text.split(/(?<=[^\d][.!?])\s+/)
  let short = ''
  for (const sentence of sentences) {
    const longer = short ? `${short} ${sentence}` : sentence
    if (longer.length > longestDescription) break
    short = longer
  }
  if (short) return short

  const beforeColon = `${text.split(': ')[0]}.`
  if (beforeColon.length > longestDescription || beforeColon.length > text.length) {
    throw new Error(`The first sentence is too long for a search result: ${text}`)
  }
  return beforeColon
}

/** Every public page in every language. */
export function publicPages(
  routines: Pick<DefaultRoutine, 'id' | 'name' | 'purpose' | 'description'>[],
  plans: Pick<LibraryPlan, 'id' | 'name' | 'description' | 'advice'>[],
  sports: Record<SportPageId, SportPageText>,
): PublicPage[] {
  return languages.flatMap((language) => {
    const {
      landing,
      library,
      plans: planPages,
      about,
      install,
      privacy,
      terms,
    } = catalogs[language]
    const text = texts[language]
    const named = (path: string, name: string) => libraryPageTitle(path, language) ?? name
    const pages: Omit<PublicPage, 'language'>[] = [
      { path: '/', title: landing.pageTitle, description: text.home },
      { path: '/library', title: library.pageTitle, description: text.library },
      ...routines.map(({ id, name, purpose, description }) => ({
        path: `/library/${id}`,
        title: named(`/library/${id}`, name[language]),
        description: `${purpose[language]} ${description[language]}`,
        picture: true,
        breadcrumbs: [
          { name: library.title, path: '/library' },
          { name: name[language], path: `/library/${id}` },
        ],
      })),
      { path: '/plans', title: planPages.pageTitle, description: text.plans },
      ...plans.map(({ id, name, description, advice }) => ({
        path: `/plans/library/${id}`,
        title: named(`/plans/library/${id}`, name[language]),
        description: `${description[language]} ${advice[language]}`,
        breadcrumbs: [
          { name: planPages.title, path: '/plans' },
          { name: name[language], path: `/plans/library/${id}` },
        ],
      })),
      ...Object.entries(sports).map(([id, { title, intro, when }]) => ({
        path: `/sports/${id}`,
        title: named(`/sports/${id}`, title[language]),
        description: `${intro[language]} ${when[language]}`,
        breadcrumbs: [
          { name: library.title, path: '/library' },
          { name: title[language], path: `/sports/${id}` },
        ],
      })),
      { path: '/about', title: about.title, description: text.about },
      { path: '/install', title: install.title, description: install.intro },
      { path: '/privacy', title: privacy.title, description: privacy.intro },
      { path: '/terms', title: terms.title, description: terms.intro },
    ]
    return pages.map((page) => ({
      ...page,
      description: shortDescription(page.description),
      language,
    }))
  })
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/** Replaces what is between the two groups of `tag`, which index.html must have. */
function setTag(html: string, tag: RegExp, content: string): string {
  if (!tag.test(html)) {
    throw new Error(`index.html has no ${tag.source}`)
  }

  return html.replace(tag, (_, start: string, end: string) => start + escapeHtml(content) + end)
}

function setMeta(html: string, attribute: string, content: string): string {
  return setTag(html, new RegExp(`(<meta\\s+${attribute}\\s+content=")[^"]*(")`), content)
}

/**
 * Hides the content from people who will get the app in another language. It chooses like
 * `configuredLanguage` in src/i18n/index.ts, and never runs without JavaScript.
 */
export function languageScript(page: Language): string {
  const otherwise =
    page === 'en'
      ? "sessionStorage.getItem('gimlagun:address-language'), ...navigator.languages"
      : `'${page}'`
  return `(() => {
  let choices = []
  try {
    choices = [JSON.parse(localStorage.getItem('gimlagun:lang'))]
  } catch {}
  try {
    choices.push(${otherwise})
  } catch {
    choices.push(...navigator.languages)
  }
  const language = choices
    .map((code) => String(code).toLowerCase().split('-')[0])
    .find((code) => ['en', 'es', 'eu'].includes(code))
  if (language && language !== '${page}') {
    document.head.insertAdjacentHTML('beforeend', '<style>[data-static]{display:none}</style>')
  }
})()`
}

/** Puts the content of a page where the app will replace it when it starts. */
function setContent(html: string, content: string, language: Language): string {
  const root = '<div id="root"></div>'
  if (!html.includes(root)) {
    throw new Error(`index.html has no ${root}`)
  }

  const noScript = `<noscript><p class="bg-accent-soft px-4 py-3 text-center text-sm text-ink">${texts[language].noScript}</p></noscript>`
  return html.replace(
    root,
    () =>
      `<script>${languageScript(language)}</script>\n    <div id="root"><div data-static lang="${language}">${noScript}${content}</div></div>`,
  )
}

const alternateLinks = /\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>/g

/** Links to the page in every language. The English address also serves all the others. */
export function alternates(path: string): string {
  return [...languages, 'x-default']
    .map(
      (language) =>
        `\n    <link rel="alternate" hreflang="${language}" href="${siteUrl}${publicAddress(path, language)}" />`,
    )
    .join('')
}

/** Says where a page is in the site, which search engines show instead of its address. */
export function breadcrumbsScript({
  breadcrumbs = [],
  language,
}: Pick<PublicPage, 'breadcrumbs' | 'language'>): string {
  if (breadcrumbs.length === 0) return ''

  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: siteUrl + publicAddress(path, language),
    })),
  }
  // A name must not be able to close the script.
  const json = JSON.stringify(data).replaceAll('<', '\\u003c')
  return `\n    <script type="application/ld+json">${json}</script>`
}

/** The file with the picture of the pages that have none of their own. index.html names the English one. */
export function sharePictureFile(language: Language): string {
  return language === 'en' ? 'share.png' : `share.${language}.png`
}

/** index.html with the language, title, addresses, link preview and content of one page. */
export function publicPageHtml(
  html: string,
  { path, language, title, description, picture, breadcrumbs }: PublicPage,
  content: string,
): string {
  const address = siteUrl + publicAddress(path, language)
  let page = setContent(html.replace(alternateLinks, ''), content, language)
  page = setTag(page, /(<html lang=")[^"]*(")/, language)
  page = setTag(page, /(<title>)[^<]*(<\/title>)/, `${title} - Gimlagun`)
  page = setTag(page, /(<link rel="canonical" href=")[^"]*(")/, address)
  page = page.replace(
    /<link rel="canonical"[^>]*>/,
    (canonical) => canonical + alternates(path) + breadcrumbsScript({ breadcrumbs, language }),
  )
  if (language !== 'en') {
    page = setTag(
      page,
      /(<link rel="manifest" href=")[^"]*(")/,
      `/manifest.${language}.webmanifest`,
    )
  }
  page = setMeta(page, 'name="description"', description)
  page = setMeta(page, 'property="og:title"', `${title} · Gimlagun`)
  page = setMeta(page, 'property="og:description"', description)
  page = setMeta(page, 'property="og:url"', address)
  return setMeta(
    page,
    'property="og:image"',
    picture ? `${address}.png` : `${siteUrl}/${sharePictureFile(language)}`,
  )
}

/** index.html for addresses that are not the home, so it must not say that it is, in any language. */
export function fallbackHtml(html: string): string {
  const canonical = /\s*<link rel="canonical"[^>]*>/
  if (!canonical.test(html)) {
    throw new Error('index.html has no canonical link')
  }

  return html.replace(canonical, '').replace(alternateLinks, '')
}

export function sitemapXml(addresses: string[]): string {
  const urls = addresses.map(
    (address) => `  <url><loc>${escapeHtml(siteUrl + address)}</loc></url>\n`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('')}</urlset>\n`
}

/** Draws the share pictures with the font next to this file, so that every machine gives the same. */
function pictureRenderer(root: string) {
  const options: ResvgRenderOptions = {
    font: {
      loadSystemFonts: false,
      fontFiles: [`${root}/tools/fonts/NotoSans-Bold.ttf`],
      defaultFontFamily: 'Noto Sans',
    },
  }
  return {
    measure(text: string, size: number): number {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="200"><text y="100" font-family="Noto Sans" font-weight="700" font-size="${size}">${escapeHtml(text)}</text></svg>`
      const box = new Resvg(svg, options).getBBox()
      if (!box) throw new Error(`Cannot measure "${text}": is the font missing?`)
      return box.width
    },
    bounds(content: string) {
      // Figures are a few metres big around 0. The box is found on a larger canvas and scaled back.
      const [scale, middle] = [100, 1000]
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2000"><g transform="translate(${middle} ${middle}) scale(${scale})">${content}</g></svg>`
      const box = new Resvg(svg, options).getBBox()
      if (!box) throw new Error('A figure draws nothing')
      return {
        x: (box.x - middle) / scale,
        y: (box.y - middle) / scale,
        width: box.width / scale,
        height: box.height / scale,
      }
    },
    png: (svg: string): Uint8Array => new Resvg(svg, options).render().asPng(),
  }
}

/**
 * Reads the library from the source of the app and hands it to `visit`, with functions that draw each
 * share picture and write the content of each page.
 */
async function withApp(
  { root, mode }: ResolvedConfig,
  visit: (app: {
    routines: DefaultRoutine[]
    plans: LibraryPlan[]
    sports: Record<SportPageId, SportPageText>
    homePicture: (language: Language) => Uint8Array
    picture: (routine: DefaultRoutine, language: Language) => Uint8Array
    content: (path: string, language: Language) => Promise<string>
  }) => Promise<void>,
): Promise<void> {
  const server = await createServer({
    configFile: false,
    root,
    mode,
    logLevel: 'warn',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { '@': `${root}/src` } },
    // Node would get the CommonJS version of the router, whose names cannot be imported.
    ssr: {
      noExternal: ['react-router', 'react-router-dom'],
      resolve: { conditions: ['module-sync', 'node', 'production'] },
    },
  })
  try {
    const load = async <T>(file: string) => (await server.ssrLoadModule(`/${file}`)) as T
    const { defaultRoutines } = await load<{ defaultRoutines: DefaultRoutine[] }>(
      'src/data/defaultRoutines.ts',
    )
    const { libraryPlans } = await load<{ libraryPlans: LibraryPlan[] }>('src/data/libraryPlans.ts')
    const { sportPageTexts } =
      await load<typeof import('../src/data/sportPages')>('src/data/sportPages.ts')
    const { homePictureSvg, sharePictureSvg } =
      await load<typeof import('./sharePicture')>('tools/sharePicture.tsx')
    const { prerenderPage } = await load<typeof import('./prerender')>('tools/prerender.tsx')
    const theme = lightTheme(readFileSync(`${root}/src/index.css`, 'utf8'))
    const { measure, bounds, png } = pictureRenderer(root)
    await visit({
      routines: defaultRoutines,
      plans: libraryPlans,
      sports: sportPageTexts,
      homePicture: (language) => png(homePictureSvg(language, theme, measure, bounds)),
      picture: (routine, language) =>
        png(sharePictureSvg(routine, language, theme, measure, bounds)),
      content: prerenderPage,
    })
  } finally {
    await server.close()
  }
}

/**
 * Adds a copy of index.html to the build for every public page in each language, with its content, the share pictures and the
 * sitemap. Without the copies GitHub Pages answers those addresses with its 404 page: it opens the
 * app, but search engines skip it and it has no preview of its own.
 */
export function publicPagesPlugin(): Plugin {
  let config: ResolvedConfig

  return {
    name: 'gimlagun:public-pages',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      config = resolved
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const index = bundle['index.html']
        if (index?.type !== 'asset') {
          throw new Error('The build has no index.html to make the public pages from')
        }

        const html =
          typeof index.source === 'string' ? index.source : new TextDecoder().decode(index.source)
        const emit = (fileName: string, source: string | Uint8Array) =>
          this.emitFile({ type: 'asset', fileName, source })

        await withApp(
          config,
          async ({ routines, plans, sports, homePicture, picture, content }) => {
            const pages = publicPages(routines, plans, sports)
            const addressOf = ({ path, language }: PublicPage) => publicAddress(path, language)
            // /library, /plans, /es and /eu have a folder and a page: Pages serves the page.
            for (const page of pages) {
              const source = publicPageHtml(html, page, await content(page.path, page.language))
              const address = addressOf(page)
              // The home in English is the file that the others are made from.
              if (address === '/') index.source = source
              else emit(`${address.slice(1)}.html`, source)
            }
            for (const language of languages)
              emit(sharePictureFile(language), homePicture(language))
            for (const routine of routines) {
              for (const language of languages) {
                const address = publicAddress(`/library/${routine.id}`, language)
                emit(`${address.slice(1)}.png`, picture(routine, language))
              }
            }
            emit('sitemap.xml', sitemapXml(pages.map(addressOf)))
          },
        )

        // GitHub Pages serves 404.html for every other address, so that the app opens there too.
        // Links to shared routines (/shared#r=...) get a page so they do not answer with a 404. The service
        // worker keeps app.html, to open every screen offline without showing the home first.
        for (const name of ['404.html', 'shared.html', 'app.html']) {
          emit(name, fallbackHtml(html))
        }
      },
    },
  }
}
