import {
  exerciseCatalog,
  exerciseCategoryIds,
  localizedText,
  type EquipmentId,
} from '@/data/exercises'
import { defaultRoutineEstimatedMinutes, defaultRoutines } from '@/data/defaultRoutines'
import type { EaseOnArea } from '@/data/planTemplates'
import type { Metric } from '@/lib/routines'
import { DEFAULT_REST_SECONDS } from './planBlock'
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
  timesPerWeek: number
  sessionMinutes: number
  equipment: EquipmentId[]
  experience: 'beginner' | 'intermediate' | 'advanced'
  easeOn: EaseOnArea[]
  notes: string
  /** Language for routine names and descriptions in the answer. */
  outputLanguage: string
  /** Recent training the user chose to include (`buildTrainingSummary`). */
  training?: string | null
}

export const PLAN_SOURCE_SCHEMA_EXAMPLE = `{
  "planSourceVersion": 2,
  "name": "Full body",
  "description": "Two sessions that take turns, three times a week.",
  "timesPerWeek": 3,
  "days": [
    { "routine": "Full body" },
    { "library": "easy-cardio" }
  ],
  "routines": [
    {
      "name": "Full body",
      "description": "Warmup, strength and a short finisher.",
      "blocks": [
        { "format": "timed", "rounds": 2, "workSeconds": 30, "restSeconds": 10, "exercises": [
          { "exercise": "arm-circles" },
          { "exercise": "cat-cow", "reps": 8 },
          { "exercise": "deep-squat-hold", "workSeconds": 45 }
        ]},
        { "format": "every", "rounds": 3, "restSeconds": 90, "exercises": [
          { "exercise": "push-up", "reps": "8-12", "rpe": 8, "note": "3 s down" }
        ]},
        { "format": "untilDone", "rounds": 3, "restBetweenExercisesSeconds": 15, "restBetweenRoundsSeconds": 60, "exercises": [
          { "exercise": "air-squat", "reps": [20, 15, "10+"] },
          { "exercise": "plank", "seconds": 30 }
        ]},
        { "format": "timed", "rounds": 4, "workSeconds": 30, "restSeconds": 30, "repeat": { "times": 2, "restSeconds": 120 }, "exercises": [
          { "exercise": "running", "rpe": 8 }
        ]},
        { "format": "forTime", "rounds": 3, "timeCapSeconds": 300, "exercises": [
          { "exercise": "burpee", "reps": [9, 6, 3] },
          { "exercise": "air-squat", "reps": [9, 6, 3] }
        ]},
        { "format": "amrap", "durationSeconds": 240, "exercises": [
          { "exercise": "burpee", "reps": 5 },
          { "exercise": "air-squat", "reps": 10 }
        ]}
      ]
    }
  ]
}`

const LANGUAGE_NAMES: Record<string, string> = { en: 'English', es: 'Spanish', eu: 'Basque' }

/** A language as the prompts name it, in English. */
export function languageName(language: string): string {
  return LANGUAGE_NAMES[language] ?? language
}

/** The rules of an exercise and its amount, the same for a plan and for one routine. */
export const AMOUNT_RULES = `- Give at most one of reps, seconds, meters or calories per exercise; omit it to use the catalog default.
- That amount is a number, or one of these texts: "8-10" (a range), "8+" (at least 8) or "max" (as many, or as long, as possible). When it changes from round to round, write a list with exactly one value per round, such as "reps": [12, 10, "8+"]. weightKg and rpe can be lists too. An amrap takes no lists.`

/** What each format of a block means. */
export const BLOCK_RULES = `Every block has a "format", which says who ends the work, and a list of "exercises", with one exercise or several. A round goes through all of them once.
- "every": work starts again on a clock, for N rounds, and what is left of each window is the rest. Give restSeconds, and the app makes a window with room for the work and that rest; or give everySeconds to set the window yourself (60 for an EMOM), without restSeconds: the work must then fit with time to spare. per is "round" (the default: a window holds the whole round) or "exercise" (each exercise has its own window). Use it for sets of reps, with one exercise, a superset or a circuit.
- "timed": the clock ends the work and the rest, for N rounds of workSeconds and restSeconds (default 0). Use it for holds, cardio intervals and stations by time. An exercise here needs no amount: the work is the time. It may have its own workSeconds. restBetweenRoundsSeconds is optional and replaces the rest after the last exercise of a round.
- "untilDone": the athlete taps Done after each exercise, for N rounds. restBetweenExercisesSeconds defaults to 0 and restBetweenRoundsSeconds to ${DEFAULT_REST_SECONDS}. Use it for distances, "max" sets and very heavy lifts, where nobody knows how long the work takes.
- "amrap": as many rounds as possible of the exercises in durationSeconds.
- "forTime": N rounds as fast as possible, with an optional timeCapSeconds. A ladder is this format with lists, such as "rounds": 3 and "reps": [21, 15, 9]. It is hard: use it only when it suits the goal and the experience.
- "repeat" is optional in any block: { "times": 2, "restSeconds": 180 } does the whole block twice with 3 minutes in between.
- readySeconds, time to get into position, is only for the blocks that already have it.
- For cardio, use the catalog id of the activity. "name" is optional and gives an exercise of the catalog another name, such as "Easy run".`

