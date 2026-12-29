import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useNow } from '@/hooks/useNow'
import { NowPanel, type EndedAmrap, type Tool } from '@/components/workout/NowPanel'
import { NowStrip } from '@/components/workout/NowStrip'
import { RoutineOutline, type OutlineActions } from '@/components/workout/RoutineOutline'
import { SessionLoadsPanel } from '@/components/workout/SessionLoadsPanel'
import { StageFigures } from '@/components/workout/StageFigures'
import { WorkoutBar, type LoggedSet, type MainAction } from '@/components/workout/WorkoutBar'
import { WorkoutHeader } from '@/components/workout/WorkoutHeader'
import { formatTimeSpan } from '@/lib/format'
import { exerciseLoadKind, exerciseTakesWeight } from '@/lib/exerciseRef'
import { bestWeight } from '@/lib/progression'
import { lastPerformedSets } from '@/lib/history'
import { lastBlockTime } from '@/lib/blockTimes'
import {
  blockEntryKeys,
  blockEquipment,
  blockExercises,
  blockIsEmpty,
  entryOccurrence,
  routineTotalSets,
} from '@/lib/blocks'
import { clearActiveWorkout, getActiveWorkout } from '@/lib/activeWorkout'
import { phaseLabel } from '@/lib/roundPhases'
import {
  buildSession,
  buildSteps,
  countDoneSets,
  isStepDone,
  unrunAmraps,
  workoutProgress,
  type WorkoutStep,
} from '@/lib/workout'
import {
  addRound,
  adjustRest,
  blockSeconds,
  canDoLater,
  cancelActivity,
  completeRound,
  doLater,
  editSet,
  endAmrap,
  finishListBlock,
  doNow,
  laterMove,
  loggedRound,
  nowMove,
  pause,
  rateSet,
  removeRound,
  resetBlock,
  restartRound,
  restoreBlock,
  roundRestSeconds,
  roundToConfirm,
  resume,
  sessionRoutine,
  sessionSeconds,
  setLoad,
  skipRest,
  snapshotBlock,
  startBlock,
  startHold,
  startTimedRound,
  startWorkout,
  toggleSet,
  undoDoLater,
  keepLoggedAway,
  undoLoggedAway,
  type BlockSnapshot,
  type LaterMove,
} from '@/lib/workoutClock'
import { runAction } from '@/lib/workoutRun'
import { announce } from '@/lib/announcements'
import {
  appendSession,
  loadSessions,
  type ActiveWorkout,
  type Exercise,
  type RoutineBlock,
  type SetEntry,
} from '@/lib/routines'
import { dangerButton, primaryButton, stageButton } from '@/lib/styles'
import { useSoundTool } from '@/hooks/useSoundTool'
import { primeSounds } from '@/lib/sounds'
import { countEvent } from '@/lib/usage'
import {
  blockOfStep,
  hasFigures,
  isListBlock,
  stepAfter,
  timedRoundOf,
  workoutStage,
} from '@/lib/workoutStage'
import {
  confirmFinish,
  isResting,
  loadPastPerformance,
  type FinishedWorkout,
} from '@/lib/workoutSessionContext'

/** Taps on Done closer together than this are one tap. */
const DOUBLE_TAP_MS = 500

