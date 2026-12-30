import { exerciseCatalogById } from '@/data/exercises'
import { roundPhases } from '@/data/defaultRoutines/build'
import {
  SIDE_CHANGE_SECONDS,
  amountTop,
  formatRounds,
  targetForRound,
  workSecondsOf,
} from './blockHelpers'
import type { Block, Exercise, Format } from './blockModel'
import { exerciseCatalogId, exerciseName, exerciseTakesWarmup } from './exerciseRef'
import {
  buildSourceBlock,
  exerciseFromSource,
  normalizeExerciseQuery,
  validatePlanSource,
  type CompiledPlanSource,
  type PlanSource,
  type PlanSourceBlock,
  type PlanSourceCue,
  type PlanSourceDay,
  type PlanSourceExercise,
  type PlanSourceRoutine,
  type PlanSourceWarmupSet,
} from './planSource'
import { planSwapKey, type PlanSwaps } from './planSwaps'
import type { TrainingPlan } from './plans'
import type { Metric, Routine, RoutineInput } from './routines'

const METRIC_FIELDS = {
  reps: 'reps',
  time: 'seconds',
  distance: 'meters',
  calories: 'calories',
} as const satisfies Record<Metric, keyof PlanSourceExercise>

/** The effort of the first round and the note, which the compact format has for each exercise. */
function exportCue(exercise: Exercise): PlanSourceCue {
  const { rpe } = targetForRound(exercise, 0)
  return {
    ...(rpe === null ? {} : { rpe }),
    ...(exercise.note === '' ? {} : { note: exercise.note }),
  }
}

/**
 * What the compact format cannot say, and what is written instead: a range or an open amount is
 * its top or the catalog's default, one target per round is the first, how the
 * sides go for a free-text exercise, getting ready and a rest between repeats are left out, and
 * a repeat is the block written that many times. Several exercises that the user ends with Done
 * come back on the clock, as every routine written this way has always done.
 */
function exportExercise(exercise: Exercise, format: Format): PlanSourceExercise {
  const target = targetForRound(exercise, 0)
  // The window is the work of a hold on the clock: its seconds are the format's.
  const value =
    format.kind === 'timed' && target.metric === 'time' && target.value === null
      ? workSecondsOf(format, exercise)
      : amountTop(target.value)
  return {
    exercise: exerciseCatalogId(exercise.ref) ?? exerciseName(exercise.ref, 'en'),
    ...(value === null ? {} : { [METRIC_FIELDS[target.metric]]: value }),
    ...(target.weightKg === null ? {} : { weightKg: target.weightKg }),
    ...exportCue(exercise),
  }
}

/** The scheme gives the amounts of a ladder; a target only tells a unit that is not the usual. */
function exportLadderExercise(exercise: Exercise, format: Format): PlanSourceExercise {
  const { metric } = targetForRound(exercise, 0)
  const id = exerciseCatalogId(exercise.ref)
  const usual = (id ? exerciseCatalogById.get(id)?.metric : undefined) ?? 'reps'
  const exported = exportExercise(exercise, format)
  if (metric === usual) {
    delete exported[METRIC_FIELDS[metric]]
  }

  return exported
}

/** Seconds to change sides on the clock, which a hold in turn keeps out of its rest. */
const sideChange = (exercise: Exercise): number =>
  exercise.sides === 'inTurn' ? SIDE_CHANGE_SECONDS : 0

function warmupSets(exercise: Exercise): PlanSourceWarmupSet[] {
  return exerciseTakesWarmup(exercise.ref)
    ? exercise.warmup.map(({ value, weightKg }) => ({
        reps: value,
        ...(weightKg === null ? {} : { weightKg }),
      }))
    : []
}

