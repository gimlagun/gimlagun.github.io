import { readFileSync } from 'node:fs'
import { Resvg, type ResvgRenderOptions } from '@resvg/resvg-js'
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite'
import type { DefaultRoutine } from '../src/data/defaultRoutines'
import { lightTheme } from './plainColors'

const siteUrl = 'https://gimlagun.github.io'

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function setMeta(html: string, attribute: string, content: string): string {
  const tag = new RegExp(`(<meta\\s+${attribute}\\s+content=")[^"]*(")`)
  if (!tag.test(html)) {
    throw new Error(`index.html has no <meta ${attribute}>`)
  }

  return html.replace(tag, (_, start: string, end: string) => start + escapeHtml(content) + end)
}

/** index.html with the link preview of one library routine. */
export function libraryRoutineHtml(
  html: string,
  { id, name, description }: Pick<DefaultRoutine, 'id' | 'name' | 'description'>,
): string {
  const changes: [string, string][] = [
    ['name="description"', description.en],
    ['property="og:title"', `${name.en} · Gimlagun`],
    ['property="og:description"', description.en],
    ['property="og:url"', `${siteUrl}/library/${id}`],
    ['property="og:image"', `${siteUrl}/library/${id}.png`],
  ]
  return changes.reduce((page, [attribute, content]) => setMeta(page, attribute, content), html)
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

/** The library, read from the source of the app, with the share picture of each routine. */
export async function routinesWithPictures(root: string) {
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
  const { sharePictureSvg } = await load<typeof import('./sharePicture')>('tools/sharePicture.tsx')
  const theme = lightTheme(readFileSync(`${root}/src/index.css`, 'utf8'))
  const { measure, bounds, png } = pictureRenderer(root)
  return defaultRoutines.map((routine) => ({
    routine,
    picture: () => png(sharePictureSvg(routine, theme, measure, bounds)),
  }))
}

/**
 * Adds a copy of index.html and a picture to the build for every routine in `defaultRoutines`.
 * Without them GitHub Pages answers a shared link with its 404 page, which opens the app but has no
 * preview of its own.
 */
export function libraryPages(): Plugin {
  let config: ResolvedConfig

  return {
    name: 'gimlagun:library-pages',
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
          throw new Error('The build has no index.html to make the library pages from')
        }

        const html =
          typeof index.source === 'string' ? index.source : new TextDecoder().decode(index.source)
        const routines = await routinesWithPictures(config.root)

        // With a library folder there, /library needs a page of its own.
        this.emitFile({ type: 'asset', fileName: 'library.html', source: html })
        for (const { routine, picture } of routines) {
          this.emitFile({
            type: 'asset',
            fileName: `library/${routine.id}.html`,
            source: libraryRoutineHtml(html, routine),
          })
          this.emitFile({
            type: 'asset',
            fileName: `library/${routine.id}.png`,
            source: picture(),
          })
        }
      },
    },
  }
}
