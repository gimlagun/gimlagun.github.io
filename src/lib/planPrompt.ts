import {
  exerciseCatalog,
  exerciseCategoryIds,
  localizedText,
  type EquipmentId,
} from '@/data/exercises'
import { defaultRoutineEstimatedMinutes, defaultRoutines } from '@/data/defaultRoutines'
import type { Metric } from '@/lib/routines'
import type { PlanSource, PlanSourceError } from './planSource'

/** Metric suffixes for the compact default target: a bare number means reps. */
const METRIC_SUFFIXES: Record<Metric, string> = {
  reps: '',
  time: 's',
  distance: 'm',
  calories: 'cal',
}

export type PlanBriefOptions = {
  goal: string
  /** ISO weekdays to train on. */
  weekdays: number[]
  sessionMinutes: number
  equipment: EquipmentId[]
  experience: 'beginner' | 'intermediate' | 'advanced'
  notes: string
  /** Language for routine names and descriptions in the answer. */
  outputLanguage: string
  /** Recent training the user chose to include (`buildTrainingSummary`). */
  training?: string | null
}

export const PLAN_SOURCE_SCHEMA_EXAMPLE = `{
  "planSourceVersion": 1,
  "name": "Full body",
  "description": "Three sessions a week that repeat until the plan is archived.",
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

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

const LANGUAGE_NAMES: Record<string, string> = { en: 'English', es: 'Spanish', eu: 'Basque' }

const BRIEF_START = 'You are an experienced strength and conditioning coach.'
const CHANGE_START = 'Change this training plan for Gimlagun, a workout tracker.'
const REPAIR_START = 'Your previous answer could not be imported by Gimlagun.'

/** True for text that begins with the prompt: pasted by mistake, or a whole chat with its answer. */
export function startsWithPlanBrief(text: string): boolean {
  return text.trimStart().startsWith(BRIEF_START)
}

/** True for the messages that carry a plan of their own, which is never the answer. */
export function isFollowUpPrompt(text: string): boolean {
  return [REPAIR_START, CHANGE_START].some((start) => text.trimStart().startsWith(start))
}

/** Text without the example plan of the prompts. */
export function withoutPromptExample(text: string): string {
  return text.replaceAll('\r\n', '\n').replaceAll(PLAN_SOURCE_SCHEMA_EXAMPLE, '')
}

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
 * One line per doable library routine: id, name, levels, estimate and the
 * equipment it needs. Same idea as the catalog index: the AI only needs a
 * stable reference and enough to decide whether the routine fits.
 */
export function buildLibraryIndex(options: {
  equipment: EquipmentId[]
  language?: string
}): string {
  const language = options.language ?? 'en'
  const available = new Set<EquipmentId>(['bodyweight', ...options.equipment])

  return defaultRoutines
    .filter((routine) => routine.equipment.every((item) => available.has(item)))
    .map(
      (routine) =>
        `${routine.id} | ${localizedText(routine.name, language)} | ${routine.levels.join(
          '/',
        )} | ${defaultRoutineEstimatedMinutes(routine)} min | ${routine.equipment.join(', ')}`,
    )
    .join('\n')
}

/**
 * The prompt the user copies into their own AI. It is always English: models
 * follow it best, and only the generated names and descriptions follow the app
 * language.
 */
export function buildPlanBrief(options: PlanBriefOptions): string {
  const catalog = buildCatalogIndex({ equipment: options.equipment })
  const library = buildLibraryIndex({ equipment: options.equipment })
  const language = LANGUAGE_NAMES[options.outputLanguage] ?? options.outputLanguage
  const days = [...options.weekdays]
    .sort((a, b) => a - b)
    .map((day) => `${WEEKDAY_NAMES[day - 1]} (${day})`)
    .join(', ')
  const equipment = options.equipment.length > 0 ? options.equipment.join(', ') : 'bodyweight only'

  return `${BRIEF_START}
Write a training plan for Gimlagun, a workout tracker.