/** The ways to write one block, the one that comes back as it was first. */
function candidates(block: Block): PlanSourceBlock[] {
  const { format, exercises } = block
  const [only] = exercises
  const single = exercises.length === 1 && only ? only : null
  const list = exercises.map((exercise) => exportExercise(exercise, format))
  const found: PlanSourceBlock[] = []

  if (single && format.kind !== 'amrap' && format.kind !== 'forTime') {
    const warmup = warmupSets(single)
    const exported = list[0] ?? { exercise: '' }
    const sets = {
      kind: 'sets' as const,
      ...exported,
      ...(warmup.length > 0 ? { warmup } : {}),
    }
    switch (format.kind) {
      case 'untilDone':
        found.push({ ...sets, sets: format.rounds, restSeconds: format.restBetweenRounds })
        break
      case 'every':
        found.push({
          ...sets,
          sets: format.rounds,
          restSeconds: format.restBetweenRounds,
          setDurationSeconds: format.seconds,
        })
        break
      case 'timed':
        found.push({
          ...sets,
          sets: format.rounds,
          restSeconds: format.restSeconds + sideChange(single),
        })
        break
    }

    // An interval names its exercise; it is the way to write a distance to cover in rounds.
    const intervalRest =
      format.kind === 'untilDone'
        ? format.restBetweenRounds
        : format.kind === 'timed'
          ? format.restSeconds
          : null
    const metric = targetForRound(single, 0).metric
    if (intervalRest !== null && (metric === 'distance' || metric === 'time')) {
      const { ref } = single
      const catalogId = exerciseCatalogId(ref)
      const { name } = ref
      const interval: PlanSourceBlock = {
        kind: 'interval',
        ...(name ? { name } : {}),
        ...(catalogId ? { exercise: catalogId } : {}),
        rounds: format.rounds,
        ...(metric === 'distance'
          ? { workMeters: list[0]?.meters ?? 0 }
          : { workSeconds: format.kind === 'timed' ? workSecondsOf(format, single) : 0 }),
        restSeconds: intervalRest,
        ...exportCue(single),
      }
      // Rounds of distance to cover, with Done, are an interval first.
      found.splice(metric === 'distance' && format.rounds > 1 ? 0 : found.length, 0, interval)
    }
  }

  switch (format.kind) {
    case 'untilDone':
      found.push({
        kind: 'circuit',
        rounds: format.rounds,
        exercises: list,
        restBetweenExercisesSeconds: format.restBetweenExercises,
        restBetweenRoundsSeconds: format.restBetweenRounds,
      })
      break
    case 'every': {
      const windows = format.per === 'exercise' ? exercises.length : 1
      if (format.restBetweenRounds === 0 && windows === 1) {
        found.push({
          kind: 'emom',
          rounds: format.rounds,
          everySeconds: format.seconds,
          exercises: list,
        })
      }
      found.push({
        kind: 'circuit',
        rounds: format.rounds,
        exercises: list,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: format.restBetweenRounds,
        roundDurationSeconds: format.seconds * windows,
      })
      break
    }
    case 'timed': {
      const rest = format.restBetweenRounds ?? format.restSeconds
      const stations = list.map(exerciseFromSource)
      const last = roundPhases(stations, format.restSeconds, Number.POSITIVE_INFINITY)?.at(-1)
      const changes = exercises.filter((exercise) => exercise.sides === 'inTurn').length
      found.push({
        kind: 'circuit',
        rounds: format.rounds,
        exercises: list,
        restBetweenExercisesSeconds: format.restSeconds,
        restBetweenRoundsSeconds: last ? 0 : rest,
        ...(last
          ? { roundDurationSeconds: Math.round(last.endsAt + rest + SIDE_CHANGE_SECONDS * changes) }
          : {}),
      })
      break
    }
    case 'amrap':
      found.push({ kind: 'amrap', durationSeconds: format.seconds, exercises: list })
      break
    case 'forTime': {
      const scheme = laddered(block)
      if (scheme) {
        found.push({
          kind: 'ladder',
          scheme,
          exercises: exercises.map((exercise) => exportLadderExercise(exercise, format)),
        })
      }
      found.push({
        kind: 'forTime',
        rounds: format.rounds,
        ...(format.capSeconds === null ? {} : { timeCapSeconds: format.capSeconds }),
        exercises: list,
      })
      break
    }
  }

  return found
}

