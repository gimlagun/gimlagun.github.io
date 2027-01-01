import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useConfirm } from '@/hooks/useConfirm'
import { useNow } from '@/hooks/useNow'
import { usePlans } from '@/hooks/usePlans'
import { ExerciseSwapPicker } from '@/components/ExerciseSwapPicker'
import { NowPanel, type EndedAmrap, type Tool } from '@/components/workout/NowPanel'
import { NowStrip } from '@/components/workout/NowStrip'
import { RoutineOutline, type OutlineActions } from '@/components/workout/RoutineOutline'
import { SessionLoadsPanel } from '@/components/workout/SessionLoadsPanel'
import { ShorterToday } from '@/components/workout/ShorterToday'
import { StageFigures } from '@/components/workout/StageFigures'
import { WorkoutBar, type LoggedSet, type MainAction } from '@/components/workout/WorkoutBar'
import { WorkoutHeader } from '@/components/workout/WorkoutHeader'
import { holdingNow } from '@/components/workout/runView'
import { formatTimeSpan } from '@/lib/format'
import { formatWeight } from '@/lib/units'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseLoadKind, exerciseName, exerciseTakesWeight } from '@/lib/exerciseRef'
import { acceptStep, declineStep, followsStep, nextSteps, type NextStep } from '@/lib/nextStep'
import { withHoldTime } from '@/lib/exerciseAmount'
import { bestWeight } from '@/lib/progression'
import { lastPerformedSets } from '@/lib/history'
import { lastBlockTime } from '@/lib/blockTimes'
import type { Exercise } from '@/lib/blockModel'
import { blockEquipment } from '@/lib/blockFlow'
import { blockIsEmpty } from '@/lib/blockHelpers'
import { clearActiveWorkout, getActiveWorkout } from '@/lib/activeWorkout'
import {
  buildSession,
  countDoneSets,
  totalSets,
  unrunAmraps,
  workoutProgress,
  workoutSteps,
  type WorkoutStep,
} from '@/lib/workout'
import { localDateKey } from '@/lib/dateKey'
import { shortenToday, wholeBlocks, wholeToday } from '@/lib/shorterToday'
import { canSwap, changeSets, swapInWorkout, undoSwap } from '@/lib/runChanges'
import {
  addRound,
  adjustRest,
  cancelWork,
  doLater,
  doNow,
  editEntry,
  endAmrap,
  finishWork,
  keepLoggedAway,
  laterMove,
  nowMove,
  pause,
  rateEntry,
  removeRound,
  restartWork,
  resume,
  runningClock,
  setLoad,
  skip,
  snapshotWork,
  start,
  toggleEntry as toggleRunEntry,
  undoDoLater,
  undoFinish,
  undoLoggedAway,
  type LaterMove,
  type WorkSnapshot,
} from '@/lib/runClock'
import type { Run, RunEntry } from '@/lib/runState'
import {
  blockOfSegment,
  currentSegment,
  needsClock,
  runPhase,
  segmentDone,
  sessionBlocks,
  sessionSeconds,
  timelineOf,
} from '@/lib/runTimeline'
import type { Segment } from '@/lib/segment'
import { runAction } from '@/lib/workoutRun'
import { announce } from '@/lib/announcements'
import { startingLoads } from '@/lib/startingLoads'
import { swapPreferences } from '@/lib/suggestions'
import { appendSession, loadSessions } from '@/lib/routines'
import { primaryButton, stageButton, stageDangerButton } from '@/lib/styles'
import { useSoundTool } from '@/hooks/useSoundTool'
import { primeSounds } from '@/lib/sounds'
import { countEvent } from '@/lib/usage'
import { hasFigures, isListBlock, workoutStage, type StageNext } from '@/lib/workoutStage'
import {
  finishQuestion,
  isResting,
  loadPastPerformance,
  type FinishedWorkout,
} from '@/lib/workoutSessionContext'

/** Taps on Done closer together than this are one tap. */
const DOUBLE_TAP_MS = 500

/**
 * What follows, in a few words. A station of the clock is called out by its name (and side); the
 * rest by its one step, such as "Squat · Set 3", or by the names of what it holds.
 */
function nextText(
  next: StageNext,
  steps: WorkoutStep[],
  t: (key: string) => string,
  calledOut: boolean,
): string {
  const names = next.items.map((item) => item.name).join(' + ')
  if (calledOut) {
    return next.side ? `${names} · ${t(`workout.sides.${next.side}`)}` : names
  }

  const [only, ...rest] = next.segment.logs
  const step =
    only && rest.length === 0
      ? steps.find((item) => item.key === only.exerciseId && item.index === only.index)
      : undefined
  return step?.label ?? names
}