export function WorkoutRun({
  workout,
  notes,
  onFinished,
}: {
  workout: ActiveWorkout
  notes: string
  onFinished: (finished: FinishedWorkout) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const now = useNow()

  const { entries, activity, startedAt } = workout
  const routine = useMemo(
    () => sessionRoutine(workout),
    // The routine as the session runs it: loads applied, blocks in session order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workout.routine, workout.loads, workout.blockOrder],
  )
  const blockClock = (blockId: string) => blockSeconds(workout, blockId, now)
  const resting = isResting(workout)
  // Done in a timed round: its window is a rest for the sets that follow, on the same clock.
  const roundDone = loggedRound(workout)
  const restView = resting || roundDone !== null
  const paused = workout.pausedAt !== null

  // What a block finished in one tap looked like before, so a slip can be taken back.
  const [blockUndo, setBlockUndo] = useState<BlockSnapshot | null>(null)
  // A block just moved, until the next logged set or Start: it can be taken back.
  const [moved, setMoved] = useState<{ move: LaterMove; to: 'later' | 'now' } | null>(null)
  const movedText = moved
    ? t(moved.to === 'later' ? 'workout.laterMoved' : 'workout.nowMoved')
    : null
  const [finishError, setFinishError] = useState<string | null>(null)
  // Last set ticked off, so the rest bar can ask for its effort while it rests.
  const [lastDone, setLastDone] = useState<{ key: string; index: number } | null>(null)
  // The sets a Done in a timed round logged together.
  const [lastRound, setLastRound] = useState<{ key: string; index: number }[] | null>(null)
  const [pastSessions] = useState(() => loadSessions())
  const [pastPerformance] = useState(loadPastPerformance)
  // What takes the screen from the figure for a moment. ?adjust opens the loads right away.
  const [panel, setPanel] = useState<'routine' | 'loads' | null>(
    searchParams.get('adjust') === '1' ? 'loads' : null,
  )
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

  const totalSets = useMemo(() => routineTotalSets(routine), [routine])
  const doneSets = useMemo(() => countDoneSets(routine, entries), [routine, entries])
  const steps = useMemo(() => buildSteps(routine, t, language), [routine, t, language])
  const loadExercises = useMemo(() => {
    const unique = new Map<string, Exercise>()
    for (const block of routine.blocks) {
      for (const exercise of blockExercises(block)) {
        const takesWeight = exerciseTakesWeight(exercise.ref, exercise.target.weightKg)
        if (takesWeight && !unique.has(exercise.id)) {
          unique.set(exercise.id, exercise)
        }
      }
    }

    return [...unique.values()]
  }, [routine])
  const showLoads = panel === 'loads' && loadExercises.length > 0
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
  const currentStep = steps.find((step) => !isStepDone(step, entries, blockClock))
  const soundTool = useSoundTool()
  const routineListRef = useRef<HTMLDivElement>(null)
  const loadsButtonRef = useRef<HTMLButtonElement>(null)
  const loadsHeadingRef = useRef<HTMLHeadingElement>(null)

  // The map opens where the user is, with what is done above it and what is left below.
  const currentBlockId = currentStep ? blockOfStep(routine, currentStep)?.id : undefined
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
    resting && activity
      ? `${activity.kind}:${activity.startedAt}`
      : roundDone && activity
        ? `done:${activity.startedAt}`
        : null
  const previousRestKeyRef = useRef(restKey)
  const restCancelledRef = useRef(false)
  useEffect(() => {
    const previous = previousRestKeyRef.current
    previousRestKeyRef.current = restKey

    if (
      restKey !== null &&
      restKey !== previous &&
      (activity?.kind === 'rest' || activity?.kind === 'ready')
    ) {
      setRestNews({ seconds: activity.seconds, ready: activity.kind === 'ready' })
    } else if (restKey !== null && restKey !== previous && activity?.kind === 'round') {
      setRestNews({ seconds: Math.ceil(roundRestSeconds(workout, Date.now()) ?? 0), ready: false })
    } else if (restKey === null && previous !== null) {
      // A countdown into work has no rest to be over: the work itself says so.
      setRestNews(restCancelledRef.current || previous.startsWith('ready') ? null : 'over')
      restCancelledRef.current = false
      // A tap on its way to Skip rest must not log the set that Done now stands for.
      lastDoneTapRef.current = Date.now()
    }
  }, [restKey, activity, workout])

  const restMessage = movedText
    ? movedText
    : restNews === null
      ? null
      : restNews === 'paused'
        ? t('workout.paused')
        : restNews === 'over'
          ? currentStep
            ? t('workout.restOver', { next: currentStep.label })
            : t('workout.restOverDone')
          : restNews.ready
            ? `${t('workout.getReady')}, ${formatTimeSpan(restNews.seconds)}`
            : t('workout.restStarted', { time: formatTimeSpan(restNews.seconds) })
  useEffect(() => {
    announce(restMessage)
  }, [restMessage, moved])

  // The new current exercise is where the user looks next, so the focus goes to its heading.
  useEffect(() => {
    if (moved) {
      headingRef.current?.focus()
    }
  }, [moved])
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

  const emptyRoutine = routine.blocks.length === 0 || routine.blocks.every(blockIsEmpty)

  /** Lets the workout go a step further as the user asks for it. */
  function act(change: (current: ActiveWorkout, at: number) => ActiveWorkout) {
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
    act((current, at) => pause(current, at))
    setRestNews('paused')
  }

  function resumeWorkout() {
    // A double tap must not do what the button turns into.
    lastDoneTapRef.current = Date.now()
    primeSounds()
    focusFollowsRef.current = document.activeElement === actionRef.current
    act((current, at) => resume(current, at))
    setRestNews(null)
  }

  /** Takes back what the clock logged while nobody looked; the block waits for Start. */
  function undoAway() {
    ;(actionRef.current ?? headingRef.current)?.focus()
    setLastDone(null)
    act((current) => undoLoggedAway(current))
  }

  function dismissAway() {
    // Closed from the keyboard, its button must not take the focus with it.
    if (document.activeElement?.closest('[data-away-notice]')) {
      ;(actionRef.current ?? headingRef.current)?.focus()
    }
    act((current) => keepLoggedAway(current))
  }

  function startClock() {
    setMoved(null)
    act((current, at) => startWorkout(current, at))
  }

  function toggleEntry(key: string, index: number) {
    const before = getActiveWorkout()
    const after = act((current, at) => toggleSet(current, at, key, index))
    const done = after?.entries[key]?.[index]?.done === true

    setBlockUndo(null)
    if (done) {
      setLastRound(null)
      setFinishError(null)
      setMoved(null)
      setLastDone({ key, index })
    } else {
      // The rest belonged to the set that was taken back: nothing to announce as over.
      if (before && isResting(before) && after && !isResting(after)) {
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
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) {
    act((current) => editSet(current, key, index, patch))
  }

  /** Reps are the result of this set; a new weight also goes for the sets still to come. */
  function updateCurrent(
    key: string,
    indexes: number[],
    patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
  ) {
    act((current) => {
      const edited = indexes.reduce(
        (workout, index) => editSet(workout, key, index, patch),
        current,
      )
      return patch.weightKg === undefined ? edited : setLoad(edited, key, patch.weightKg)
    })
  }

  /** Applies one load to an exercise for the session: target plus every set not done yet. */
  function updateLoad(exerciseId: string, weightKg: number | null) {
    act((current) => setLoad(current, exerciseId, weightKg))
  }

  function adjustRestBy(seconds: number) {
    focusWasInRestRef.current = Boolean(document.activeElement?.closest('[data-rest-controls]'))
    act((current, at) => adjustRest(current, at, seconds))
  }

  function skipRestNow() {
    if (!freshTap()) {
      return
    }

    // The button may give way to Pause alone: the focus must not vanish with it.
    focusWasInRestRef.current = document.activeElement === actionRef.current
    act((current, at) => skipRest(current, at))
  }

  function startTimedRoundNow() {
    primeSounds()
    lastDoneTapRef.current = Date.now()
    setMoved(null)
    setBlockUndo(null)
    act((current, at) => startTimedRound(current, at))
  }

  /** Logs everything left in a ladder or for-time block, as prescribed. */
  function finishList(block: RoutineBlock) {
    if (!freshTap()) {
      return
    }

    primeSounds()
    setMoved(null)
    setLastDone(null)
    setFinishError(null)

    let snapshot: BlockSnapshot | null = null
    act((current, at) => {
      snapshot = snapshotBlock(current, at, block.id)
      return finishListBlock(current, at, block.id)
    })
    setBlockUndo(snapshot)
  }

  function undoListBlock() {
    if (!blockUndo) {
      return
    }

    const snapshot = blockUndo
    act((current, at) => restoreBlock(current, at, snapshot))
    setBlockUndo(null)
  }

  /** Done in a timed window: logs the round as it went, and the window goes on as a rest. */
  function completeTimedRound() {
    if (!freshTap()) {
      return
    }

    primeSounds()
    setMoved(null)
    setBlockUndo(null)
    setFinishError(null)
    setLastDone(null)
    const round = roundToConfirm(workout)
    act((current, at) => completeRound(current, at))
    setLastRound(
      round
        ? blockEntryKeys(round.block).flatMap((key) =>
            (entries[key] ?? []).flatMap((_, index) => {
              const exercise = blockExercises(round.block).find((item) => item.id === key)
              return exercise && entryOccurrence(exercise, index) === round.roundIndex
                ? [{ key, index }]
                : []
            }),
          )
        : null,
    )
  }

  function completeStep(step: WorkoutStep) {
    if (!freshTap()) {
      return
    }

    primeSounds()
    toggleEntry(step.key, step.index)
  }

  function startBlockClock(blockId: string) {
    primeSounds()
    lastDoneTapRef.current = Date.now()
    setBlockUndo(null)
    setMoved(null)
    act((current, at) => startBlock(current, at, blockId))
  }

  function startSetHold(key: string, index: number) {
    primeSounds()
    lastDoneTapRef.current = Date.now()
    setMoved(null)
    act((current, at) => startHold(current, at, key, index))
  }

  /** Leaves the current block for the end of the session; whatever led into it is cancelled. */
  /** Moves a block and says so. The cancelled rest is no news: the move is. */
  function moveBlock(
    to: 'later' | 'now',
    find: (current: ActiveWorkout, at: number) => LaterMove | null,
    apply: (current: ActiveWorkout, at: number) => ActiveWorkout,
  ) {
    const wasResting = isResting(workout)
    let move: LaterMove | null = null
    act((current, at) => {
      move = find(current, at)
      return apply(current, at)
    })

    if (move) {
      restCancelledRef.current = wasResting
      setLastDone(null)
      setMoved({ move, to })
    }
  }

  function doBlockNow(blockId: string) {
    moveBlock(
      'now',
      (current, at) => nowMove(current, at, blockId),
      (current, at) => doNow(current, at, blockId),
    )
    // Its figure and its Start are on the stage.
    setPanel(null)
  }

  function undoMove() {
    if (!moved) {
      return
    }

    setMoved(null)
    act((current) => undoDoLater(current, moved.move))
    headingRef.current?.focus()
  }

  function cancelHold() {
    act((current, at) =>
      current.activity?.kind === 'hold' ? cancelActivity(current, at) : current,
    )
  }

  function addRoundTo(blockId: string) {
    setMoved(null)
    act((current, at) => addRound(current, at, blockId))
  }

  const outlineActions: OutlineActions = {
    toggle: toggleEntry,
    update: updateEntry,
    addRound: addRoundTo,
    undoRound: (blockId) => act((current) => removeRound(current, blockId)),
    doNow: doBlockNow,
  }

  function finishWorkout() {
    const current = act((value) => value)
    if (!current) {
      return
    }

    const finishedAt = Date.now()
    const loaded = sessionRoutine(current)
    const record = {
      ...buildSession({
        routine: loaded,
        entries: current.entries,
        startedAt: current.startedAt ?? finishedAt,
        finishedAt,
        durationSeconds: sessionSeconds(current, finishedAt),
        plan: current.plan,
        language,
        blockSeconds: (id) => blockSeconds(current, id, finishedAt),
      }),
      notes,
    }

    if (record.items.length === 0) {
      setFinishError(t('workout.finishEmpty'))
      return
    }

    const missingAmraps = unrunAmraps(loaded, current.entries, (id) =>
      blockSeconds(current, id, finishedAt),
    )
    if (
      !confirmFinish(
        t,
        countDoneSets(loaded, current.entries),
        routineTotalSets(loaded),
        missingAmraps,
      )
    ) {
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
      workout: pause(current, finishedAt),
      wasPaused: current.pausedAt !== null,
    })
  }

  if (emptyRoutine) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('workout.emptyTitle')}</h1>
        <Link to={`/routines/${routine.id}/edit`} className={primaryButton}>
          {t('workout.editRoutine')}
        </Link>
      </div>
    )
  }

  const progress = workoutProgress(routine, blockClock, doneSets, totalSets)

  const exercises = routine.blocks.flatMap((block) => blockExercises(block))
  const currentBlock = currentStep ? blockOfStep(routine, currentStep) : null
  const timedRound = currentStep ? timedRoundOf(currentBlock, currentStep) : null
  const nextStep = stepAfter(routine, steps, currentStep, (step) =>
    isStepDone(step, entries, blockClock),
  )
  const stage = workoutStage({
    workout,
    routine,
    steps,
    currentStep,
    nextStep,
    language,
    now,
  })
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
  // A Done in a timed round logged all its sets: each one can be corrected, the effort is for all.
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

  const ownRound =
    timedRound !== null &&
    activity?.kind === 'round' &&
    activity.blockId === timedRound.blockId &&
    activity.roundIndex === timedRound.roundIndex
  const roundIdle = timedRound !== null && !restView && !ownRound
  // A block with its own clock does nothing until the user starts it, so there is time to set
  // it up.
  const blockIdle =
    timedRound === null &&
    !restView &&
    currentBlock !== null &&
    !(activity?.kind === 'block' && activity.blockId === currentBlock.id) &&
    (currentBlock.kind === 'emom' ||
      currentBlock.kind === 'amrap' ||
      currentBlock.kind === 'interval' ||
      isListBlock(currentBlock))
  const waiting = roundIdle || blockIdle
  const blockBegun = currentBlock
    ? blockEntryKeys(currentBlock).some((key) => entries[key]?.some((entry) => entry.done))
    : false
  const equipment =
    currentBlock && waiting && !blockBegun
      ? blockEquipment(currentBlock).map((id) => t(`catalog.equipment.${id}`))
      : []

  const previousBlock = currentBlock
    ? routine.blocks[routine.blocks.indexOf(currentBlock) - 1]
    : routine.blocks.at(-1)
  const endedAmrap: EndedAmrap | null =
    previousBlock?.kind === 'amrap' &&
    !blockBegun &&
    blockClock(previousBlock.id) >= previousBlock.durationSeconds
      ? { blockId: previousBlock.id, rounds: entries[previousBlock.id]?.length ?? 0 }
      : null

  const holding = activity?.kind === 'hold'

  /** The one thing to press now, or null while the clock leads. */
  const action = ((): MainAction | null => {
    if (paused) {
      return { label: t('workout.resumeWorkout'), onClick: resumeWorkout }
    }
    if (!currentStep || !currentBlock) {
      return { label: t('workout.finish'), onClick: finishWorkout }
    }
    if (holding && stage.step) {
      const held = stage.step
      return { label: t('workout.markDone'), onClick: () => completeStep(held) }
    }
    // The window of a round that is logged: nothing to skip, the next round starts when due.
    if (roundDone) {
      return null
    }
    if (resting) {
      return {
        label: activity?.kind === 'ready' ? t('workout.startNow') : t('workout.skipRest'),
        onClick: skipRestNow,
      }
    }

    const holdIdle = currentStep.timerCapable && timedRound === null && !isListBlock(currentBlock)
    if (settingUp || (startedAt === null && !waiting && !holdIdle)) {
      return { label: t('workout.startWorkout'), onClick: startFromBar }
    }
    if (roundIdle) {
      return { label: t('workout.startTimer'), onClick: startTimedRoundNow }
    }
    if (blockIdle) {
      return { label: t('workout.startTimer'), onClick: () => startBlockClock(currentBlock.id) }
    }
    if (holdIdle) {
      return {
        label: t('workout.startTimer'),
        onClick: () => startSetHold(currentStep.key, currentStep.index),
      }
    }
    if (currentBlock.kind === 'amrap') {
      return { label: t('workout.completeRound'), onClick: () => addRoundTo(currentBlock.id) }
    }
    if (isListBlock(currentBlock)) {
      return { label: t('workout.finishBlock'), onClick: () => finishList(currentBlock) }
    }
    if (ownRound && roundToConfirm(workout)) {
      return { label: t('workout.markDone'), onClick: completeTimedRound }
    }
    // A timed interval ends on its own; Done only cuts it short.
    if (currentStep.autoComplete || (timedRound && currentBlock.kind !== 'interval')) {
      return null
    }
    return { label: t('workout.markDone'), onClick: () => completeStep(currentStep) }
  })()

  const amrapRounds = currentBlock?.kind === 'amrap' ? (entries[currentBlock.id]?.length ?? 0) : 0
  const tools: Tool[] = []
  if (holding) {
    tools.push({ label: t('workout.stopTimer'), onClick: cancelHold })
  }
  if (timedRound && ownRound) {
    tools.push({
      label: t('workout.restartRound'),
      icon: 'restart',
      onClick: () => {
        primeSounds()
        setMoved(null)
        act((current, at) => restartRound(current, at, timedRound.blockId, timedRound.roundIndex))
      },
    })
  }
  if (currentBlock?.kind === 'amrap' && amrapRounds > 0) {
    tools.push(
      { label: t('workout.undoRound'), onClick: () => outlineActions.undoRound(currentBlock.id) },
      {
        label: t('workout.endAmrap'),
        onClick: () => act((current) => endAmrap(current, currentBlock.id)),
      },
    )
  }
  if (currentBlock && !timedRound && blockClock(currentBlock.id) > 0) {
    tools.push({
      label: t('workout.resetTimer'),
      icon: 'restart',
      onClick: () => act((current) => resetBlock(current, currentBlock.id)),
    })
  }
  if (canDoLater(workout, now)) {
    tools.push({
      label: t('workout.doLater'),
      onClick: () => moveBlock('later', laterMove, doLater),
    })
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

  const listTime = isListBlock(currentBlock)
    ? lastBlockTime(pastSessions, workout.routine.id, currentBlock)
    : null
  // The screen already shows what follows a rest; the weights have nothing after them yet.
  const nextLabel = stage.nextPhase
    ? phaseLabel(stage.nextPhase, t, language)
    : stage.state === 'now'
      ? (nextStep?.label ?? null)
      : null
  const figures = hasFigures(stage)
  const browsing = showRoutine || showLoads

  // One screen that never scrolls: the figure and the clock are always in sight, whether the
  // device is on the floor or on the wall. A panel takes the room it needs, and the workout goes
  // on in one row above it.
  return (
    <div
      data-workout-stage
      className="flex h-dvh min-h-80 w-full flex-col pt-[env(safe-area-inset-top)] wide:pl-[env(safe-area-inset-left)]"
    >
      <WorkoutHeader
        name={routine.name}
        doneSets={doneSets}
        totalSets={totalSets}
        progress={progress}
        elapsedSeconds={sessionSeconds(workout, now)}
        showRoutine={showRoutine}
        onToggleRoutine={() => setPanel(showRoutine ? null : 'routine')}
        awaySets={workout.loggedAway?.sets.length ?? 0}
        onUndoAway={undoAway}
        onDismissAway={dismissAway}
      />

      <div
        className={`grid min-h-0 flex-1 ${
          figures
            ? `${browsing ? 'grid-rows-[minmax(0,1fr)]' : stage.items.length > 1 ? 'grid-rows-[minmax(46%,1fr)_minmax(0,auto)]' : 'grid-rows-[minmax(34%,1fr)_minmax(0,auto)]'} wide:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] wide:grid-rows-[minmax(0,1fr)]`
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
              onOpenLoads={startedAt === null && loadExercises.length > 0 ? openLoads : null}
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
                  routine={routine}
                  currentBlock={currentBlock}
                  pastPerformance={pastPerformance}
                  actions={outlineActions}
                />
                {/* The end of the list is the end of the workout, also when it comes early. */}
                <div className="flex flex-wrap items-center justify-center gap-2 px-4 pt-2 pb-4">
                  {/* Once everything is done it is the main button instead. */}
                  {currentStep || paused ? (
                    <button type="button" onClick={finishWorkout} className={stageButton}>
                      {t('workout.finish')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t('workout.discardConfirm'))) {
                        clearActiveWorkout()
                        navigate('/routines')
                      }
                    }}
                    className={dangerButton}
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
              act((current) => {
                // One rating for the whole round: all of them get it, or all lose it.
                const clear = loggedRows[0]?.entry.rpe === rpe
                return loggedRows.reduce(
                  (next, row) =>
                    (next.entries[row.key]?.[row.index]?.rpe === rpe) === clear
                      ? rateSet(next, row.key, row.index, rpe)
                      : next,
                  current,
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
    </div>
  )
}
