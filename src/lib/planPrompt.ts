import {
  exerciseCatalog,
  exerciseCategoryIds,
  localizedText,
  type EquipmentId,
} from '@/data/exercises'
import type { Metric } from '@/lib/routines'
import type { PlanSourceError } from './planSource'

/** Metric suffixes for the compact default target: a bare number means reps. */
const METRIC_SUFFIXES: Record<Metric, string> = {
  reps: '',
  time: 's',
  distance: 'm',
  calories: 'cal',
}

export type PlanBriefOptions = {
  goal: string
  daysPerWeek: number
  sessionMinutes: number
  weeks: number | null
  equipment: EquipmentId[]
  experience: 'beginner' | 'intermediate' | 'advanced'
  notes: string
  /** Language for routine names and descriptions in the answer. */
  outputLanguage: string
}

export const PLAN_SOURCE_SCHEMA_EXAMPLE = `{
  "planSourceVersion": 1,
  "name": "Upper / Lower - 8 weeks",
  "description": "Four sessions per week, alternating upper and lower.",
  "weeks": 8,
  "days": [
    { "weekday": 1, "routine": "Upper A" },
    { "weekday": 2, "routine": "Lower A" },
    { "weekday": 4, "routine": "Upper B" },
    { "weekday": 5, "routine": "Lower B" }
  ],
  "routines": [
    {
      "name": "Upper A",
      "description": "Push emphasis",
      "blocks": [
        { "kind": "sets", "exercise": "bench-press", "sets": 4, "reps": 8, "weightKg": 60, "restSeconds": 90 },
        { "kind": "circuit", "rounds": 3, "restBetweenRoundsSeconds": 60, "exercises": [
          { "exercise": "barbell-row", "reps": 10 },
          { "exercise": "face-pull", "reps": 12 }
        ]},
        { "kind": "interval", "name": "Bike", "rounds": 8, "workSeconds": 30, "restSeconds": 60 }
      ]
    }
  ]
}`

/**
 * One line per doable exercise: id, name and default target, grouped by
 * category. Every listed exercise can be done with the selected equipment, so
 * repeating the equipment on each line would only cost tokens; descriptions,
 * instructions and muscle detail also stay in the app - the AI only needs
 * something stable to reference.
 *
 * The target is kept short: a bare number means reps, `s` seconds, `m` meters
 * and `cal` calories. Nothing is truncated, so the list stays complete as the
 * catalog grows.
 */
export function buildCatalogIndex(options: {
  equipment: EquipmentId[]
  language?: string
}): string {
  const language = options.language ?? 'en'
  const available = new Set<EquipmentId>(['bodyweight', ...options.equipment])
  const doable = exerciseCatalog.filter((entry) =>
    entry.equipment.every((item) => available.has(item)),
  )

  const lines: string[] = []

  for (const category of exerciseCategoryIds) {
    const entries = doable.filter((entry) => entry.category === category)
    if (entries.length === 0) {
      continue
    }

    lines.push(`## ${category}`)
    for (const entry of entries) {
      const target = `${entry.defaultValue}${METRIC_SUFFIXES[entry.metric]}`
      lines.push(`${entry.id} | ${localizedText(entry.name, language)} | ${target}`)
    }
    lines.push('')
  }

  return lines.join('\n').trim()
}

/**
 * The prompt the user copies into their own AI. It is always English: models
 * follow it best, and only the generated routine names follow the app language.
 */
export function buildPlanBrief(options: PlanBriefOptions): string {
  const catalog = buildCatalogIndex({ equipment: options.equipment })
  const weeks = options.weeks === null ? 'open-ended, repeats forever' : `${options.weeks} weeks`
  const equipment = options.equipment.length > 0 ? options.equipment.join(', ') : 'bodyweight only'

  return `You are an experienced strength and conditioning coach.
Write a training plan for Gimlagun, a workout tracker.

Athlete
- Goal: ${options.goal.trim() || 'general fitness'}
- Experience: ${options.experience}
- Training days per week: ${options.daysPerWeek}
- Target session length: ${options.sessionMinutes} minutes
- Plan length: ${weeks}
- Available equipment: ${equipment}
- Notes: ${options.notes.trim() || 'none'}
- Language for routine names and descriptions: ${options.outputLanguage}

Output rules
- Answer with a single JSON object and nothing else: no prose, no markdown fence.
- planSourceVersion must be 1.
- weekdays use ISO numbering (1 = Monday ... 7 = Sunday); at most one entry per weekday.
- Omit rest days, or list them as { "weekday": n, "routine": null }.
- Every routine referenced by a day must be defined in "routines".
- Block kinds are "sets", "circuit" and "interval".
- For each exercise prefer an id from the catalog below. If nothing fits, use a short free-text name.
- Give at most one of reps, seconds, meters or calories per exercise; omit it to use the catalog default.
- weightKg and restSeconds are optional numbers.
- Keep each session within the target length.

JSON shape
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Catalog (id | name | default target)
The default target is a bare number for reps, with s for seconds, m for meters and cal for calories.
This is the complete list of exercises Gimlagun supports with the selected equipment; exercises that need other equipment are omitted on purpose, so do not report one as missing.
${catalog}
`
}

export function buildRepairPrompt(errors: PlanSourceError[], original: string): string {
  const lines = errors.map(
    (error) => `- ${error.path}: ${error.code}${error.detail ? ` (${error.detail})` : ''}`,
  )

  return `Your previous answer could not be imported by Gimlagun. Fix it and answer again with only the JSON object.

Errors
${lines.join('\n')}

Format reminder
- planSourceVersion must be 1.
- weekdays are ISO numbers 1..7, at most one entry each.
- every routine referenced by a day must exist in "routines".
- block kinds: sets, circuit, interval.
- at most one of reps, seconds, meters, calories per exercise.

Expected shape
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Previous answer
${original}
`
}
