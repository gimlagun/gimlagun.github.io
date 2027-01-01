// Checks what search engines get: every address of the sitemap answers in its language, with its own
// title, description, canonical address and content, and links to the page in the other languages. Then opens some pages in Chrome, online and offline.
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/trial/search.ts <folder> [http://localhost:5231 or https://gimlagun.github.io]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { withChrome } from '../figures/chrome'

const site = 'https://gimlagun.github.io'
const [folder, base = 'http://localhost:5231'] = process.argv.slice(2)
if (!folder) {
  throw new Error('Usage: vite-node tools/trial/search.ts <folder> [address]')
}

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text()
const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url = '']) =>
  url.replace(site, ''),
)
/** What a search result shows before it cuts. */
const longest = { title: 60, description: 160 }
const plain = (text = '') =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
/** A routine, a plan or a sport says which list it is in, and the last address is its own. */
function breadcrumbsAreRight(html: string, path: string): boolean {
  const json = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)?.[1]
  const inList =
    /^(\/library\/|\/plans\/library\/|\/sports\/|\/(es|eu)\/(rutinas|errutinak|planes|planak|deportes|kirolak)\/)/.test(
      path,
    )
  if (!json || !inList) return !json && !inList
  const { itemListElement: items } = JSON.parse(json) as { itemListElement: { item: string }[] }
  return items.length === 2 && items[1]?.item === site + path
}
const titles = new Set<string>()
/** The addresses of a page in every language, by each of them: they must all say the same. */
const groups = new Map<string, string>()
const alternatesIn = (html: string) =>
  [...html.matchAll(/hreflang="([^"]*)" href="([^"]*)"/g)].map(([, code, url = '']) => ({
    code,
    path: url.replace(site, ''),
  }))
let wrong = 0
async function check(path: string) {
  const answer = await fetch(base + path, { redirect: 'manual' })
  const html = await answer.text()
  const language = /^\/(es|eu)(\/|$)/.exec(path)?.[1] ?? 'en'
  const alternates = alternatesIn(html)
  groups.set(path, JSON.stringify(alternates))
  // Some routines have the same name in every language, such as 5×5 A.
  const name = plain(html.match(/<title>(.*)<\/title>/)?.[1])
  const title = `${language}: ${name}`
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
  const description = plain(html.match(/name="description"\s+content="([^"]*)"/)?.[1])
  const written = /<div data-static lang="..">.*<h1[ >]/s.test(html)
  if (
    answer.status !== 200 ||
    titles.has(title) ||
    canonical !== site + path ||
    !name ||
    name.length > longest.title ||
    !description ||
    description.length > longest.description ||
    !html.includes(`<html lang="${language}">`) ||
    alternates.map(({ code }) => code).join() !== 'en,es,eu,x-default' ||
    !alternates.some((other) => other.code === language && other.path === path) ||
    !written ||
    !breadcrumbsAreRight(html, path)
  ) {
    wrong += 1
    console.log(
      `WRONG ${path}: ${answer.status}, "${title}" (${name.length}), description of ${description.length}, ${canonical}`,
    )
  }
  titles.add(title)
}
// A few at a time, not to press the server.
for (let start = 0; start < paths.length; start += 10) {
  await Promise.all(paths.slice(start, start + 10).map(check))
}
for (const [path, group] of groups) {
  for (const other of JSON.parse(group) as { path: string }[]) {
    if (groups.get(other.path) !== group) {
      wrong += 1
      console.log(`WRONG ${path}: ${other.path} does not link back`)
    }
  }
}
console.log(`${paths.length} addresses in the sitemap, ${wrong} wrong`)

