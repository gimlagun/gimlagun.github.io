import { runnerImport, type Plugin, type ResolvedConfig } from 'vite'
import type { DefaultRoutine } from '../src/data/defaultRoutines'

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
  ]
  return changes.reduce((page, [attribute, content]) => setMeta(page, attribute, content), html)
}

/**
 * Adds a copy of index.html to the build for every routine in `defaultRoutines`. Without it GitHub
 * Pages answers a shared link with its 404 page, which opens the app but has no preview of its own.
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
        const { module } = await runnerImport<{ defaultRoutines: DefaultRoutine[] }>(
          `${config.root}/src/data/defaultRoutines.ts`,
          {
            configFile: false,
            root: config.root,
            resolve: { alias: { '@': `${config.root}/src` } },
          },
        )

        // With a library folder there, /library needs a page of its own.
        this.emitFile({ type: 'asset', fileName: 'library.html', source: html })
        for (const routine of module.defaultRoutines) {
          this.emitFile({
            type: 'asset',
            fileName: `library/${routine.id}.html`,
            source: libraryRoutineHtml(html, routine),
          })
        }
      },
    },
  }
}