export const TIME_RULES = `- Estimate work as 4 seconds per rep or calorie, 0.36 seconds per meter (6:00 min/km) and the given seconds for time targets; double it for exercises done on each side. Add rest, and about 60 seconds to change between blocks.
- every: rounds x everySeconds; without it, the window is the work + 10 s to change between exercises + restSeconds.
- timed: rounds x (work + rest of every exercise). untilDone: rounds x work, plus the rests.
- amrap: durationSeconds. forTime: timeCapSeconds when set, otherwise the work of every round.
- For a range, count its top. repeat multiplies the block and adds its rest.
- Each warmup set adds its work + 75 s.`

export const LONG_DEFAULT_RULE = `- Always give a target when the catalog default is longer than the block (for example a 5000 m run inside a 6-minute block).`

export const HANDS_FREE_RULES = `- The athlete should not have to touch the phone in the middle of a series, only between blocks that need equipment set up: prefer every and timed to untilDone.
- Put blocks that use the same equipment next to each other when the training allows it.
- Never change the load of a barbell inside a block with several exercises.
- Prescribe easy cardio by time, not in meters or calories: one timed round.`

export const SIDES_RULE = `- For work on each side, use one entry with the target of one side: the app knows which exercises of the catalog go by sides. For a free-text exercise, add "perSide": true.`

export const CATALOG_INTRO = `The default target is a bare number for reps, with s for seconds, m for meters and cal for calories.
This is the complete list of exercises Gimlagun supports with the selected equipment; exercises that need other equipment are omitted on purpose, so do not report one as missing.`

/** What an answer must respect, for the repair prompts. */
export const FORMAT_REMINDER = `- every block has a "format" and "exercises". Formats: untilDone, timed, every, amrap, forTime.
- every has rounds and one of everySeconds and restSeconds; timed has rounds, workSeconds and restSeconds; untilDone has rounds, restBetweenExercisesSeconds and restBetweenRoundsSeconds; amrap has durationSeconds; forTime has rounds and an optional timeCapSeconds.
- repeat is optional: { "times": n, "restSeconds": n }.
- at most one of reps, seconds, meters, calories per exercise: a number, "8-10", "8+" or "max", or a list with exactly one of them per round. An amrap takes no lists, and the seconds of timed are its workSeconds.
- weightKg and rpe (1 to 10) are numbers, or a list with one per round. note is a short text.
- warmup, in an exercise, is a list of { "reps": n, "weightKg": n }; weightKg is optional.`

