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
  "name": "Full body - 8 weeks",
  "description": "Three sessions a week, repeated for the plan length.",
  "weeks": 8,
  "days": [
    { "weekday": 1, "routine": "Full body" },
    { "weekday": 3, "routine": "Full body" },
    { "weekday": 5, "routine": "Full body" }
  ],
  "routines": [
    {
      "name": "Full body",
      "description": "Ten-minute warmup, 6-minute blocks and a 2-minute AMRAP finisher.",
      "blocks": [
        { "kind": "circuit", "rounds": 2, "roundDurationSeconds": 300, "restBetweenRoundsSeconds": 0, "exercises": [
          { "exercise": "arm-circles", "reps": 10 },
          { "exercise": "cat-cow", "reps": 10 },
          { "exercise": "deep-squat-hold", "seconds": 30 }
        ]},
        { "kind": "sets", "exercise": "push-up", "sets": 4, "reps": 10, "restSeconds": 60 },
        { "kind": "circuit", "rounds": 3, "roundDurationSeconds": 120, "restBetweenRoundsSeconds": 0, "exercises": [
          { "exercise": "air-squat", "reps": 15 },
          { "exercise": "plank", "seconds": 30 }
        ]},
        { "kind": "interval", "name": "Running", "rounds": 6, "workSeconds": 60, "restSeconds": 0 },
        { "kind": "amrap", "durationSeconds": 120, "exercises": [
          { "exercise": "burpee", "reps": 5 },
          { "exercise": "air-squat", "reps": 10 }
        ]}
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
 * follow it best, and only the generated names and descriptions follow the app
 * language.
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
- Target session length: ${options.sessionMinutes} minutes (a ceiling, not a quota)
- Plan length: ${weeks}
- Available equipment: ${equipment}
- Notes: ${options.notes.trim() || 'none'}
- Language for plan and routine names, descriptions and free-text exercise names: ${options.outputLanguage}

Output rules
- Answer with a single JSON object and nothing else: no prose, no markdown fence.
- planSourceVersion must be 1.
- weekdays use ISO numbering (1 = Monday ... 7 = Sunday); at most one entry per weekday.
- Omit rest days, or list them as { "weekday": n, "routine": null }.
- Every routine referenced by a day must be defined in "routines"; the same routine may be used on several days.
- Routine names must be unique. "days", "routines" and every routine's "blocks" must not be empty.
- "weeks" is required: a positive integer, or null when the plan repeats forever.
- For each exercise prefer an id from the catalog below. If nothing fits, use a short free-text name.
- Give at most one of reps, seconds, meters or calories per exercise; omit it to use the catalog default.
- weightKg and restSeconds are optional numbers. Only set weightKg when the athlete gave a reference load; otherwise omit it.

Block semantics
- "sets": one exercise repeated for N sets. restSeconds is the rest between sets; it defaults to 90, so write restSeconds: 0 for continuous work. setDurationSeconds is optional: when set, each set is capped at that time, which is how a single exercise is made to last an exact time.
- "circuit": exercises repeated for N rounds. restBetweenExercisesSeconds defaults to 0 and restBetweenRoundsSeconds to 60. roundDurationSeconds is optional: when set, each round is capped at that time, which is how a block is made to last an exact time.
- "interval": cardio only, with no exercise list. "name" is the activity (for example "Running"). It is N rounds of workSeconds or workMeters, with restSeconds between rounds (default 0).
- "amrap": as many rounds as possible of the listed exercises in durationSeconds. Use it for AMRAP finishers.
- If the notes ask for no rest, set every rest field to 0.

Timing
- Estimate work as 3 seconds per rep or calorie, 0.3 seconds per meter (5:00 min/km) and the given seconds for time targets. Add rest.
- sets: sets x work + (sets - 1) x restSeconds; the work is setDurationSeconds when set.
- circuit: rounds x round time + (rounds - 1) x restBetweenRoundsSeconds; the round time is roundDurationSeconds when set, otherwise the exercises plus rest between them.
- interval: rounds x work + (rounds - 1) x restSeconds. amrap: durationSeconds.
- Keep the warmup, every block and the finisher within the target session length, leaving a few minutes for transitions. Finishing early is fine.
- When the notes fix a block duration, make the block add up to it and never exceed it.
- Always give a target when the catalog default is longer than the block (for example a 5000 m run or a 60 s plank inside a 6-minute block).

Plan rules
- A plan is one weekly schedule repeated for "weeks" weeks; there is no per-week variation. Describe progression in the plan or routine descriptions.
- Follow the notes' structure exactly when it gives one: one block per requested part, in the requested order and with the requested durations.
- If the notes ask for a warmup, make it the first block (a circuit of mobility exercises) and count its time.
- Put the finisher last.
- With 6-7 training days, make at least one day light (mobility or recovery).
- There is no per-side field: for "each side" work use one entry with the per-side target and write "each side" in the routine description.

JSON shape (values are illustrative: use the athlete's days, weeks and session length; translate names and descriptions to the requested language)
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
- every routine referenced by a day must exist in "routines"; routine names are unique.
- block kinds: sets, circuit, interval, amrap.
- sets setDurationSeconds and circuit roundDurationSeconds cap each round; amrap has durationSeconds and exercises.
- at most one of reps, seconds, meters, calories per exercise.

Expected shape
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Previous answer
${original}
`
}
