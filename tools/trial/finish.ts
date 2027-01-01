// Does whole workouts in Chrome and photographs the screen before Start and the finish screen.
// Options, after the folder: --widths=320,390,1280,1920 --theme=dark --languages=en,eu --only=record,early
//   npm run build && npm run preview -- --port 5231     (in another terminal)
//   npx vite-node tools/trial/finish.ts <folder> [http://localhost:5231]
// It says when the screen before Start has to scroll, and when a page is too wide.
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block, Format } from '@/lib/blockModel'
import { exerciseName } from '@/lib/exerciseRef'
import { catalogExerciseRef } from '@/lib/routines'
import { withChrome, type Chrome } from '../figures/chrome'

const { values: options, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    widths: { type: 'string', default: '320,1920' },
    theme: { type: 'string', default: 'light' },
    languages: { type: 'string', default: 'en,es,eu' },
    only: { type: 'string', default: '' },
  },
})
const [folder, base = 'http://localhost:5231'] = positionals
if (!folder) throw new Error('Give a folder for the pictures')
const out = resolve(folder)

const sets: Format = {
  kind: 'untilDone',
  rounds: 2,
  restBetweenExercises: 0,
  restBetweenRounds: 180,
}
const windows: Format = {
  kind: 'every',
  rounds: 2,
  seconds: 15,
  per: 'round',
  restBetweenRounds: 0,
}
const block = (format: Format, id: string, value: number, weightKg: number | null): Block =>
  createBlock(format, {
    id: `b-${id}`,
    exercises: [
      createExercise({
        id,
        ref: catalogExerciseRef(id),
        targets: [createTarget({ metric: 'reps', value, weightKg })],
      }),
    ],
  })
const lifts = [
  block(sets, 'bench-press', 10, 60),
  block(sets, 'seated-cable-row', 10, 50),
  block(sets, 'romanian-deadlift', 10, 70),
  block(sets, 'goblet-squat', 12, 20),
]

type Trial = {
  id: string
  blocks: Block[]
  /** How much lighter the earlier workouts were, one for each: the oldest first. */
  earlier: number[]
  plan: boolean
  /** Ends after this many sets; without it, when all are done. */
  stopAfter?: number
  /** The clock does the sets, for this many seconds. */
  clock?: number
  /** Takes every suggestion before Start. */
  heavier?: boolean
  /** Stays before Start. */
  waits?: boolean
}
const trials: Trial[] = [
  {
    id: 'circuit',
    blocks: [
      createBlock(
        {
          kind: 'timed',
          rounds: 3,
          workSeconds: 40,
          restSeconds: 15,
          restBetweenRounds: 60,
        },
        { id: 'circuit', exercises: lifts.flatMap((own) => own.exercises) },
      ),
    ],
    earlier: [],
    plan: false,
    waits: true,
  },
  {
    id: 'list',
    blocks: [
      createBlock(
        { kind: 'forTime', rounds: 3, capSeconds: 900 },
        { id: 'list', exercises: lifts.flatMap((own) => own.exercises) },
      ),
    ],
    earlier: [],
    plan: false,
    waits: true,
  },
  {
    id: 'long',
    // Long enough to offer "Shorter today".
    blocks: lifts.map((own) => ({ ...own, format: { ...sets, rounds: 5 } })),
    earlier: [10, 5],
    plan: true,
    waits: true,
  },
  { id: 'record', blocks: lifts, earlier: [10, 5], plan: true, heavier: true },
  { id: 'same', blocks: lifts, earlier: [0], plan: false },
  { id: 'early', blocks: lifts, earlier: [10, 5], plan: true, stopAfter: 1 },
  {
    id: 'clock',
    blocks: [block(windows, 'bench-press', 5, 60)],
    earlier: [],
    plan: false,
    clock: 42,
  },
]
const chosen = options.only
  ? trials.filter(({ id }) => options.only.split(',').includes(id))
  : trials

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function evaluate<T>({ send }: Chrome, expression: string): Promise<T> {
  const { result, exceptionDetails } = await send<{
    result: { value: T }
    exceptionDetails?: { text: string; exception?: { description?: string } }
  }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) {
    throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  }
  return result.value
}

/** Presses the last button with this text, once there is one: a dialog comes after the page. */
const tap = (chrome: Chrome, text: string) =>
  evaluate(
    chrome,
    `(async () => {
      for (let i = 0; i < 50; i += 1) {
        const button = [...document.querySelectorAll('button')].filter((item) =>
          new RegExp(${JSON.stringify(text)}, 'i').test((item.getAttribute('aria-label') ?? item.textContent).trim())).at(-1)
        if (button) { button.click(); return }
        await new Promise((done) => setTimeout(done, 100))
      }
      throw new Error('No button ${text}: ' + document.body.innerText.slice(0, 300))
    })()`,
  )

const words = {
  start: '^(start|start workout|iniciar|empezar entrenamiento|hasi|hasi entrenamendua)$',
  done: '^(done|hecho|eginda)$',
  weights: '^(weights for today|pesos|gaurko)',
  use: '^(use the suggestion|usar la sugerencia|erabili iradokizuna)',
  skip: '^(skip rest|saltar descanso|saltatu atsedena)$',
  finish: '^(finish workout|terminar entrenamiento|amaitu entrenamendua)$',
  routine: '^(show full|mostrar rutina|erakutsi errutina)',
}

