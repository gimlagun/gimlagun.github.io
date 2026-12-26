import { isRecord } from './validators'

/** A value the app had to choose because the answer gave a range. */
export type PlanAnswerFix = { path: string; from: string; to: number }

/** Number fields of a plan source, with the units an AI may write after the number. */
const NUMBER_UNITS: Record<string, readonly string[]> = {
  planSourceVersion: [],
  weekday: [],
  sets: ['set', 'sets'],
  rounds: ['round', 'rounds'],
  reps: ['rep', 'reps'],
  seconds: ['s', 'sec', 'secs', 'seconds'],
  meters: ['m', 'meters', 'metres'],
  calories: ['cal', 'cals', 'kcal', 'calories'],
  weightKg: ['kg'],
  restSeconds: ['s', 'sec', 'secs', 'seconds'],
  setDurationSeconds: ['s', 'sec', 'secs', 'seconds'],
  roundDurationSeconds: ['s', 'sec', 'secs', 'seconds'],
  restBetweenExercisesSeconds: ['s', 'sec', 'secs', 'seconds'],
  restBetweenRoundsSeconds: ['s', 'sec', 'secs', 'seconds'],
  workSeconds: ['s', 'sec', 'secs', 'seconds'],
  workMeters: ['m', 'meters', 'metres'],
  durationSeconds: ['s', 'sec', 'secs', 'seconds'],
}

const METRICS = ['reps', 'seconds', 'meters', 'calories'] as const

// Two decimals at most: "1,000" could be one or a thousand, so it stays an error.
const NUMBER_TEXT =
  /^(\d+(?:[.,]\d{1,2})?)(?:\s*(?:-|–|—|to)\s*(\d+(?:[.,]\d{1,2})?))?\s*([a-z]*)$/i

function numberFromText(text: string, key: string): { value: number; range: boolean } | null {
  const match = NUMBER_TEXT.exec(text.trim())
  const unit = match?.[3]?.toLowerCase() ?? ''
  if (!match?.[1] || (unit !== '' && !NUMBER_UNITS[key]?.includes(unit))) {
    return null
  }

  const low = Number(match[1].replace(',', '.'))
  const high = match[2] === undefined ? null : Number(match[2].replace(',', '.'))
  return high !== null && high < low ? null : { value: low, range: high !== null }
}

/**
 * The answer with the slips that have one sensible reading put right: numbers written as text,
 * empty optional fields, rest days without a routine. A range such as "8-10" becomes its low end,
 * where the athlete starts, and is reported so the review can say so. Anything else is left for
 * the validation to refuse.
 */
export function fixPlanAnswer(answer: unknown): { value: unknown; fixes: PlanAnswerFix[] } {
  const fixes: PlanAnswerFix[] = []

  function clean(value: unknown, path: string): unknown {
    if (Array.isArray(value)) {
      return value.map((entry, index) => clean(entry, `${path}[${index}]`))
    }
    if (!isRecord(value)) {
      return value
    }

    const result: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(value)) {
      const entryPath = path ? `${path}.${key}` : key
      // A null routine is a rest day; any other null is a field left empty.
      if ((entry === null && key !== 'routine') || (key === 'startDate' && entry === '')) {
        continue
      }

      const number =
        typeof entry === 'string' && Object.hasOwn(NUMBER_UNITS, key)
          ? numberFromText(entry, key)
          : null
      if (number?.range) {
        fixes.push({ path: entryPath, from: String(entry), to: number.value })
      }
      result[key] = number ? number.value : clean(entry, entryPath)
    }

    const positive = METRICS.some((metric) => Number(result[metric]) > 0)
    for (const metric of METRICS) {
      if (positive && result[metric] === 0) {
        delete result[metric]
      }
    }

    return result
  }

  const plan = clean(answer, '')
  if (!isRecord(plan) || !Array.isArray(plan.days)) {
    return { value: plan, fixes }
  }

  const days: unknown[] = plan.days.map((day: unknown) => {
    if (!isRecord(day)) {
      return day
    }
    if (day.library !== undefined && day.routine === null) {
      return Object.fromEntries(Object.entries(day).filter(([key]) => key !== 'routine'))
    }
    return Object.keys(day).join() === 'weekday' ? { ...day, routine: null } : day
  })
  const needsRoutines = days.some((day) => isRecord(day) && typeof day.routine === 'string')

  return {
    value: {
      ...plan,
      planSourceVersion: plan.planSourceVersion ?? 1,
      days,
      routines: plan.routines ?? (needsRoutines ? undefined : []),
    },
    fixes,
  }
}

const QUOTES = '"“”„‟«»'

/**
 * JSON with the slips of chat apps put right: curly quotes, comments, trailing commas, odd spaces
 * and line breaks inside text. Text between quotes is otherwise kept as it is.
 */
export function relaxJson(text: string): string {
  let result = ''
  let index = 0

  while (index < text.length) {
    const char = text[index] ?? ''

    if (QUOTES.includes(char)) {
      const straight = char === '"'
      let content = ''
      index += 1
      while (index < text.length) {
        const inner = text[index] ?? ''
        if (straight ? inner === '"' : QUOTES.includes(inner)) {
          break
        }
        if (inner === '\\') {
          content += inner + (text[index + 1] ?? '')
          index += 2
          continue
        }
        content += inner === '\n' || inner === '\t' ? ' ' : inner
        index += 1
      }
      // Without its closing quote the text is cut off: leave it broken.
      result += index < text.length ? `"${content}"` : `"${content}`
      index += 1
      continue
    }

    if (text.startsWith('//', index)) {
      const end = text.indexOf('\n', index)
      index = end === -1 ? text.length : end
      continue
    }
    if (text.startsWith('/*', index)) {
      const end = text.indexOf('*/', index)
      index = end === -1 ? text.length : end + 2
      continue
    }

    if (char === '}' || char === ']') {
      result = result.replace(/,\s*$/, '')
    }
    result += /[\u00a0\u200b\u2060\ufeff]/.test(char) ? ' ' : char
    index += 1
  }

  return result
}