Athlete
- Goal: ${options.goal.trim() || 'general fitness'}
- Experience: ${options.experience}
- Training days: ${days}
- Target session length: ${options.sessionMinutes} minutes (a ceiling, not a quota)
- Available equipment: ${equipment}
- Notes: ${options.notes.trim() || 'none'}
- Language for plan and routine names, descriptions and free-text exercise names: ${language}
${options.training ? `\nRecent training, from the app\n${options.training}\n` : ''}
How to answer
- If the goal or the notes leave something essential unclear, ask up to three short questions first and wait for the answers. Otherwise do not ask.
- Then answer in two parts. First a summary for the athlete, in ${language}: at most five short lines in plain words on how the week is organized and why it fits them. Then the whole plan as a single JSON object in one \`\`\`json code block, which the athlete copies into the app.
- If the athlete asks for changes later, answer with both parts again and the whole plan, not only what changed.

JSON rules
- planSourceVersion must be 1.
- weekdays use ISO numbering (1 = Monday ... 7 = Sunday); at most one entry per weekday. Train on the athlete's training days unless the notes ask for something else.
- A day is { "weekday": n, "routine": "name" } for one of your routines, { "weekday": n, "routine": null } for rest, or { "weekday": n, "library": "id" } for a library routine. Never give both routine and library.
- Omit rest days, or list them explicitly.
- Every routine referenced by a day must be defined in "routines"; the same routine may be used on several days.
- Routine names must be unique. "days", "routines" and every routine's "blocks" must not be empty.
- For each exercise prefer an id from the catalog below. If nothing fits, use a short free-text name.
- Give at most one of reps, seconds, meters or calories per exercise; omit it to use the catalog default.
- weightKg and restSeconds are optional numbers. Only set weightKg when the notes or the recent training give a load for that exercise, and fit it to the reps you ask for; otherwise omit it.
- rpe and note are optional, in an exercise or an interval. rpe is the target effort from 1 to 10 (8 means about 2 reps in reserve). note is one short cue shown while training, such as "3 s down", in the language of the plan. Keep the ones a routine already has.

Block semantics
- "sets": one exercise repeated for N sets. restSeconds is the rest between sets; it defaults to 90, so write restSeconds: 0 for continuous work. The app runs the sets on a clock, with the work and its rest in one window per set. setDurationSeconds is optional and replaces that clock: each set is capped at that time, which is how a single exercise is made to last an exact time. When you set it, restSeconds is added after each set. warmup is optional: ramp-up sets before the first one, such as [{ "reps": 5, "weightKg": 20 }], only for heavy lifts; their weightKg follows the same rule as the exercise's.
- "circuit": exercises repeated for N rounds. restBetweenRoundsSeconds defaults to 60. restBetweenExercisesSeconds defaults to 10 when the round has an exercise in seconds, so the app can call out each exercise, and to 0 otherwise. The app runs the rounds on a clock too. roundDurationSeconds is optional and replaces it: each round is capped at that time, which is how a block is made to last an exact time. It must cover the work of the whole round plus the time between exercises.
- "interval": cardio only, with no exercise list. "name" is the activity (for example "Running"). It is N rounds of workSeconds or workMeters, with restSeconds between rounds (default 0). Use workSeconds: with workMeters the athlete has to tap after every repeat, so use it only when the notes ask for distances. "exercise" is optional: the catalog id of the activity, so the app can show it.
- "amrap": as many rounds as possible of the listed exercises in durationSeconds. Use it for AMRAP finishers.
- "emom": the listed exercises start again every everySeconds (60 for every minute), for N rounds. What is left of each window is the rest, so the work must fit with time to spare.
- "ladder": the listed exercises, with the reps of each round in "scheme" (for example [21, 15, 9]). Give its exercises no target of their own.
- "forTime": N rounds of the listed exercises as fast as possible, with an optional timeCapSeconds. Like the ladder, it is hard: use them only when they suit the goal and the experience.
- If the notes ask for no rest, set every rest field to 0.

Timing
- Estimate work as 4 seconds per rep or calorie, 0.36 seconds per meter (6:00 min/km) and the given seconds for time targets; double it for exercises done on each side. Add rest, and about 60 seconds to change between blocks.
- sets: sets x work + (sets - 1) x restSeconds; the work is setDurationSeconds when set.
- circuit: rounds x round time + (rounds - 1) x restBetweenRoundsSeconds; the round time is roundDurationSeconds when set, otherwise the exercises plus rest between them.
- interval: rounds x work + (rounds - 1) x restSeconds. amrap: durationSeconds. emom: rounds x everySeconds.
- ladder: the work of every round + 30 s between rounds. forTime: timeCapSeconds when set, otherwise rounds x work.
- Each warmup set adds its work + 75 s.
- Keep the warmup, every block and the finisher within the target session length, leaving a few minutes for transitions. Finishing early is fine.
- When the notes fix a block duration, make the block add up to it and never exceed it.
- Always give a target when the catalog default is longer than the block (for example a 5000 m run or a 60 s plank inside a 6-minute block).

Hands-free flow
- The athlete should not have to touch the phone in the middle of a series, only between blocks that need equipment set up.
- Put blocks that use the same equipment next to each other when the training allows it.
- Never change the load of a barbell inside a block with several exercises.
- Prescribe easy cardio in seconds, not meters or calories.

Plan rules
- A plan is one weekly schedule that repeats until the athlete archives it; there is no per-week variation. Describe progression in the plan or routine descriptions.
- Follow the notes' structure exactly when it gives one: one block per requested part, in the requested order and with the requested durations.
- If the notes ask for a warmup, make it the first block (a circuit of mobility exercises) and count its time.
- Put the finisher last.
- With 6-7 training days, make at least one day light (mobility or recovery).
- There is no per-side field: for "each side" work use one entry with the per-side target and write "each side" in the routine description.

JSON shape (values are illustrative: use the athlete's days and session length; translate names and descriptions to the requested language)
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Library routines (id | name | levels | minutes | equipment)
Prefer a library routine when it fits the goal and the session length: use it on a day with "library" and do not define a routine for that day. Write a routine only when nothing in the library fits.
${library}

Catalog (id | name | default target)
The default target is a bare number for reps, with s for seconds, m for meters and cal for calories.
This is the complete list of exercises Gimlagun supports with the selected equipment; exercises that need other equipment are omitted on purpose, so do not report one as missing.
${catalog}
`
}