function stored({ blocks, earlier, plan }: Trial, language: string) {
  const days = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString()
  const routine = (id: string, name: string, own: Block[]) => ({
    id,
    name,
    description: '',
    blocks: own,
    libraryRoutineId: null,
    readySeconds: null,
    createdAt: days(60),
    updatedAt: days(60),
  })
  const sessions = earlier.map((lighter, index) => {
    const at = days((earlier.length - index) * 4)
    return {
      id: `past-${index}`,
      routineId: 'trial',
      routineName: 'Upper body strength',
      startedAt: at,
      finishedAt: at,
      durationSeconds: 2700,
      prescription: blocks,
      items: blocks.flatMap((own) =>
        own.exercises.flatMap((exercise) =>
          [0, 1].map((round) => {
            const target = exercise.targets[0] ?? createTarget()
            return {
              blockId: own.id,
              exerciseName: exerciseName(exercise.ref, language),
              catalogId: exercise.id,
              roundIndex: round,
              setIndex: round,
              side: null,
              target,
              actual: {
                value: target.value,
                weightKg: (target.weightKg ?? 0) - lighter,
                rpe: null,
                durationSeconds: null,
              },
              completedAt: at,
              confirmed: true,
            }
          }),
        ),
      ),
      notes: '',
    }
  })

  return {
    routines: [
      routine('trial', 'Upper body strength', blocks),
      routine('other', 'Lower body strength', [lifts[3]!, lifts[2]!]),
    ],
    sessions,
    plans: plan
      ? [
          {
            id: 'plan',
            name: 'Strength, four days',
            description: '',
            routineIds: ['trial', 'other'],
            timesPerWeek: 2,
            currentSince: days(60),
            generator: null,
            createdAt: days(60),
            updatedAt: days(60),
          },
        ]
      : [],
    lang: language,
    theme: options.theme,
  }
}

async function run(trial: Trial, width: number, language: string) {
  const name = `${trial.id}-${language}-${width}${options.theme === 'dark' ? '-dark' : ''}`
  const own = join(out, 'browsers', name)
  mkdirSync(own, { recursive: true })
  await withChrome(own, async (chrome) => {
    const { send, open, save } = chrome
    const height = width < 600 ? (width < 360 ? 568 : 844) : width < 1920 ? 800 : 1080
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    })
    await open(base)
    await evaluate(
      chrome,
      `localStorage.clear(); ${Object.entries(stored(trial, language))
        .map(
          ([key, value]) =>
            `localStorage.setItem('gimlagun:${key}', ${JSON.stringify(JSON.stringify(value))})`,
        )
        .join(';')}`,
    )
    const shot = async (label: string, whole = false) => {
      await wait(500)
      const page = await evaluate<{ height: number; wide: boolean; scrolls: number }>(
        chrome,
        `(() => {
          const { scrollWidth, clientWidth, scrollHeight } = document.documentElement
          const parts = [...document.querySelectorAll('[data-workout-stage] section, [data-workout-stage] section > div')]
          return {
            height: scrollHeight,
            wide: scrollWidth > clientWidth,
            scrolls: Math.max(0, ...parts.map((part) => part.scrollHeight - part.clientHeight)),
          }
        })()`,
      )
      await save(
        join(out, `${name}-${label}.png`),
        whole ? { x: 0, y: 0, scale: 1, width, height: page.height } : undefined,
      )
      console.log(
        `${name} ${label}: ${page.height} px, ${page.wide ? 'TOO WIDE' : 'fits'}${page.scrolls > 1 ? `, SCROLLS ${page.scrolls} px` : ''}`,
      )
    }

    await open(`${base}/workout/trial`)
    await evaluate(
      chrome,
      `(async () => { while (!document.querySelector('[data-workout-stage]')) await new Promise((done) => setTimeout(done, 100)) })()`,
    )
    await shot('1-before')
    const opened = await evaluate<boolean>(
      chrome,
      `(() => { const fold = document.querySelector('[data-workout-stage] summary'); fold?.click(); return Boolean(fold) })()`,
    )
    if (opened) await shot('2-before-open')
    if (trial.waits) return
    if (trial.heavier) {
      await tap(chrome, words.weights)
      await wait(300)
      await evaluate(
        chrome,
        `[...document.querySelectorAll('button')].filter((item) => new RegExp(${JSON.stringify(words.use)}, 'i').test(item.getAttribute('aria-label') ?? '')).forEach((item) => item.click())`,
      )
      await wait(300)
    }
    await tap(chrome, words.start)
    if (trial.clock !== undefined) {
      await wait(trial.clock * 1000)
    } else {
      const total = trial.blocks.length * 2
      const count = trial.stopAfter ?? total
      for (let done = 1; done <= count; done += 1) {
        await wait(600)
        await tap(chrome, words.done)
        if (done < count) {
          await wait(600)
          await tap(chrome, words.skip)
        }
      }
    }
    if (trial.stopAfter !== undefined) {
      await tap(chrome, words.routine)
      await wait(300)
      await tap(chrome, words.finish)
      await wait(300)
    }
    await tap(chrome, words.finish)
    await shot('3-finish')
    await shot('4-finish-whole', true)
  })
}

mkdirSync(out, { recursive: true })
// Eight browsers at a time, and every one gets to close, also when one of them fails.
const queue = options.languages
  .split(',')
  .flatMap((language) =>
    options.widths
      .split(',')
      .flatMap((width) => chosen.map((trial) => () => run(trial, Number(width), language))),
  )
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      await next().catch((error: unknown) => {
        console.error(error)
        process.exitCode = 1
      })
    }
  }),
)
