import { readFileSync } from 'node:fs'
import { Resvg, type ResvgRenderOptions } from '@resvg/resvg-js'
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite'
import type { DefaultRoutine } from '../src/data/defaultRoutines'
import type { LibraryPlan } from '../src/data/libraryPlans'
import en from '../src/i18n/locales/en.json'
import { lightTheme } from './plainColors'

const siteUrl = 'https://gimlagun.github.io'

/** A page for search engines and link previews, in English: one address serves every language. */
export type PublicPage = {
  path: string
  /** As the app titles the page once it starts (`RouteFocus`). */
  title: string
  description: string
  /** Path of its share picture, when it has one of its own. */
  picture?: string
}

/** Every public page except the home, whose tags are written in index.html. */
export function publicPages(
  routines: Pick<DefaultRoutine, 'id' | 'name' | 'description'>[],
  plans: Pick<LibraryPlan, 'id' | 'name' | 'description'>[],
): PublicPage[] {
  return [
    {
      path: '/library',
      title: en.library.title,
      description:
        'Ready-made workouts to follow step by step. Filter them by sport, level, equipment and time.',
    },
    ...routines.map(({ id, name, description }) => ({
      path: `/library/${id}`,
      title: name.en,
      description: description.en,
      picture: `/library/${id}.png`,
    })),
    {
      path: '/plans',
      title: en.plans.title,
      description:
        'Weekly training plans for strength, muscle, fitness and your sport. Start from a ready-made one or build your own.',
    },
    ...plans.map(({ id, name, description }) => ({
      path: `/plans/library/${id}`,
      title: name.en,
      description: description.en,
    })),
    { path: '/about', title: en.about.title, description: en.about.intro },
    { path: '/privacy', title: en.privacy.title, description: en.privacy.intro },
    { path: '/terms', title: en.terms.title, description: en.terms.intro },
  ]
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

/** index.html with the title, address and link preview of one page. */
export function publicPageHtml(
  html: string,
  { path, title, description, picture }: PublicPage,
): string {
  const address = siteUrl + path
  let page = setTag(html, /(<title>)[^<]*(<\/title>)/, `${title} - Gimlagun`)
  page = setTag(page, /(<link rel="canonical" href=")[^"]*(")/, address)
  page = setMeta(page, 'name="description"', description)
  page = setMeta(page, 'property="og:title"', `${title} · Gimlagun`)
  page = setMeta(page, 'property="og:description"', description)
  page = setMeta(page, 'property="og:url"', address)
  return picture ? setMeta(page, 'property="og:image"', siteUrl + picture) : page
}

/** index.html for addresses that are not the home, so it must not say that it is. */
export function fallbackHtml(html: string): string {
  const canonical = /\s*<link rel="canonical"[^>]*>/
  if (!canonical.test(html)) {
    throw new Error('index.html has no canonical link')
  }

  return html.replace(canonical, '')
}

export function sitemapXml(paths: string[]): string {
  const urls = paths.map((path) => `  <url><loc>${escapeHtml(siteUrl + path)}</loc></url>\n`)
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

/** The library, read from the source of the app, with a function that draws each share picture. */
async function loadLibrary(root: string) {
  const load = async <T>(file: string) =>
    (
      await runnerImport<T>(`${root}/${file}`, {
        configFile: false,
        root,
        resolve: { alias: { '@': `${root}/src` } },
      })
    ).module
  const { defaultRoutines } = await load<{ defaultRoutines: DefaultRoutine[] }>(
    'src/data/defaultRoutines.ts',
  )
  const { libraryPlans } = await load<{ libraryPlans: LibraryPlan[] }>('src/data/libraryPlans.ts')
  const { sharePictureSvg } = await load<typeof import('./sharePicture')>('tools/sharePicture.tsx')
  const theme = lightTheme(readFileSync(`${root}/src/index.css`, 'utf8'))
  const { measure, bounds, png } = pictureRenderer(root)
  return {
    plans: libraryPlans,
    routines: defaultRoutines,
    picture: (routine: DefaultRoutine) => png(sharePictureSvg(routine, theme, measure, bounds)),
  }
}

/**
 * Adds a copy of index.html to the build for every public page, the pictures of the library and the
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
        const { routines, plans, picture } = await loadLibrary(config.root)
        const pages = publicPages(routines, plans)
        const emit = (fileName: string, source: string | Uint8Array) =>
          this.emitFile({ type: 'asset', fileName, source })

        // /library and /plans have a folder and a page: Pages serves the page.
        for (const page of pages) {
          emit(`${page.path.slice(1)}.html`, publicPageHtml(html, page))
        }
        for (const routine of routines) {
          emit(`library/${routine.id}.png`, picture(routine))
        }
        emit('sitemap.xml', sitemapXml(['/', ...pages.map(({ path }) => path)]))

        // GitHub Pages serves 404.html for every other address, so that the app opens there too.
        // Links to shared routines (/shared#r=...) get a page so they do not answer with a 404.
        for (const name of ['404.html', 'shared.html']) {
          emit(name, fallbackHtml(html))
        }
      },
    },
  }
}