/**
 * Asks for a change to a plan. It repeats the whole brief, so it works in a new chat too. The
 * routines of a saved plan exist in the app: the answer may name them without writing them again.
 */
export function buildChangePrompt(
  options: PlanBriefOptions,
  { request, plan, saved }: { request: string; plan: PlanSource; saved: boolean },
): string {
  return `${CHANGE_START}

What the athlete asks for
${request.trim()}

How to change it
- Change what the athlete asks for and what follows from it. Keep the rest as it is: days, routines, exercises, names and loads.
- Answer as explained below, with the whole week in "days". Say in the summary what changed.
${
  saved
    ? `- The routines of the current plan are already in the app. Leave out of "routines" those that stay the same: a day may name them without defining them.
- Write in full every routine that changes or is new.`
    : '- Write in full every routine the current plan defines, also those that stay the same.'
}
- A day may name a routine that the current plan does not define: it is in the app. Keep it by name, or replace it with a new routine.
- In the current plan, setDurationSeconds and roundDurationSeconds of work in reps, meters or calories hold the work and the rest after it together: restSeconds 0 or restBetweenRoundsSeconds 0 next to them does not mean there is no rest, so do not add any. When you change the target or the exercises, change that window by the same time. A set in seconds is the exception: its setDurationSeconds is the work and restSeconds the rest.

Current plan
${JSON.stringify(plan, null, 1)}

The instructions for the plan still apply, except where the change says otherwise.

${buildPlanBrief({ ...options, goal: options.goal.trim() || 'the one of the current plan' })}`
}

export function buildRepairPrompt(errors: PlanSourceError[], original: string): string {
  const lines = errors.map(
    (error) => `- ${error.path}: ${error.code}${error.detail ? ` (${error.detail})` : ''}`,
  )

  return `${REPAIR_START} Fix it and answer again with the whole plan as a single JSON object in one \`\`\`json code block.

Errors
${lines.join('\n')}

Format reminder
- planSourceVersion must be 1.
- weekdays are ISO numbers 1..7, at most one entry each.
- every routine referenced by a day must exist in "routines"; routine names are unique.
- block kinds: sets, circuit, interval, amrap, emom, ladder, forTime.
- sets setDurationSeconds and circuit roundDurationSeconds cap each round and may already hold its rest, so restSeconds 0 next to them can be right; amrap has durationSeconds and exercises.
- emom has rounds, everySeconds and exercises; ladder has scheme (a list of whole numbers) and exercises; forTime has rounds, exercises and an optional timeCapSeconds.
- warmup, only in sets, is a list of { "reps": n, "weightKg": n }; weightKg is optional.
- at most one of reps, seconds, meters, calories per exercise.
- rpe (1 to 10) and note (a short text) are optional in an exercise or an interval.

Expected shape
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Previous answer
${original}
`
}