/** The amounts of a ladder when every exercise climbs the same one, round by round. */
function laddered(block: Block): number[] | null {
  const { format, exercises } = block
  const rounds = formatRounds(format)
  const [first] = exercises
  if (!first || rounds === null || rounds < 2 || first.targets.length !== rounds) {
    return null
  }

  const scheme = first.targets.map((target) => amountTop(target.value))
  const same = exercises.every((exercise) =>
    scheme.every((value, round) => amountTop(targetForRound(exercise, round).value) === value),
  )
  return same && scheme.every((value): value is number => value !== null) ? scheme : null
}

const withoutIds = (block: Block): string =>
  JSON.stringify(block, (key, value: unknown) => (key === 'id' ? undefined : value))

/** The first way of writing the block that builds the same one again, else the closest. */
function exportBlock(block: Block): PlanSourceBlock {
  const options = candidates(block)
  const once = { ...block, repeat: { times: 1, restSeconds: 0 }, readySeconds: null }
  return (
    options.find(
      (option) => withoutIds(buildSourceBlock(option, exerciseFromSource)) === withoutIds(once),
    ) ??
    options[0] ?? { kind: 'amrap', durationSeconds: 60, exercises: [] }
  )
}

/** A routine as a plan source. */
export function exportRoutine(
  routine: Pick<RoutineInput, 'name' | 'description' | 'blocks'>,
): PlanSourceRoutine {
  return {
    name: routine.name,
    ...(routine.description ? { description: routine.description } : {}),
    blocks: routine.blocks.flatMap((block) =>
      Array.from({ length: block.repeat.times }, () => exportBlock(block)),
    ),
  }
}

/** A saved plan, for a prompt. A routine without blocks is only named by its days. */
export function exportPlan(
  plan: Pick<TrainingPlan, 'name' | 'description' | 'days'>,
  routines: readonly Routine[],
): PlanSource {
  const days = plan.days.flatMap(({ weekday, routineId }) => {
    const routine = routines.find(({ id }) => id === routineId)
    return routine ? [{ weekday, routine }] : []
  })

  return {
    planSourceVersion: 1,
    name: plan.name,
    ...(plan.description ? { description: plan.description } : {}),
    days: days.map(({ weekday, routine }) => ({ weekday, routine: routine.name })),
    routines: [...new Set(days.map(({ routine }) => routine))]
      .filter(({ blocks }) => blocks.length > 0)
      .map(exportRoutine),
  }
}

/** The plan under review, with the user's edits. Untouched library days stay library days. */
export function exportReview(
  source: PlanSource,
  compiled: CompiledPlanSource,
  swaps: PlanSwaps,
): PlanSource {
  const routines = new Map<string, PlanSourceRoutine>()

  const days = source.days.map((day): PlanSourceDay => {
    const key = planSwapKey(day)
    const name = compiled.days.find(({ weekday }) => weekday === day.weekday)?.routineName ?? null
    const edited = key !== null && (swaps[key]?.length ?? 0) > 0
    if (name === null || ('library' in day && !edited)) {
      return day
    }

    const routine = compiled.routines.find(
      (entry) => normalizeExerciseQuery(entry.name) === normalizeExerciseQuery(name),
    )
    if (!routine) {
      return day
    }

    routines.set(name, exportRoutine(routine))
    return { weekday: day.weekday, routine: name }
  })

  return {
    planSourceVersion: 1,
    name: compiled.plan.name,
    ...(compiled.plan.description ? { description: compiled.plan.description } : {}),
    days,
    routines: [...routines.values()],
  }
}

/** The answer without the routines it repeats as they are, so their days keep the user's own. */
export function withoutUnchangedRoutines(answer: PlanSource, current: PlanSource): PlanSource {
  // Validation writes the fields of both in the same order.
  const checked = validatePlanSource(
    current,
    current.days.flatMap((day) => ('routine' in day && day.routine ? [day.routine] : [])),
  )
  if (!checked.ok) {
    return answer
  }

  const blocksByName = new Map(
    checked.source.routines.map(({ name, blocks }) => [
      normalizeExerciseQuery(name),
      JSON.stringify(blocks),
    ]),
  )
  return {
    ...answer,
    routines: answer.routines.filter(
      ({ name, blocks }) =>
        blocksByName.get(normalizeExerciseQuery(name)) !== JSON.stringify(blocks),
    ),
  }
}
