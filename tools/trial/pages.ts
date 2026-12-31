// Photographs pages of the app at 320 and 1920 px in the three languages, and says which are too wide.
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/trial/pages.ts <folder> /plans,/library/full-body-a [http://localhost:5231] [data.json] [selector] [user agent]
// The data is an object with what the app has stored, such as { "sessions": [...] }. What the selector finds
// is pressed before the picture, to open a panel. With a user agent the
// pages believe they are in another browser; leave the selector empty ('') if there is none.
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { withChrome } from '../figures/chrome'

const [folder, paths, base = 'http://localhost:5231', data, selector, userAgent] =
  process.argv.slice(2)
if (!folder || !paths) {
  throw new Error(
    'Usage: vite-node tools/trial/pages.ts <folder> <path,path> [address] [data.json] [selector] [user agent]',
  )
}

const out = resolve(folder)
const stored = data ? (JSON.parse(readFileSync(data, 'utf8')) as Record<string, unknown>) : {}
mkdirSync(out, { recursive: true })

await withChrome(out, async ({ send, open, save }) => {
  const evaluate = async <T>(expression: string): Promise<T> => {
    const { result } = await send<{ result: { value: T } }>('Runtime.evaluate', {
      expression,
      returnByValue: true,
    })
    return result.value
  }

  if (userAgent) {
    await send('Emulation.setUserAgentOverride', { userAgent })
    // This Chrome offers to install the app, and the browsers it stands for may not.
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `addEventListener('beforeinstallprompt', (event) => event.stopImmediatePropagation())`,
    })
  }

  for (const width of [320, 1920]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: width < 600 ? 568 : 1080,
      deviceScaleFactor: 1,
      mobile: width < 600,
    })
    for (const language of ['en', 'es', 'eu']) {
      await open(base)
      await evaluate(`localStorage.setItem('gimlagun:lang', '${JSON.stringify(language)}')`)
      for (const [key, value] of Object.entries(stored)) {
        const item = JSON.stringify(JSON.stringify(value))
        await evaluate(`localStorage.setItem('gimlagun:${key}', ${item})`)
      }
      for (const path of paths.split(',')) {
        await open(`${base}${path}`)
        // Pages load their own code after the first one.
        for (let tries = 0; tries < 50; tries += 1) {
          await new Promise((done) => setTimeout(done, 100))
          if (await evaluate<boolean>(`document.querySelector('h1') !== null`)) {
            break
          }
        }
        await new Promise((done) => setTimeout(done, 500))
        if (selector) {
          await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click()`)
          await new Promise((done) => setTimeout(done, 300))
        }
        const page = await evaluate<{ height: number; wide: boolean; title: string }>(`(() => {
          const { scrollWidth, clientWidth, scrollHeight } = document.documentElement
          return {
            height: scrollHeight,
            wide: scrollWidth > clientWidth,
            title: document.querySelector('h1')?.textContent ?? 'NO TITLE',
          }
        })()`)
        const name = `${path.replaceAll('/', '_').slice(1)}-${language}-${width}`
        await save(join(out, `${name}.png`), {
          x: 0,
          y: 0,
          scale: 1,
          width,
          height: page.height,
        })
        console.log(`${name}: ${page.title}, ${page.wide ? 'TOO WIDE' : 'fits'}`)
      }
    }
  }
})
