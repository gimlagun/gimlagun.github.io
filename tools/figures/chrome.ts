// One headless Chrome that photographs local pages, driven over its debugging port. It waits for each
// page to load and never uses virtual time, which gave empty pictures.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Chrome sometimes never answers. Better an error than a run that never ends. */
const within = <T>(what: string, answer: Promise<T>, seconds = 30): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<never>((_, fail) => {
    timer = setTimeout(() => fail(new Error(`Chrome did not finish: ${what}`)), seconds * 1000)
  })
  return Promise.race([answer, late]).finally(() => clearTimeout(timer))
}

type Reply = { id?: number; method?: string; result?: unknown; error?: { message: string } }

/** Saves a picture of the whole of each page. */
export async function photograph(shots: { page: string; png: string }[], folder: string) {
  const profile = join(folder, 'chrome-profile')
  const portFile = join(profile, 'DevToolsActivePort')
  // A port file from an earlier run would point nowhere.
  if (existsSync(portFile)) writeFileSync(portFile, '')
  const chrome = spawn(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
  const gone = new Promise<void>((done) => chrome.once('exit', done))
  try {
    let port = ''
    for (let i = 0; i < 100 && !port; i += 1) {
      await wait(100)
      port = existsSync(portFile) ? (readFileSync(portFile, 'utf8').split('\n')[0] ?? '') : ''
    }
    if (!port) throw new Error('Chrome did not start')
    const list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as {
      type: string
      webSocketDebuggerUrl: string
    }[]
    const tab = list.find(({ type }) => type === 'page')
    if (!tab) throw new Error('Chrome has no page')
    const socket = new WebSocket(tab.webSocketDebuggerUrl)
    await new Promise((done, fail) => {
      socket.onopen = done
      socket.onerror = fail
    })
    const waiting = new Map<number, (reply: Reply) => void>()
    let loaded = () => {}
    socket.onmessage = ({ data }) => {
      const reply = JSON.parse(String(data)) as Reply
      if (reply.method === 'Page.loadEventFired') loaded()
      if (reply.id !== undefined) waiting.get(reply.id)?.(reply)
    }
    let last = 0
    const send = async <Result>(method: string, params: object = {}): Promise<Result> => {
      last += 1
      const id = last
      const answer = new Promise<Reply>((done) => {
        waiting.set(id, done)
        socket.send(JSON.stringify({ id, method, params }))
      })
      const reply = await within(method, answer)
      if (reply.error) throw new Error(`${method}: ${reply.error.message}`)
      return reply.result as Result
    }
    await send('Page.enable')
    for (const { page, png } of shots) {
      const load = new Promise<void>((done) => (loaded = done))
      await send('Page.navigate', { url: `file://${page}` })
      await within(`loading ${page}`, load)
      const { cssContentSize } = await send<{ cssContentSize: { width: number; height: number } }>(
        'Page.getLayoutMetrics',
      )
      const { data } = await send<{ data: string }>('Page.captureScreenshot', {
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, scale: 1, width: 1920, height: cssContentSize.height },
      })
      writeFileSync(
        png,
        Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0)),
      )
    }
    socket.close()
  } finally {
    chrome.kill()
    await gone
  }
}
