import { renderToStaticMarkup } from 'react-dom/server'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { defaultRoutineEstimatedMinutes, type DefaultRoutine } from '@/data/defaultRoutines'
import type { Language } from '@/i18n'
import en from '@/i18n/locales/en.json'
import es from '@/i18n/locales/es.json'
import eu from '@/i18n/locales/eu.json'
import { findCharacterScene } from '@/lib/character/scenes'
import { withPlainColors } from './plainColors'

export const PICTURE = { width: 1200, height: 630 }
const LEFT = 80
const TEXT_WIDTH = 590
const FIGURE = { x: 710, y: 75, width: 430, height: 480 }
const TITLE_SIZES = [80, 72, 64, 56, 48]
const FACT_SIZE = 32

const texts: Record<Language, { exercises: (count: number) => string; more: string }> = {
  en: { exercises: (count) => `${count} ${count === 1 ? 'exercise' : 'exercises'}`, more: 'more' },
  es: { exercises: (count) => `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`, more: 'más' },
  eu: { exercises: (count) => (count === 1 ? 'ariketa 1' : `${count} ariketa`), more: 'gehiago' },
}
/** What the app asks on its first screen. */
const homeTitles: Record<Language, string> = {
  en: en.home.starterTitle,
  es: es.home.starterTitle,
  eu: eu.home.starterTitle,
}
const equipmentLabels = {
  en: en.catalog.equipment,
  es: es.catalog.equipment,
  eu: eu.catalog.equipment,
}

/** The width of a text in pixels, in the font of the picture. */
export type Measure = (text: string, size: number) => number
/** The box around what a piece of SVG draws, in its own units. */
export type Bounds = (content: string) => { x: number; y: number; width: number; height: number }

/** Breaks a text into lines that fit, or returns null when one word alone does not. */
function wrap(text: string, size: number, measure: Measure): string[] | null {
  const lines: string[] = []
  // A single letter at the end ("Full body A") stays with the word before it.
  for (const word of text.replace(/ (?=\S$)/, '\u00a0').split(' ')) {
    if (measure(word, size) > TEXT_WIDTH) return null
    const last = lines.at(-1)
    if (last !== undefined && measure(`${last} ${word}`, size) <= TEXT_WIDTH) {
      lines[lines.length - 1] = `${last} ${word}`
    } else lines.push(word)
  }
  return lines
}

/** The biggest title that takes at most `most` lines. */
function fitTitle(name: string, measure: Measure, most: number) {
  for (const size of TITLE_SIZES) {
    const lines = wrap(name, size, measure)
    if (lines && lines.length <= most) return { size, lines }
  }
  throw new Error(`"${name}" does not fit in its share picture`)
}

/** Equipment in at most two lines that break between items, and how many did not fit. */
export function equipmentLines(labels: string[], measure: Measure, more = 'more'): string[] {
  const fits = (line: string) => measure(line, FACT_SIZE) <= TEXT_WIDTH
  for (let shown = labels.length; shown > 0; shown -= 1) {
    const items = labels.slice(0, shown)
    if (shown < labels.length) items.push(`+${labels.length - shown} ${more}`)
    const lines: string[] = []
    for (const item of items) {
      const longer = lines.length ? `${lines.at(-1)} · ${item}` : item
      if (lines.length && fits(longer)) lines[lines.length - 1] = longer
      else lines.push(item)
    }
    if (lines.length <= 2) return lines
  }
  return []
}

function catalogIds({ blocks }: DefaultRoutine): string[] {
  return blocks.flatMap((block) => {
    if (block.kind === 'interval') return [block.catalogId]
    if (block.kind === 'sets') return [block.exercise.catalogId]
    return block.exercises.map(({ catalogId }) => catalogId)
  })
}

/** The first exercise with a figure. */
export function pictureExercise(routine: DefaultRoutine): string {
  const ids = catalogIds(routine)
  const id = ids.find(findCharacterScene)
  if (!id) throw new Error(`${routine.id} has no exercise with a figure`)
  return id
}

/** The picture of every page without its own, as an SVG. */
export function homePictureSvg(
  language: Language,
  theme: ReadonlyMap<string, string>,
  measure: Measure,
  bounds: Bounds,
): string {
  return pictureSvg(homeTitles[language], [], 'air-squat', theme, measure, bounds)
}

/** The picture of a library routine for link previews, as an SVG. */
export function sharePictureSvg(
  routine: DefaultRoutine,
  language: Language,
  theme: ReadonlyMap<string, string>,
  measure: Measure,
  bounds: Bounds,
): string {
  const exercises = new Set(catalogIds(routine)).size
  const facts = [
    `${defaultRoutineEstimatedMinutes(routine)} min · ${texts[language].exercises(exercises)}`,
    ...equipmentLines(
      routine.equipment.map((id) => equipmentLabels[language][id]),
      measure,
      texts[language].more,
    ),
  ]
  return pictureSvg(routine.name[language], facts, pictureExercise(routine), theme, measure, bounds)
}

/** The logo, a title and facts beside the figure of an exercise. */
function pictureSvg(
  name: string,
  facts: string[],
  catalogId: string,
  theme: ReadonlyMap<string, string>,
  measure: Measure,
  bounds: Bounds,
): string {
  const title = fitTitle(name, measure, 3)
  const lineHeight = title.size * 1.1
  const factHeight = FACT_SIZE * 1.4

  // Logo, title and facts are centred together.
  const height = 72 + 40 + title.lines.length * lineHeight + 24 + facts.length * factHeight
  const top = (PICTURE.height - height) / 2
  const titleTop = top + 72 + 40
  const factsTop = titleTop + title.lines.length * lineHeight + 24

  // The app frames the whole movement. Here the pose fills the space, whatever it is.
  const drawing = withPlainColors(
    renderToStaticMarkup(<ExerciseFigure catalogId={catalogId} label="" still />),
    theme,
  ).replace(/^<svg[^>]*>|<\/svg>$/g, '')
  const box = bounds(drawing)
  const figure = `<svg x="${FIGURE.x}" y="${FIGURE.y}" width="${FIGURE.width}" height="${FIGURE.height}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}">${drawing}</svg>`

  const text = renderToStaticMarkup(
    <>
      <rect {...PICTURE} fill="var(--accent-soft)" />
      <svg x={LEFT} y={top} width={72} height={72} viewBox="0 0 64 64">
        <rect width="64" height="64" rx="14" fill="var(--figure-shirt)" />
        <path
          d="M44 24a14 14 0 1 0 2 12H32"
          fill="none"
          stroke="#ffffff"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
      <g fontFamily="Noto Sans" fontWeight="700" fill="var(--ink)">
        <text x={LEFT + 92} y={top + 50} fontSize={40}>
          Gimlagun
        </text>
        {title.lines.map((line, i) => (
          <text
            key={line}
            x={LEFT}
            y={titleTop + i * lineHeight + title.size * 0.85}
            fontSize={title.size}
          >
            {line}
          </text>
        ))}
        {facts.map((line, i) => (
          <text
            key={line}
            x={LEFT}
            y={factsTop + i * factHeight + FACT_SIZE}
            fontSize={FACT_SIZE}
            fill={i === 0 ? 'var(--accent)' : 'var(--ink-muted)'}
          >
            {line}
          </text>
        ))}
      </g>
    </>,
  )

  return withPlainColors(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PICTURE.width}" height="${PICTURE.height}">${text}${figure}</svg>`,
    theme,
  )
}