export function WorkoutRun({
  workout,
  notes,
  onFinished,
}: {
  workout: Run
  notes: string
  onFinished: (finished: FinishedWorkout) => void
}) {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigate = useNavigate()
  const now = useNow()

  const { entries, startedAt } = workout
  // The blocks as the session runs them: loads applied, in session order.
  const blocks = sessionBlocks(workout)
  const phase = runPhase(workout, now)
  const current = currentSegment(workout)
  // A rest or a countdown into work is running.
  const restView = isResting(workout, now)
  // Done in a window of the clock: what is left of it is rest, and there is nothing to skip.
  const windowRest = phase === 'rest' && current?.role === 'work'
  const resting = restView && !windowRest
  const paused = workout.pausedAt !== null

  // What a block finished in one tap looked like before, so a slip can be taken back.
  const [blockUndo, setBlockUndo] = useState<WorkSnapshot | null>(null)
  // A block just moved, until the next logged set or Start: it can be taken back.
  const [moved, setMoved] = useState<{ move: LaterMove; to: 'later' | 'now' } | null>(null)
  // An exercise just swapped, with the workout as it was. The clock logging a set ends the offer.
  const [swapped, setSwapped] = useState<{ before: Run; done: number } | null>(null)
  const swapNews = swapped && swapped.done === countDoneSets(workout) ? swapped : null
  const movedText = moved
    ? t(moved.to === 'later' ? 'workout.laterMoved' : 'workout.nowMoved')
    : swapNews
      ? t('workout.swapped')
      : null
  // The exercise that the picker looks for a replacement of.
  const [swapping, setSwapping] = useState<string | null>(null)
  const { currentPlan } = usePlans()
  const swapOptions = useMemo(() => swapPreferences(currentPlan), [currentPlan])
  const [finishError, setFinishError] = useState<string | null>(null)
  // Last set ticked off, so the rest bar can ask for its effort while it rests.
  const [lastDone, setLastDone] = useState<{ key: string; index: number } | null>(null)
  // The sets a Done in a timed window logged together.
  const [lastRound, setLastRound] = useState<{ key: string; index: number }[] | null>(null)
  const [pastSessions] = useState(() => loadSessions())
  const [pastPerformance] = useState(loadPastPerformance)
  // What takes the screen from the figure for a moment.
  const [panel, setPanel] = useState<'routine' | 'loads' | null>(null)
  const showRoutine = panel === 'routine'
  // What screen readers hear about the rest; the ticking number stays silent.
  const [restNews, setRestNews] = useState<
    { seconds: number; ready: boolean } | 'over' | 'paused' | null
  >(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLParagraphElement>(null)
  const pauseRef = useRef<HTMLButtonElement>(null)
  const focusWasInRestRef = useRef(false)
  const lastDoneTapRef = useRef(0)

  const totalSetCount = totalSets(workout)
  const doneSets = countDoneSets(workout)
  const steps = useMemo(
    () => workoutSteps(workout, language, (key, options) => String(t(key, { ...options }))),
    // The steps follow the routine copy, its loads and the session order, not the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workout.routine, workout.loads, workout.blockOrder, language, t],
  )
  const stage = workoutStage({ run: workout, steps, language, now })
  const unit = useWeightUnit()
  // From the saved weights, not the ones picked here: taking a suggestion must not make another.
  // And from the whole routine: fewer sets today must not hide one that was missed the last time.
  const askedBlocks = wholeBlocks(workout)
  const suggestions = useMemo(
    () =>
      nextSteps({ ...workout.routine, blocks: askedBlocks }, pastSessions, {
        logged: pastPerformance,
        language,
        unit,
        now: new Date(),
      }),
    [workout.routine, askedBlocks, pastSessions, pastPerformance, language, unit],
  )
  const loadExercises = useMemo(() => {
    const unique = new Map<string, Exercise>()
    for (const block of blocks) {
      for (const exercise of block.exercises) {
        const takesWeight = exerciseTakesWeight(exercise.ref, exercise.targets[0]?.weightKg ?? null)
        if ((takesWeight || suggestions[exercise.id]) && !unique.has(exercise.id)) {
          unique.set(exercise.id, withHoldTime(block, exercise))
        }
      }
    }

    return [...unique.values()]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workout.routine, workout.loads, workout.blockOrder, suggestions])
  const showLoads = panel === 'loads' && loadExercises.length > 0
  // The weights the workout will use, in one line. The same exercise in two blocks says it once.
  const weightSummary = useMemo(() => {
    const parts = loadExercises.flatMap((exercise) => {
      const weights = exercise.targets.flatMap(({ weightKg }) =>
        weightKg === null ? [] : [formatWeight(weightKg, unit)],
      )
      if (weights.length === 0) {
        return []
      }

      const weight = `${[...new Set(weights)].join(' / ')} ${unit}`
      const assisted = exerciseLoadKind(exercise.ref) === 'assistance'
      return `${exerciseName(exercise.ref, language)} ${
        assisted ? t('workout.nextStep.help', { weight }) : weight
      }`
    })
    return [...new Set(parts)].join(' · ')
  }, [loadExercises, language, unit, t])
  const lastLoads = useMemo(() => {
    const result: Record<string, number> = {}
    for (const exercise of loadExercises) {
      const weights = (lastPerformedSets(pastPerformance, exercise, language)?.sets ?? []).flatMap(
        (set) => (set.actual.weightKg === null ? [] : [set.actual.weightKg]),
      )
      const best = bestWeight(weights, exerciseLoadKind(exercise.ref) === 'assistance')
      if (best !== null) {
        result[exercise.id] = best
      }
    }
    return result
  }, [loadExercises, pastPerformance, language])
  const soundTool = useSoundTool()
  const routineListRef = useRef<HTMLDivElement>(null)
  const loadsButtonRef = useRef<HTMLButtonElement>(null)
  const loadsHeadingRef = useRef<HTMLHeadingElement>(null)

  // The map opens where the user is, with what is done above it and what is left below.
  const currentBlock = stage.block
  const currentBlockId = currentBlock?.id
  useEffect(() => {
    // Only the list scrolls: scrollIntoView would also move the page.
    const list = routineListRef.current
    const row = showRoutine ? list?.querySelector('[data-current]') : null
    if (!list || !row) {
      return
    }

    const rowRect = row.getBoundingClientRect()
    const offset = rowRect.top - list.getBoundingClientRect().top
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({
      top: list.scrollTop + offset - Math.max(0, (list.clientHeight - rowRect.height) / 2),
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }, [currentBlockId, showRoutine])

  // Focus that was inside the rest controls must not vanish with them.
  useEffect(() => {
    const remember = (event: FocusEvent) => {
      focusWasInRestRef.current =
        event.target instanceof Element && event.target.closest('[data-rest-controls]') !== null
    }

    document.addEventListener('focusin', remember)
    return () => document.removeEventListener('focusin', remember)
  }, [])

  useEffect(() => {
    if (!restView && focusWasInRestRef.current) {
      focusWasInRestRef.current = false
      if (document.activeElement === document.body || document.activeElement === null) {
        ;(actionRef.current ?? headingRef.current)?.focus()
      }
    }
  }, [restView])

  // The rest is announced when it starts and when it ends, never as a number ticking.
  const restKey =
    restView && workout.position
      ? `${phase === 'ready' ? 'ready' : 'rest'}:${workout.position.segmentId}`
      : null
  const restNowRef = useRef({ seconds: 0, ready: false })
  restNowRef.current = { seconds: Math.ceil(stage.clock?.seconds ?? 0), ready: phase === 'ready' }
  const previousRestKeyRef = useRef(restKey)
  const restCancelledRef = useRef(false)
  useEffect(() => {
    const previous = previousRestKeyRef.current
    previousRestKeyRef.current = restKey

    if (restKey !== null && restKey !== previous) {
      setRestNews({ ...restNowRef.current })
    } else if (restKey === null && previous !== null) {
      // A countdown into work has no rest to be over: the work itself says so.
      setRestNews(restCancelledRef.current || previous.startsWith('ready') ? null : 'over')
      restCancelledRef.current = false
      // A tap on its way to Skip rest must not log the set that Done now stands for.
      lastDoneTapRef.current = Date.now()
    }
  }, [restKey])

  const restMessage = movedText
    ? movedText
    : restNews === null
      ? null
      : restNews === 'paused'
        ? t('workout.paused')
        : restNews === 'over'
          ? stage.step
            ? t('workout.restOver', { next: stage.step.label })
            : t('workout.restOverDone')
          : restNews.ready
            ? `${t('workout.getReady')}, ${formatTimeSpan(restNews.seconds)}`
            : t('workout.restStarted', { time: formatTimeSpan(restNews.seconds) })
  useEffect(() => {
    announce(restMessage)
  }, [restMessage, moved, swapped])

  // The new current exercise is where the user looks next, so the focus goes to its heading.
  useEffect(() => {
    if (moved || swapped) {
      headingRef.current?.focus()
    }
  }, [moved, swapped])
  useEffect(() => () => announce(null), [])

  // Pause and Resume trade places in the bar: the focus follows, so it never lands on the page.
  const wasPausedRef = useRef(paused)
  const focusFollowsRef = useRef(false)
  useEffect(() => {
    if (wasPausedRef.current !== paused && focusFollowsRef.current) {
      ;(paused ? actionRef : pauseRef).current?.focus()
    }
    focusFollowsRef.current = false
    wasPausedRef.current = paused
  }, [paused])

  const emptyRoutine = blocks.length === 0 || blocks.every(blockIsEmpty)

  /** The last move or swap can no longer be taken back. */
  function forgetMoves() {
    setMoved(null)
    setSwapped(null)
  }

  /** Lets the workout go a step further as the user asks for it. */
  function act(change: (current: Run, at: number) => Run) {
    return runAction(change)
  }

  /** The main button changes with the workout, so a tap right after the last one does nothing. */
  function freshTap(): boolean {
    const tappedAt = Date.now()
    if (tappedAt - lastDoneTapRef.current < DOUBLE_TAP_MS) {
      return false
    }

    lastDoneTapRef.current = tappedAt
    return true
  }

  /** An interruption that is not training: both clocks stop until Resume. */
  function pauseWorkout() {
    focusFollowsRef.current = document.activeElement === pauseRef.current
    act((run, at) => pause(run, at))
    setRestNews('paused')
  }

  function resumeWorkout() {
    // A double tap must not do what the button turns into.
    lastDoneTapRef.current = Date.now()
    primeSounds()
    focusFollowsRef.current = document.activeElement === actionRef.current
    act((run, at) => resume(run, at))
    setRestNews(null)
  }

  /** Takes back what the clock logged while nobody looked; the block waits for Start. */
  function undoAway() {
    ;(actionRef.current ?? headingRef.current)?.focus()
    setLastDone(null)
    act((run) => undoLoggedAway(run))
  }

  function dismissAway() {
    // Closed from the keyboard, its button must not take the focus with it.
    if (document.activeElement?.closest('[data-away-notice]')) {
      ;(actionRef.current ?? headingRef.current)?.focus()
    }
    act((run) => keepLoggedAway(run))
  }

  /** Start: the workout, a block that waits, or the clock of what is next. */
  function startClock() {
    forgetMoves()
    setBlockUndo(null)
    act((run, at) => start(run, at))
  }

  function toggleEntry(key: string, index: number) {
    const before = getActiveWorkout()
    const after = act((run, at) => toggleRunEntry(run, at, key, index))
    const done = after?.entries[key]?.[index]?.done === true

    setBlockUndo(null)
    if (done) {
      setLastRound(null)
      setFinishError(null)
      forgetMoves()
      setLastDone({ key, index })
    } else {
      // The rest belonged to the set that was taken back: nothing to announce as over.
      if (before && isResting(before, Date.now()) && after && !isResting(after, Date.now())) {
        restCancelledRef.current = true
      }
      if (lastDone?.key === key && lastDone.index === index) {
        setLastDone(null)
      }
    }
  }

  /** Takes back the last set, or every set of a round that Done logged together. */
  function undoLogged() {
    for (const row of loggedRows) {
      toggleEntry(row.key, row.index)
    }
    setLastRound(null)
  }

  function updateEntry(
    key: string,
    index: number,
    patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>,
  ) {
    act((run) => editEntry(run, key, index, patch))
  }

  /** Reps are the result of this set; a new weight also goes for the sets still to come. */
  function updateCurrent(
    key: string,
    indexes: number[],
    patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>,
  ) {
    const round = stage.segment?.round ?? 0
    act((run) => {
      const edited = indexes.reduce((next, index) => editEntry(next, key, index, patch), run)
      return patch.weightKg === undefined ? edited : setLoad(edited, key, round, patch.weightKg)
    })
  }

  /** Applies one load to an exercise for the session: its first target and what follows it. */
  function updateLoad(exerciseId: string, weightKg: number | null) {
    act((run) => setLoad(run, exerciseId, 0, weightKg))
  }

  function adjustRestBy(seconds: number) {
    focusWasInRestRef.current = Boolean(document.activeElement?.closest('[data-rest-controls]'))
    act((run, at) => adjustRest(run, at, seconds))
  }

  function skipRestNow() {
    if (!freshTap()) {
      return
    }

    // The button may give way to Pause alone: the focus must not vanish with it.
    focusWasInRestRef.current = document.activeElement === actionRef.current
    act((run, at) => skip(run, at))
  }

  /** Starts the clock of what waits: a window, a round, a hold or a block. */
  function startTimer() {
    primeSounds()
    lastDoneTapRef.current = Date.now()
    startClock()
  }

  /**
   * Done: logs what the work on screen was and goes on. A for-time block logs all that is left,
   * and its one tap can be taken back; a window or a round of the clock logs its sets together.
   */
  function markDone() {
    if (!freshTap()) {
      return
    }

    primeSounds()
    forgetMoves()
    setBlockUndo(null)
    setFinishError(null)
    setLastDone(null)
    setLastRound(null)

    const segment = currentSegment(workout)
    const open = (segment?.logs ?? []).filter(
      (log) => entries[log.exerciseId]?.[log.index]?.done !== true,
    )
    const list = isListBlock(stage.block)
    let snapshot: WorkSnapshot | null = null
    const after = act((run, at) => {
      snapshot = list ? snapshotWork(run, at) : null
      return finishWork(run, at)
    })
    if (list) {
      setBlockUndo(snapshot)
      return
    }

    const logged = open
      .filter((log) => after?.entries[log.exerciseId]?.[log.index]?.done === true)
      .map((log) => ({ key: log.exerciseId, index: log.index }))
    if (logged.length === 1) {
      setLastDone(logged[0] ?? null)
    } else if (logged.length > 1) {
      setLastRound(logged)
    }
  }

  function undoListBlock() {
    if (!blockUndo) {
      return
    }

    const snapshot = blockUndo
    act((run, at) => undoFinish(run, at, snapshot))
    setBlockUndo(null)
  }

  /** Moves a block and says so. The cancelled rest is no news: the move is. */
  function moveBlock(
    to: 'later' | 'now',
    find: (run: Run, at: number) => LaterMove | null,
    apply: (run: Run, at: number) => Run,
  ) {
    const wasResting = isResting(workout, Date.now())
    let move: LaterMove | null = null
    act((run, at) => {
      move = find(run, at)
      return apply(run, at)
    })

    if (move) {
      restCancelledRef.current = wasResting
      setLastDone(null)
      setSwapped(null)
      setMoved({ move, to })
    }
  }

  function doBlockNow(blockId: string) {
    moveBlock(
      'now',
      (run, at) => nowMove(run, at, blockId),
      (run, at) => doNow(run, at, blockId),
    )
    // Its figure and its Start are on the stage.
    setPanel(null)
  }

  /** One more set of a block, or one less, for this workout only. */
  function changeSetsOf(blockId: string, change: 1 | -1) {
    setFinishError(null)
    setBlockUndo(null)
    forgetMoves()
    act((run, at) => changeSets(run, at, blockId, change))
  }

  /** About 10 minutes less, only for this workout. */
  function makeShorter() {
    forgetMoves()
    act((run, at) => shortenToday(run, at, localDateKey(new Date(at))) ?? run)
  }

  /** The whole workout again. The sets that come back take the reps of a suggestion in use. */
  function makeWhole() {
    forgetMoves()
    act((run, at) =>
      Object.entries(suggestions)
        .filter(([id, step]) => step.reps !== null && run.entries[id] && followsStep(run, id, step))
        .reduce((next, [id, step]) => acceptStep(next, id, step), wholeToday(run, at)),
    )
  }

  function declineSuggestion(id: string, step: NextStep) {
    const { routine } = workout
    const exercise = routine.blocks.flatMap((block) => block.exercises).find((e) => e.id === id)
    const opening =
      startingLoads(routine, pastPerformance, language)[id] ??
      exercise?.targets.map(({ weightKg }) => weightKg) ??
      []
    act((run) => declineStep(run, id, step, opening))
  }

  /** Another exercise for what is left of one, with the weight of the last time. */
  function swapFor(catalogId: string) {
    const from = blocks.flatMap((block) => block.exercises).find(({ id }) => id === swapping)
    if (!from) {
      return
    }

    const wasResting = isResting(workout, Date.now())
    let before: Run | null = null
    const after = act((run, at) => {
      const next = swapInWorkout(run, at, from.id, catalogId, (changed) =>
        startingLoads({ ...run.routine, blocks: changed }, pastPerformance, language),
      )
      before = next === run ? null : run
      return next
    })
    if (!before || !after) {
      return
    }

    // The rest it cancelled is no news: the swap is.
    restCancelledRef.current = wasResting && !isResting(after, Date.now())
    setLastDone(null)
    setLastRound(null)
    setBlockUndo(null)
    setMoved(null)
    setSwapped({
      before,
      done: countDoneSets(after),
    })
    // The new exercise, or the way back, is on the stage.
    setPanel(null)
  }

  function undoMove() {
    if (swapNews) {
      setSwapped(null)
      act((run, at) => undoSwap(run, at, swapNews.before))
      headingRef.current?.focus()
      return
    }

    if (!moved) {
      return
    }

    setMoved(null)
    act((run, at) => undoDoLater(run, at, moved.move))
    headingRef.current?.focus()
  }

  function cancelHold() {
    act((run, at) => (holdingNow(run) ? cancelWork(run, at) : run))
  }

  /** The AMRAP work of a block that rounds are counted on: the one under way, else the last. */
  function amrapSegment(blockId: string): Segment | undefined {
    const own = timelineOf(workout).filter(
      (segment) => segment.blockId === blockId && segment.role === 'work',
    )
    return (
      own.find((segment) => segment.id === current?.id) ??
      [...own].reverse().find((segment) => workout.amrapsOver.includes(segment.id)) ??
      own[0]
    )
  }

  function addRoundTo(blockId: string) {
    const segment = amrapSegment(blockId)
    if (segment) {
      forgetMoves()
      act((run, at) => addRound(run, at, segment.id))
    }
  }

  function undoRoundOf(blockId: string) {
    const segment = amrapSegment(blockId)
    if (segment) {
      act((run) => removeRound(run, segment.id))
    }
  }

  const outlineActions: OutlineActions = {
    toggle: toggleEntry,
    update: updateEntry,
    addRound: addRoundTo,
    undoRound: undoRoundOf,
    doNow: doBlockNow,
    changeSets: changeSetsOf,
    swap: setSwapping,
  }

  /** Called again once confirmed: the clock went on behind the question, and may have logged a set. */
  function finishWorkout(confirmed = false) {
    const run = act((value) => value)
    if (!run) {
      return
    }

    const finishedAt = Date.now()
    const record = { ...buildSession({ run, now: finishedAt, language }), notes }

    if (record.items.length === 0) {
      setFinishError(t('workout.finishEmpty'))
      return
    }

    const question = finishQuestion(t, countDoneSets(run), totalSets(run), unrunAmraps(run))
    if (question && !confirmed) {
      ask({
        message: question,
        confirm: t('workout.finish'),
        keep: t('workout.keepTraining'),
        safe: true,
        onConfirm: () => finishWorkout(true),
      })
      return
    }

    if (!appendSession(record)) {
      setFinishError(t('workout.saveError'))
      return
    }

    countEvent('workout-finished')
    setFinishError(null)
    // The summary counts as a pause, so going back does not credit the time spent there.
    onFinished({
      session: record,
      workout: pause(run, finishedAt),
      wasPaused: run.pausedAt !== null,
    })
  }

  if (emptyRoutine) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.emptyTitle')}</h1>
        <Link to={`/routines/${workout.routine.id}/edit`} className={primaryButton}>
          {t('workout.editRoutine')}
        </Link>
      </div>
    )
  }

  const progress = workoutProgress(workout)

  const exercises = blocks.flatMap((block) => block.exercises)
  const loggedStep = steps.find(
    (step) => step.key === lastDone?.key && step.index === lastDone.index,
  )
  const loggedEntry = lastDone ? entries[lastDone.key]?.[lastDone.index] : undefined
  const loggedExercise = exercises.find((exercise) => exercise.id === lastDone?.key)
  const logged: LoggedSet | null =
    lastDone && loggedStep && loggedEntry?.done
      ? {
          id: `${lastDone.key}:${lastDone.index}`,
          key: lastDone.key,
          index: lastDone.index,
          name: null,
          entry: loggedEntry,
          metric: loggedStep.metric,
          exerciseRef: loggedExercise?.ref,
          showWeight:
            loggedExercise !== undefined &&
            exerciseTakesWeight(loggedExercise.ref, loggedEntry.weightKg),
        }
      : null
  // A Done in a timed window logged all its sets: each one can be corrected, the effort is for all.
  const roundRows: LoggedSet[] = (lastRound ?? []).flatMap(({ key, index }) => {
    const step = steps.find((item) => item.key === key && item.index === index)
    const entry = entries[key]?.[index]
    const exercise = exercises.find((item) => item.id === key)
    return step && entry?.done
      ? [
          {
            id: `${key}:${index}`,
            key,
            index,
            name: lastRound && lastRound.length > 1 ? step.label : null,
            entry,
            metric: step.metric,
            exerciseRef: exercise?.ref,
            showWeight: exercise !== undefined && exerciseTakesWeight(exercise.ref, entry.weightKg),
          },
        ]
      : []
  })
  const loggedRows = roundRows.length > 0 ? roundRows : logged ? [logged] : []
  // While the loads are being set up the current set is out of sight, so the main button starts
  // the workout instead of logging a set nobody has looked at.
  const settingUp = startedAt === null && showLoads

  function startFromBar() {
    primeSounds()
    // A double tap must not log the first set as well.
    lastDoneTapRef.current = Date.now()
    startClock()
  }

  // Something with a clock, or a setup, waits for Start: there is time to set it up.
  const waiting =
    phase === 'waiting' &&
    current !== null &&
    (current.role !== 'work' || needsClock(current)) &&
    !current.restInside
  const blockBegun = currentBlock
    ? currentBlock.exercises.some((exercise) => entries[exercise.id]?.some((entry) => entry.done))
    : false
  const equipment =
    currentBlock && waiting && !blockBegun
      ? blockEquipment(currentBlock).map((id) => t(`catalog.equipment.${id}`))
      : []

  const previousBlock = currentBlock
    ? blocks[blocks.indexOf(currentBlock) - 1]
    : blocks[blocks.length - 1]
  const previousAmrapWork = previousBlock
    ? timelineOf(workout).filter(
        (segment) => segment.blockId === previousBlock.id && segment.role === 'work',
      )
    : []
  const endedAmrap: EndedAmrap | null =
    previousBlock?.format.kind === 'amrap' &&
    !blockBegun &&
    previousAmrapWork.every((segment) => segmentDone(workout, segment))
      ? {
          blockId: previousBlock.id,
          rounds: previousAmrapWork.reduce(
            (sum, segment) => sum + (workout.amrapRounds[segment.id] ?? 0),
            0,
          ),
        }
      : null

  const holding = holdingNow(workout)
  const kind = current?.role === 'work' ? stage.block?.format.kind : undefined
  const running = current !== null && workout.position?.startedAt != null

  /** The one thing to press now, or null while the clock leads. */
  const action = ((): MainAction | null => {
    if (paused) {
      return { label: t('workout.resumeWorkout'), onClick: resumeWorkout }
    }
    if (stage.state === 'done' || !current) {
      return { label: t('workout.finish'), onClick: finishWorkout }
    }
    // The window of a round that is logged: nothing to skip, the next round starts when due.
    if (windowRest) {
      return null
    }
    if (restView) {
      return {
        label: phase === 'ready' ? t('workout.startNow') : t('workout.skipRest'),
        onClick: skipRestNow,
      }
    }
    if (settingUp) {
      return { label: t('workout.startWorkout'), onClick: startFromBar }
    }
    if (phase === 'waiting') {
      if (waiting) {
        return { label: t('workout.startTimer'), onClick: startTimer }
      }
      // A set of reps waits for the user's tap, once the workout has begun.
      return startedAt === null
        ? { label: t('workout.startWorkout'), onClick: startFromBar }
        : { label: t('workout.markDone'), onClick: markDone }
    }
    if (kind === 'amrap') {
      return {
        label: t('workout.completeRound'),
        onClick: () => stage.block && addRoundTo(stage.block.id),
      }
    }
    if (kind === 'forTime') {
      return { label: t('workout.finishBlock'), onClick: markDone }
    }
    return { label: t('workout.markDone'), onClick: markDone }
  })()

  const amrapRounds = stage.segment ? (workout.amrapRounds[stage.segment.id] ?? 0) : 0
  const tools: Tool[] = []
  if (holding) {
    tools.push({ label: t('workout.stopTimer'), onClick: cancelHold })
  }
  const onClockWork =
    current?.role === 'work' &&
    running &&
    current.ends.by === 'clock' &&
    kind !== 'amrap' &&
    !holding
  if (onClockWork) {
    tools.push({
      label: t('workout.restartRound'),
      icon: 'restart',
      onClick: () => {
        primeSounds()
        forgetMoves()
        act((run, at) => restartWork(run, at))
      },
    })
  }
  if (kind === 'amrap' && stage.block && amrapRounds > 0) {
    const blockId = stage.block.id
    tools.push(
      { label: t('workout.undoRound'), onClick: () => undoRoundOf(blockId) },
      {
        label: t('workout.endAmrap'),
        onClick: () => {
          const segment = amrapSegment(blockId)
          if (segment) {
            act((run, at) => endAmrap(run, at, segment.id))
          }
        },
      },
    )
  }
  if (
    current?.role === 'work' &&
    (kind === 'amrap' || kind === 'forTime') &&
    (running || (workout.banked[current.id] ?? 0) > 0)
  ) {
    tools.push({
      label: t('workout.resetTimer'),
      icon: 'restart',
      onClick: () => act((run, at) => restartWork(run, at)),
    })
  }
  if (laterMove(workout, now)) {
    tools.push({
      label: t('workout.doLater'),
      onClick: () => moveBlock('later', laterMove, doLater),
    })
  }

  // A machine that is taken: one exercise on screen, and no clock that the swap would stop.
  const [swapItem, ...otherItems] = stage.items
  if (
    swapItem &&
    otherItems.length === 0 &&
    (!runningClock(workout) || phase === 'rest') &&
    canSwap(workout, swapItem.id)
  ) {
    tools.push({ label: t('workout.swap'), onClick: () => setSwapping(swapItem.id) })
  }

  // The button that opens the loads leaves with them, so the focus moves along.
  function openLoads() {
    flushSync(() => setPanel('loads'))
    loadsHeadingRef.current?.focus()
  }

  function closeLoads() {
    flushSync(() => setPanel(null))
    ;(loadsButtonRef.current ?? headingRef.current)?.focus()
  }

  const listTime =
    currentBlock && isListBlock(currentBlock)
      ? lastBlockTime(pastSessions, workout.routine.id, currentBlock)
      : null
  // The screen already shows what follows a rest; the weights have nothing after them yet. Before
  // the start, the room goes to the weights for today.
  const nextBlock = stage.next ? blockOfSegment(workout, stage.next.segment) : undefined
  const nextLabel =
    startedAt !== null && stage.state === 'now' && stage.next
      ? nextText(
          stage.next,
          steps,
          (key) => t(key),
          nextBlock?.format.kind === 'timed' && nextBlock.exercises.length > 1,
        )
      : null
  const figures = hasFigures(stage)
  const browsing = showRoutine || showLoads
  const weightsShown = startedAt === null && loadExercises.length > 0
  // The least the figures keep above the numbers. Before the start they give way on a small phone,
  // so that the row with the weights is in sight; three or more need two rows with their names.
  const figureRows = browsing
    ? 'grid-rows-[minmax(0,1fr)]'
    : !weightsShown
      ? stage.items.length > 1
        ? 'grid-rows-[minmax(46%,1fr)_minmax(0,auto)]'
        : 'grid-rows-[minmax(34%,1fr)_minmax(0,auto)]'
      : stage.items.length > 2
        ? 'grid-rows-[minmax(37%,1fr)_minmax(0,auto)]'
        : stage.items.length === 2
          ? 'grid-rows-[minmax(33%,1fr)_minmax(0,auto)]'
          : 'grid-rows-[minmax(27%,1fr)_minmax(0,auto)]'

  // One screen that never scrolls: the figure and the clock are always in sight, whether the
  // device is on the floor or on the wall. A panel takes the room it needs, and the workout goes
  // on in one row above it.
  return (
    <div
      data-workout-stage
      className="flex h-dvh min-h-80 w-full flex-col pt-[env(safe-area-inset-top)] wide:pl-[env(safe-area-inset-left)]"
    >
      <WorkoutHeader
        name={workout.routine.name}
        doneSets={doneSets}
        totalSets={totalSetCount}
        progress={progress}
        elapsedSeconds={startedAt === null ? null : sessionSeconds(workout, now)}
        showRoutine={showRoutine}
        onToggleRoutine={() => setPanel(showRoutine ? null : 'routine')}
        awaySets={workout.loggedAway?.sets.length ?? 0}
        onUndoAway={undoAway}
        onDismissAway={dismissAway}
      />

      <div
        className={`grid min-h-0 flex-1 ${
          figures
            ? `${figureRows} wide:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] wide:grid-rows-[minmax(0,1fr)]`
            : 'mx-auto w-full max-w-5xl grid-rows-[minmax(0,1fr)]'
        }`}
      >
        {figures ? <StageFigures stage={stage} beside={browsing} /> : null}

        <div
          className={`flex min-h-0 min-w-0 flex-col ${figures || browsing ? '' : 'justify-between *:first:my-auto'}`}
        >
          {browsing ? (
            <NowStrip stage={stage} headingRef={headingRef} paused={paused} />
          ) : (
            <NowPanel
              stage={stage}
              headingRef={headingRef}
              workout={workout}
              paused={paused}
              resting={resting}
              loadsButtonRef={loadsButtonRef}
              weightSummary={weightSummary}
              suggestionCount={
                Object.entries(suggestions).filter(
                  ([id, step]) => step.kind !== 'same' && !followsStep(workout, id, step),
                ).length
              }
              onOpenLoads={weightsShown ? openLoads : null}
              shorterToday={
                startedAt === null ? (
                  <ShorterToday workout={workout} onShorter={makeShorter} onUndo={makeWhole} />
                ) : null
              }
              amrapRounds={amrapRounds}
              equipment={equipment}
              endedAmrap={endedAmrap}
              onEndedAmrap={(change, blockId) =>
                change === 'add' ? addRoundTo(blockId) : outlineActions.undoRound(blockId)
              }
              lastTime={listTime}
              tools={tools}
              sound={soundTool}
              moved={movedText}
              pastPerformance={pastPerformance}
              onUndoMoved={undoMove}
              onAdjustRest={adjustRestBy}
              onChange={updateCurrent}
            />
          )}

          {showLoads ? (
            <SessionLoadsPanel
              exercises={loadExercises}
              lastLoads={lastLoads}
              suggestions={suggestions}
              isAccepted={(id, step) => followsStep(workout, id, step)}
              onAccept={(id, step) => act((run) => acceptStep(run, id, step))}
              onDecline={declineSuggestion}
              headingRef={loadsHeadingRef}
              onClose={closeLoads}
              onChange={updateLoad}
            />
          ) : null}

          <div
            id="full-routine"
            ref={routineListRef}
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${showRoutine ? '' : 'hidden'}`}
          >
            {showRoutine ? (
              <>
                <RoutineOutline
                  workout={workout}
                  blocks={blocks}
                  currentBlock={currentBlock}
                  pastPerformance={pastPerformance}
                  actions={outlineActions}
                />
                {/* The end of the list is the end of the workout, also when it comes early. */}
                <div className="flex flex-wrap items-center justify-center gap-2 px-4 pt-2 pb-4">
                  {/* Once everything is done it is the main button instead. */}
                  {stage.state !== 'done' || paused ? (
                    <button type="button" onClick={() => finishWorkout()} className={stageButton}>
                      {t('workout.finish')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      ask({
                        message: t('workout.discardConfirm'),
                        confirm: t('workout.discardAction'),
                        keep: t('common.keepIt'),
                        onConfirm: () => {
                          clearActiveWorkout()
                          navigate('/routines')
                        },
                      })
                    }}
                    className={stageDangerButton}
                  >
                    {t('workout.discard')}
                  </button>
                </div>
              </>
            ) : null}
          </div>

          <WorkoutBar
            actionRef={actionRef}
            pauseRef={pauseRef}
            onPause={startedAt === null || paused ? null : pauseWorkout}
            resting={restView && !paused}
            logged={browsing ? [] : loggedRows}
            onRpe={(rpe) =>
              act((run) => {
                // One rating for the whole round: all of them get it, or all lose it.
                const clear = loggedRows[0]?.entry.rpe === rpe
                return loggedRows.reduce(
                  (next, row) =>
                    (next.entries[row.key]?.[row.index]?.rpe === rpe) === clear
                      ? rateEntry(next, row.key, row.index, rpe)
                      : next,
                  run,
                )
              })
            }
            onChangeLogged={(row, patch) => updateEntry(row.key, row.index, patch)}
            onUndoLogged={undoLogged}
            onUndoBlock={blockUndo && !browsing ? undoListBlock : null}
            action={
              action && {
                ...action,
                onClick: () => {
                  // The workout begins on the figure, not on the panel it was prepared in.
                  if (startedAt === null) {
                    setPanel(null)
                  }
                  action.onClick()
                },
              }
            }
            nextLabel={browsing ? null : nextLabel}
            error={finishError}
          />
        </div>
      </div>

      <ExerciseSwapPicker
        exercise={exercises.find(({ id }) => id === swapping) ?? null}
        options={swapOptions}
        onClose={() => setSwapping(null)}
        onSelect={swapFor}
      />
      {confirmDialog}
    </div>
  )
}
