import { amountBottom, amountTop, targetForRound } from './blockHelpers'
import type { Exercise, Target } from './blockModel'
import type { Performance, Task } from './character/performance'
import type { Run } from './runState'
import { blockOfSegment, currentSegment, runPhase, timelineOf } from './runTimeline'
import type { Segment } from './segment'

/** Seconds before the work in which the figure waits: a countdown has time for more than a rest. */
const COUNTDOWN_WAIT = 10
const REST_WAIT = 3

function segmentBefore(run: Run, segment: Segment): Segment | undefined {
  const timeline = timelineOf(run)
  return timeline[timeline.findIndex(({ id }) => id === segment.id) - 1]
}

function workTask(run: Run, about: Segment, exercise: Exercise, target: Target): Task {
  const before = segmentBefore(run, about)?.role
  return {
    kind: 'work',
    side: about.side,
    metric: target.metric,
    // As the workout counts them: a hold runs to the top of its range, a set is logged at the bottom.
    value: target.metric === 'time' ? amountTop(target.value) : amountBottom(target.value),
    sides:
      exercise.sides === 'inTurn' && about.side === null
        ? 'inTurn'
        : exercise.sides === 'alternating'
          ? 'alternating'
          : 'one',
    ends: about.restInside ? 'window' : about.ends.by,
    inPosition: before === 'ready' || before === 'rest',
  }
}

/** The hold that a rest or a change of sides comes after, when it is of the same exercise. */
function heldBefore(
  run: Run,
  current: Segment,
  exercise: Exercise,
): { side: Segment['side'] } | null {
  const before = segmentBefore(run, current)
  return before?.role === 'work' &&
    !before.restInside &&
    before.exerciseIds.length === 1 &&
    before.exerciseIds[0] === exercise.id &&
    targetForRound(exercise, before.round).metric === 'time'
    ? { side: before.side }
    : null
}

/**
 * What the figure of the one exercise on screen does now. `about` is the work the screen is about:
 * the current one, or the one that a rest or a countdown leads to.
 */
export function stagePerformance(
  run: Run,
  about: Segment,
  exercise: Exercise,
  target: Target,
  now: number,
): Performance {
  const loop: Performance = {
    task: { kind: 'loop', side: about.side },
    startedAt: 0,
    frozenAt: null,
  }
  const { position, pausedAt } = run
  const current = currentSegment(run)
  const phase = runPhase(run, now)
  const kind = blockOfSegment(run, about)?.format.kind
  // Nobody knows which repetition is under way in work done at the user's own pace.
  if (!position || !current || phase === 'waiting' || kind === 'amrap' || kind === 'forTime') {
    return loop
  }

  const { lead, startedAt } = position
  if (lead && lead.elapsed > 0) {
    // Back from a pause: it goes on from where it stopped once the countdown is over.
    const task = workTask(run, about, exercise, target)
    return { task, startedAt: 0, frozenAt: lead.elapsed * 1000 }
  }

  if (lead) {
    return {
      task: {
        kind: 'ready',
        side: about.side,
        seconds: lead.seconds,
        wait: COUNTDOWN_WAIT,
        after: null,
      },
      startedAt: lead.startedAt,
      frozenAt: pausedAt,
    }
  }

  if (startedAt === null) {
    return loop
  }

  return {
    task:
      phase === 'work'
        ? workTask(run, about, exercise, target)
        : {
            kind: 'ready',
            side: about.side,
            seconds: position.seconds ?? 0,
            wait: phase === 'ready' ? COUNTDOWN_WAIT : REST_WAIT,
            after: heldBefore(run, current, exercise),
          },
    startedAt,
    frozenAt: pausedAt,
  }
}