/** For changes: the window an `every` block was exported with. */
export const WINDOW_RULE =
  '- everySeconds holds the work and the rest after it together. When you change the target or the exercises of such a block, change it by the same time.'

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
  /** Exercises listed whatever they need, such as those of the routine to change. */
  alwaysIds?: readonly string[]
}): string {
  const language = options.language ?? 'en'
  const available = new Set<EquipmentId>(['bodyweight', ...options.equipment])
  const doable = exerciseCatalog.filter(
    (entry) =>
      options.alwaysIds?.includes(entry.id) || entry.equipment.every((item) => available.has(item)),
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
  const language = languageName(options.outputLanguage)
  const equipment = options.equipment.length > 0 ? options.equipment.join(', ') : 'bodyweight only'
  const easeOn = options.easeOn.map((area) => area.replace('-', ' ')).join(', ')

  return `${BRIEF_START}
Write a training plan for Gimlagun, a workout tracker.

Athlete
- Goal: ${options.goal.trim() || 'general fitness'}
- Experience: ${options.experience}
- Workouts per week: ${options.timesPerWeek}, on no fixed days
- Target session length: ${options.sessionMinutes} minutes (a ceiling, not a quota)
- Available equipment: ${equipment}
- Go easy on: ${easeOn || 'nothing in particular'}
- Notes: ${options.notes.trim() || 'none'}
- Language for plan and routine names, descriptions and free-text exercise names: ${language}
${options.training ? `\nRecent training, from the app\n${options.training}\n` : ''}
How to answer
- If the goal or the notes leave something essential unclear, ask up to three short questions first and wait for the answers. Otherwise do not ask.
- Then answer in two parts. First a summary for the athlete, in ${language}: at most five short lines in plain words on how the sessions take turns and why it fits them. Then the whole plan as a single JSON object in one \`\`\`json code block, which the athlete copies into the app.
- If the athlete asks for changes later, answer with both parts again and the whole plan, not only what changed.

JSON rules
- planSourceVersion must be 2.
- timesPerWeek is how often the athlete trains, from 1 to 7: the number above, unless the notes ask for something else.
- "days" is the list of sessions in the order they take turns, without weekdays or rest days. It may be shorter or longer than timesPerWeek: after the last session comes the first one again.
- A day is { "routine": "name" } for one of your routines, or { "library": "id" } for a library routine. Never give both routine and library.
- Every routine referenced by a day must be defined in "routines". Name each session once: a session that should differ each time is two routines.
- Routine names must be unique. "days", "routines" and every routine's "blocks" must not be empty.
- For each exercise prefer an id from the catalog below. If nothing fits, use a short free-text name.
${AMOUNT_RULES}
- Only set weightKg when the notes or the recent training give a load for that exercise, and fit it to the reps you ask for; otherwise omit it.
- rpe and note are optional. rpe is the target effort from 1 to 10 (8 means about 2 reps in reserve). note is one short cue shown while training, such as "3 s down", in the language of the plan. Keep the ones a routine already has.
- warmup is optional, in an exercise: ramp-up sets before the first one, such as [{ "reps": 5, "weightKg": 20 }], only for heavy lifts; their weightKg follows the same rule as the exercise's.

Blocks
${BLOCK_RULES}
- If the notes ask for no rest, set every rest field to 0.

Timing
${TIME_RULES}
- Keep the warmup, every block and the finisher within the target session length, leaving a few minutes for transitions. Finishing early is fine.
- When the notes fix a block duration, make the block add up to it and never exceed it.
${LONG_DEFAULT_RULE}

Hands-free flow
${HANDS_FREE_RULES}

Plan rules
- A plan is a list of sessions that take turns for as long as the athlete likes. The next one waits until the athlete trains, so never tie a session to a weekday or a date. Avoid two sessions in a row that tire the same muscles, also from the last one to the first. Describe progression in the plan or routine descriptions.
- Follow the notes' structure exactly when it gives one: one block per requested part, in the requested order and with the requested durations.
- If the notes ask for a warmup, make it the first block (several mobility exercises) and count its time.
- Put the finisher last.
- For the areas to go easy on, or that the athlete says hurt, choose exercises that load them less. Do not diagnose or prescribe rehabilitation.
- With 6-7 workouts a week, make at least one session light (mobility or recovery).
${SIDES_RULE}

JSON shape (it shows every format, not a good session. The values are illustrative: use the athlete's times a week and session length; translate names and descriptions to the requested language)
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Library routines (id | name | levels | minutes | equipment)
Prefer a library routine when it fits the goal and the session length: use it on a day with "library" and do not define a routine for that day. Write a routine only when nothing in the library fits.
${library}

Catalog (id | name | default target)
${CATALOG_INTRO}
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
- Answer as explained below, with every session in "days". Say in the summary what changed.
${
  saved
    ? `- The routines of the current plan are already in the app. Leave out of "routines" those that stay the same: a day may name them without defining them.
- Write in full every routine that changes or is new.`
    : '- Write in full every routine the current plan defines, also those that stay the same.'
}
- A day may name a routine that the current plan does not define: it is in the app. Keep it by name, or replace it with a new routine.
${WINDOW_RULE}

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
- planSourceVersion must be 2.
- "days" lists each session once, in order, without weekdays or rest days.
- every routine referenced by a day must exist in "routines"; routine names are unique.
${FORMAT_REMINDER}

Expected shape
${PLAN_SOURCE_SCHEMA_EXAMPLE}

Previous answer
${original}
`
}
