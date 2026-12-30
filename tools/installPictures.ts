// Draws the icons of public/icons, and the screenshots of the install dialog in public/screenshots.
// The folder is for the browsers' own files. Run it again when the logo, or a screen in the pictures, changes, and commit what it writes.
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/installPictures.ts <folder> [http://localhost:5231]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { Resvg } from '@resvg/resvg-js'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import { exerciseName } from '@/lib/exerciseRef'
import { catalogExerciseRef, type WorkoutSession } from '@/lib/routines'
import { withChrome, type Chrome } from './figures/chrome'

const [folder, base = 'http://localhost:5231'] = process.argv.slice(2)
if (!folder) throw new Error('Usage: vite-node tools/installPictures.ts <folder> [address]')
mkdirSync('public/icons', { recursive: true })
mkdirSync('public/screenshots', { recursive: true })

const logo = readFileSync('public/icon.svg', 'utf8')
// Phones cut the icon to their own shape, so the background reaches the corners.
const square = logo.replace(' rx="14"', '')
/** A white drawing on the background of the logo, for a shortcut. */
const glyph = (drawing: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#4f46e5"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${drawing}</g></svg>`

const icons: [name: string, svg: string, size: number][] = [
  ['app-192', logo, 192],
  ['app-512', logo, 512],
  ['maskable-512', square, 512],
  ['apple-touch-icon', square, 180],
  // A dumbbell, a plus and a line that goes up.
  ['shortcut-workout', glyph('<path d="M23 32h18M23 22v20M41 22v20M15 27v10M49 27v10"/>'), 192],
  ['shortcut-log', glyph('<path d="M32 19v26M19 32h26"/>'), 192],
  ['shortcut-progress', glyph('<path d="M17 42l10-11 8 7 12-15M37 23h10v10"/>'), 192],
]
for (const [name, svg, size] of icons) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  writeFileSync(`public/icons/${name}.png`, png)
}

/** Six weeks of three lifts that go up, so that Progress has something to show. */
function sessions(language: 'en' | 'es' | 'eu'): WorkoutSession[] {
  const lifts = [
    { id: 'back-squat', from: 50, step: 2.5 },
    { id: 'bench-press', from: 40, step: 2.5 },
    { id: 'seated-cable-row', from: 35, step: 2.5 },
  ]
  const format = {
    kind: 'untilDone',
    rounds: 3,
    restBetweenExercises: 0,
    restBetweenRounds: 90,
  } as const
  const target = createTarget({ metric: 'reps', value: 8 })
  return Array.from({ length: 12 }, (_, index) => {
    const day = new Date(Date.now() - (1 + (11 - index) * 3.5) * 86_400_000).toISOString()
    return {
      id: `session-${index}`,
      routineId: 'full-body',
      routineName: 'Full body',
      startedAt: day,
      finishedAt: day,
      durationSeconds: 2700,
      prescription: lifts.map(({ id }) =>
        createBlock(format, {
          id,
          exercises: [createExercise({ id, ref: catalogExerciseRef(id), targets: [target] })],
        }),
      ),
      items: lifts.flatMap(({ id, from, step }) =>
        [0, 1, 2].map((set) => ({
          blockId: id,
          exerciseName: exerciseName(catalogExerciseRef(id), language),
          catalogId: id,
          roundIndex: set,
          setIndex: set,
          side: null,
          target,
          actual: {
            value: 8,
            weightKg: from + Math.floor(index / 2) * step,
            rpe: null,
            durationSeconds: null,
          },
          completedAt: day,
          confirmed: true,
        })),
      ),
      notes: '',
    }
  })
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function evaluate({ send }: Chrome, expression: string): Promise<void> {
  const { exceptionDetails } = await send<{ exceptionDetails?: { text: string } }>(
    'Runtime.evaluate',
    { expression, awaitPromise: true },
  )
  if (exceptionDetails) throw new Error(`${exceptionDetails.text}: ${expression}`)
}

async function photographApp(language: 'en' | 'es' | 'eu', own: string) {
  mkdirSync(own, { recursive: true })
  await withChrome(own, async (chrome) => {
    const { send, open, save } = chrome
    const size = (width: number, height: number, deviceScaleFactor: number) =>
      send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor,
        mobile: width < 600,
      })

    const shoot = (name: string) => save(`public/screenshots/${name}-${language}.png`)
    const stored = {
      lang: language,
      theme: 'light',
      sessions: sessions(language),
    }
    await size(412, 824, 2)
    await open(base)
    await evaluate(chrome, 'localStorage.clear()')
    for (const [key, value] of Object.entries(stored)) {
      const item = JSON.stringify(JSON.stringify(value))
      await evaluate(chrome, `localStorage.setItem('gimlagun:${key}', ${item})`)
    }

    await open(`${base}/progress`)
    await wait(1500)
    await shoot('progress')
    await open(`${base}/library/full-body-a`)
    await wait(1500)
    await shoot('routine')
    const press = (text: string) =>
      evaluate(
        chrome,
        `(async () => {
            for (let i = 0; i < 100; i += 1) {
              const button = [...document.querySelectorAll('button')].find((item) =>
                /${text}/i.test(item.textContent))
              if (button) { button.click(); return }
              await new Promise((done) => setTimeout(done, 100))
            }
            throw new Error('No button ${text}')
          })()`,
      )
    // Once to open the workout, and once to start it.
    await press('^(start|empezar|iniciar|hasi)')
    await wait(1500)
    await press('^(start|empezar|iniciar|hasi)')
    await wait(1500)
    await shoot('workout')
    await size(1280, 800, 1)
    await wait(1000)
    await shoot('workout-wide')
  })
}

const languages = ['en', 'es', 'eu'] as const
// Every browser gets to close, also when one of them fails.
const results = await Promise.allSettled(
  languages.map((language) => photographApp(language, join(resolve(folder), language))),
)
for (const result of results) {
  if (result.status === 'rejected') {
    console.error(result.reason)
    process.exitCode = 1
  }
}