const out = resolve(folder)
mkdirSync(out, { recursive: true })
await withChrome(out, async ({ send, open, save }) => {
  const evaluate = async (expression: string): Promise<unknown> => {
    const { result } = await send<{ result: { value: unknown } }>('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    return result.value
  }
  const visit = async (label: string) => {
    for (const path of [
      '/',
      '/library/full-body-a',
      '/plans',
      '/history',
      '/es',
      '/es/rutinas/cuerpo-completo-a',
      '/eu/planak',
    ]) {
      await open(base + path)
      // Pages load their own code after the first one.
      await new Promise((done) => setTimeout(done, 1200))
      const seen = await evaluate(`[
        location.pathname,
        document.title,
        document.querySelector('link[rel="canonical"]')?.href ?? 'no canonical address',
        document.querySelector('h1')?.textContent ?? 'NO HEADING',
      ].join(' | ')`)
      console.log(`${label} ${path}: ${seen}`)
    }
  }

  // Without JavaScript, a page can be read and its picture shows how.
  const sizes = [
    [320, 568],
    [1920, 1080],
  ] as const
  const size = (width: number, height: number) =>
    send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    })
  await send('Emulation.setScriptExecutionDisabled', { value: true })
  for (const [width, height] of sizes) {
    await size(width, height)
    for (const path of [
      '/',
      '/library/full-body-a',
      '/plans/library/big-three',
      '/sports/running',
      '/library',
      '/plans',
      '/es',
      '/eu',
      '/es/rutinas',
      '/eu/planak/hiru-handiak',
    ]) {
      await open(base + path)
      const seen = await evaluate(`[
        document.querySelector('h1')?.textContent ?? 'NO HEADING',
        document.querySelectorAll('main a').length + ' links',
        document.documentElement.scrollWidth > innerWidth ? 'TOO WIDE' : 'fits',
      ].join(', ')`)
      console.log(`no JavaScript, ${width} ${path}: ${seen}`)
      await save(join(out, `static${path.replaceAll('/', '-')}-${width}.png`))
    }
  }
  await send('Emulation.setScriptExecutionDisabled', { value: false })

  // On a slow phone, what is on screen while the app starts: one line for each change.
  await size(320, 568)
  await send('Network.enable')
  await send('Network.setBypassServiceWorker', { bypass: true })
  await send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 400_000,
    uploadThroughput: 100_000,
  })
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      window.seen = []
      const look = () => {
        const heading = document.querySelector('h1')
        const box = heading?.getBoundingClientRect()
        const now = (heading?.checkVisibility() ? heading.textContent + ' at ' + Math.round(box.top) : 'no heading')
          + (heading?.closest('[data-static]') ? ' (HTML)' : heading ? ' (app)' : '')
          + (document.querySelector('main [role=status]')?.textContent === 'Loading…' ? ' LOADING' : '')
        if (now !== window.seen.at(-1)) window.seen.push(now)
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    })()`,
  })
  for (const [language, ...pages] of [
    ['en', '/', '/library/full-body-a', '/plans', '/library'],
    ['es', '/', '/library/full-body-a', '/es/planes', '/eu/errutinak'],
    [null, '/es', '/eu/errutinak/gorputz-osoa-a'],
  ] as const) {
    await evaluate(
      language
        ? `localStorage.setItem('gimlagun:lang', '"${language}"')`
        : "localStorage.removeItem('gimlagun:lang')",
    )
    for (const path of pages) {
      await open(base + path)
      await new Promise((done) => setTimeout(done, 2500))
      const seen = await evaluate("location.pathname + ': ' + window.seen.join(' > ')")
      console.log(`slow, ${language ?? 'nothing chosen'}, ${path} is ${seen}`)
    }
  }
  await evaluate('sessionStorage.clear()')
  await send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  })

  // Search engines never have the service worker, which answers every address with app.html.
  await send('Network.enable')
  await send('Network.setBypassServiceWorker', { bypass: true })
  await visit('first visit')
  await send('Network.setBypassServiceWorker', { bypass: false })
  await evaluate('navigator.serviceWorker.ready.then(() => true)')
  await new Promise((done) => setTimeout(done, 3000))
  await open(`${base}/sitemap.xml`)
  console.log(`sitemap.xml with the app installed: ${await evaluate('document.contentType')}`)
  await send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  })
  await visit('offline')
})
