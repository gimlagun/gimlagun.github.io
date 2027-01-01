import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Disclosure } from '@/components/Disclosure'
import { ExerciseInstructions } from '@/components/ExerciseInstructions'
import { EditableTarget } from '@/components/workout/EditableTarget'
import { LastPerformanceHint } from '@/components/workout/LastPerformanceHint'
import { SetFields } from '@/components/workout/SetFields'
import { StageIcon } from '@/components/workout/StageIcon'
import type { SoundTool } from '@/hooks/useSoundTool'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseCatalogById } from '@/data/exercises'
import { holdingNow, targetLine } from '@/components/workout/runView'
import { isSetsBlock, targetForRound, workSecondsOf } from '@/lib/blockHelpers'
import type { Block } from '@/lib/blockModel'
import { blockMeta } from '@/lib/blockMeta'
import { blockPreset } from '@/lib/blockPreset'
import { exerciseDescription, exerciseTakesWeight } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { lastPerformedSets, type PerformanceSource } from '@/lib/history'
import { formatAmount, formatMetricValue } from '@/lib/metrics'
import type { Run, RunEntry } from '@/lib/runState'
import { timelineOf } from '@/lib/runTimeline'
import { blockSets } from '@/lib/swapExercise'
import { iconButton, stageButton, stageIconButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import {
  blockKind,
  isListBlock,
  stageEntryIndexes,
  stageWords,
  type Stage,
  type StageClock,
  type StageItem,
} from '@/lib/workoutStage'

/** The AMRAP that just ended, whose rounds can be set now that the hands are free. */
export type EndedAmrap = { blockId: string; rounds: number }

/** A small button for the few things that are not the main action. */
export type Tool = {
  label: string
  onClick: () => void
  /** It acts on the clock, and sits beside it as an icon. */
  icon?: 'restart'
}

function Clock({
  clock,
  paused,
  resting,
  tools,
  onAdjustRest,
}: {
  clock: StageClock
  paused: boolean
  /** The clock is a rest or a countdown of the workout, which can be made longer or shorter. */
  resting: boolean
  tools: Tool[]
  onAdjustRest: (deltaSeconds: number) => void
}) {
  const { t } = useTranslation()
  const label = t(`workout.${clock.kind}`)
  const preparing = clock.kind === 'rest' || clock.kind === 'getReady'
  const tone = !clock.running || paused ? 'text-ink-muted' : preparing ? 'text-accent' : 'text-ink'

  const time = (
    <div>
      <p
        className={`text-xs font-semibold tracking-wide uppercase compact:sr-only roomy:text-base display:text-xl ${preparing ? 'text-accent' : 'text-ink-muted'}`}
      >
        {label}
      </p>
      <p className={`stage-clock font-semibold tabular-nums ${tone}`}>
        {formatDuration(clock.seconds)}
      </p>
    </div>
  )

  if (!resting || paused) {
    return tools.length > 0 ? (
      <div className="flex items-center justify-between gap-3">
        {time}
        <div className="flex gap-2">
          {tools.map((tool) => (
            <button
              key={tool.label}
              type="button"
              onClick={tool.onClick}
              aria-label={tool.label}
              title={tool.label}
              className={stageIconButton}
            >
              <StageIcon name={tool.icon ?? 'restart'} />
            </button>
          ))}
        </div>
      </div>
    ) : (
      time
    )
  }

  return (
    <section
      aria-label={label}
      data-rest-controls
      className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1"
    >
      {time}
      <div className="flex gap-2 pb-1">
        {[-15, 15].map((delta) => (
          <button
            key={delta}
            type="button"
            onClick={() => onAdjustRest(delta)}
            className={`${stageButton} whitespace-nowrap`}
          >
            {delta < 0 ? '−' : '+'}15 s
          </button>
        ))}
      </div>
    </section>
  )
}

/** The words behind the figure: how the exercise is done and how it went last time. */
function HowTo({
  item,
  named,
  pastPerformance,
}: {
  item: StageItem
  /** Several exercises are on screen, so each text says whose it is. */
  named: boolean
  pastPerformance: PerformanceSource[]
}) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const instructions = instructionsOf(item)

  return (
    <div className="flex flex-col gap-1 text-sm text-ink-muted roomy:text-lg display:text-xl">
      {named ? <p className="font-semibold text-ink">{item.name}</p> : null}
      {instructions ? (
        <ExerciseInstructions instructions={instructions} />
      ) : (
        <p>{ownDescription(item, language)}</p>
      )}
      {named && item.exercise ? (
        <LastPerformanceHint
          performance={lastPerformedSets(pastPerformance, item.exercise, language)}
        />
      ) : null}
    </div>
  )
}

/** Before the start, under the name: what the whole block asks for, and not its first set. */
function blockWords(block: Block, title: string, t: TFunction): string {
  const kind = blockKind(block, t)
  const preset = blockPreset(block)
  // All the rests of a circuit take four lines on a phone: the full routine has them. The time cap
  // of a list is in the fold.
  const meta =
    preset === 'circuit' || preset === 'forTime'
      ? t('routines.blockMeta.roundCount', { count: blockSets(block) ?? 0 })
      : blockMeta(block, t)
  // A number never ends a line without its unit.
  return [kind === title ? null : kind, meta]
    .filter(Boolean)
    .join(' · ')
    .replace(/(\d) (?=(?:h|min|s)\b)/g, '$1\u00a0')
}

function instructionsOf(item: StageItem) {
  return item.catalogId ? exerciseCatalogById.get(item.catalogId)?.instructions : undefined
}

/** What the user wrote about an exercise of their own, which has no steps. */
function ownDescription(item: StageItem, language: string): string {
  return item.exercise ? exerciseDescription(item.exercise.ref, language) : ''
}

/**
 * What the figure is doing, in words and numbers: the name, the set, the one clock that matters
 * and what the set asks for. The name and the clock stay put; only what is below them scrolls.
 */
export function NowPanel({
  stage,
  headingRef,
  workout,
  paused,
  resting,
  loadsButtonRef,
  weightSummary,
  suggestionCount,
  onOpenLoads,
  shorterToday,
  amrapRounds,
  equipment,
  endedAmrap,
  onEndedAmrap,
  lastTime,
  tools,
  sound,
  moved,
  pastPerformance,
  onUndoMoved,
  onAdjustRest,
  onChange,
}: {
  stage: Stage
  headingRef: Ref<HTMLParagraphElement>
  workout: Run
  /** The clocks are stopped. */
  paused: boolean
  resting: boolean
  loadsButtonRef: Ref<HTMLButtonElement>
  /** The weights that are set, for the row that opens them; empty when none is. */
  weightSummary: string
  /** Exercises with a load or reps to try, waiting inside the weights for today. */
  suggestionCount: number
  /** Opens the weights of the session; null once it runs or when nothing takes a weight. */
  onOpenLoads: (() => void) | null
  /** The row that makes this workout shorter, before the start. */
  shorterToday: ReactNode
  /** Rounds of the AMRAP on screen. */
  amrapRounds: number
  /** Names of what to set up while the block waits for Start; empty otherwise. */
  equipment: string[]
  endedAmrap: EndedAmrap | null
  onEndedAmrap: (change: 'add' | 'remove', blockId: string) => void
  /** Seconds a ladder or for-time block took the last time. */
  lastTime: number | null
  tools: Tool[]
  sound: SoundTool
  /** Says that a block was just moved, which can still be taken back; null when none was. */
  moved: string | null
  pastPerformance: PerformanceSource[]
  onUndoMoved: () => void
  onAdjustRest: (deltaSeconds: number) => void
  /** Edits what is on screen: several entries when both sides share a timed set. */
  onChange: (
    key: string,
    indexes: number[],
    patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>,
  ) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const [showHowTo, setShowHowTo] = useState(false)
  const detailsRef = useRef<HTMLDivElement>(null)
  const foldRef = useRef<HTMLDivElement>(null)

  // The text opens at the top of the part that scrolls, which a small phone may show only in part.
  useEffect(() => {
    if (showHowTo && detailsRef.current) {
      detailsRef.current.scrollTop = 0
      detailsRef.current.scrollIntoView?.({ block: 'nearest' })
    }
  }, [showHowTo])

  const { block, step, items, clock, segment } = stage
  const single = items.length === 1 ? items[0] : undefined
  const exercise = single?.exercise ?? null
  const round = segment?.round ?? 0
  const kind = block?.format.kind

  // Nothing runs yet: the screen says what the first block asks for, and the rest is folded.
  const before = workout.startedAt === null
  const words = stageWords(stage, t)
  const { title } = words
  const detail = before && block ? blockWords(block, title, t) : words.detail

  // Sets the user counts are edited where they are logged; the clock logs the others. Before the
  // start the weights are set for the whole session, not for one set.
  const holding = holdingNow(workout)
  const entry = step ? workout.entries[step.key]?.[step.index] : undefined
  const editable =
    !before &&
    !holding &&
    segment?.ends.by === 'user' &&
    kind !== undefined &&
    kind !== 'amrap' &&
    kind !== 'forTime'
  const fields = editable && step && entry ? { step, entry } : null

  // A set the clock logs keeps its one line, which opens the same fields on request.
  const timedIndexes =
    !before && !holding && !fields && kind !== 'forTime' ? stageEntryIndexes(stage) : []
  const timedEntry =
    exercise && timedIndexes[0] !== undefined
      ? workout.entries[exercise.id]?.[timedIndexes[0]]
      : undefined
  const timedMetric = exercise ? targetForRound(exercise, round).metric : 'reps'
  const timedFields =
    exercise && timedEntry
      ? {
          exercise,
          entry: timedEntry,
          // The clock runs on the time of a hold, so only its weight can change.
          showValue: timedMetric !== 'time',
          showWeight: exerciseTakesWeight(exercise.ref, timedEntry.weightKg),
        }
      : null
  const editableTarget =
    timedFields && (timedFields.showValue || timedFields.showWeight) ? timedFields : null

  // The clock of a timed window already says how long it is; a list that changes from round to
  // round shows its amounts in a row instead of one of them.
  const timedWindow = kind === 'timed' && timedMetric === 'time'
  const hideValue = kind === 'forTime' && items.some((item) => item.varies)
  const varying = block?.exercises.find((item) => item.targets.length > 1)
  const scheme =
    hideValue && varying
      ? varying.targets.map((target) => formatAmount(target.metric, target.value)).join(' · ')
      : null
  // A hold and a station of a circuit say how long they last; an interval leaves that to the clock.
  const stationSeconds =
    timedWindow && exercise && block?.format.kind === 'timed' && blockPreset(block) !== 'interval'
      ? workSecondsOf(block.format, exercise)
      : null
  // The time of a station is the window of the clock when its own amount is open.
  const shownValue = editableTarget?.entry.value ?? (timedMetric === 'time' ? stationSeconds : null)
  // The fields start from the bottom of a range, so what is asked is said above them.
  const askedAbove =
    fields !== null && exercise && typeof targetForRound(exercise, round).value !== 'number'
  const targets = [
    (fields && !askedAbove) || editableTarget || holding
      ? null
      : exercise
        ? [
            stationSeconds === null ? null : formatMetricValue('time', stationSeconds),
            targetLine(exercise, t, unit, {
              side: stage.side,
              round,
              hideValue: hideValue || timedWindow,
            }),
          ]
            .filter(Boolean)
            .join(' · ') || null
        : null,
    before ? null : scheme,
    !before && kind === 'amrap' ? `${t('workout.roundsDone')}: ${amrapRounds}` : null,
    !before && block?.format.kind === 'forTime'
      ? `${t('workout.roundsDone')}: ${block.format.rounds}`
      : null,
  ].filter((text) => text !== null)

  const warmup =
    block &&
    isSetsBlock(block) &&
    exercise &&
    exercise.warmup.length > 0 &&
    !workout.entries[exercise.id]?.some((item) => item.done)
      ? exercise.warmup
          .map(
            (set) =>
              `${formatMetricValue(targetForRound(exercise, 0).metric, set.value)}${
                set.weightKg !== null ? ` × ${formatWeight(set.weightKg, unit)} ${unit}` : ''
              }`,
          )
          .join(' · ')
      : null
  // Counted by the user inside a window of the clock: what is left of it after Done is rest.
  const following = (() => {
    const line = timelineOf(workout)
    return segment ? line[line.findIndex((item) => item.id === segment.id) + 1] : undefined
  })()
  const selfPaced =
    segment !== null &&
    segment.role === 'work' &&
    segment.ends.by === 'clock' &&
    kind !== 'amrap' &&
    items.length > 0 &&
    items.every((item) => item.target.metric !== 'time') &&
    // Nothing is left of the last window: it ends with Done. Nor is the time to change sides.
    following !== undefined &&
    (segment.restInside ||
      !(following?.role === 'rest' || (following?.role === 'ready' && !following.betweenBlocks)))
  const hasHowTo = items.some((item) => instructionsOf(item) || ownDescription(item, language))

  // The −15 s and +15 s of a rest take the place beside the clock.
  const clockTools = clock && (!resting || paused) ? tools.filter((tool) => tool.icon) : []
  const otherTools = tools.filter((tool) => !clockTools.includes(tool))

  const note = 'text-sm text-ink-muted roomy:text-lg display:text-2xl'

  const lastSets =
    exercise && (fields || before) ? lastPerformedSets(pastPerformance, exercise, language) : null
  const cap = block?.format.kind === 'forTime' ? block.format.capSeconds : null
  const list = isListBlock(block)
  const notes = items.some((item) => item.exercise.note !== '') ? (
    <div className="flex shrink-0 flex-col gap-0.5">
      {items.map((item) =>
        item.exercise.note === '' ? null : (
          <p
            key={item.id}
            title={item.exercise.note}
            className={`${before ? '' : 'line-clamp-2'} text-sm text-ink-muted roomy:text-lg display:text-2xl`}
          >
            {items.length > 1 ? <span className="font-medium">{item.name}: </span> : null}
            {item.exercise.note}
          </p>
        ),
      )}
    </div>
  ) : null
  const extras = (
    <>
      {equipment.length > 0 ? (
        <p className="text-sm font-medium roomy:text-lg display:text-2xl">
          {t('workout.setUp', { items: equipment.join(', ') })}
        </p>
      ) : null}
      {warmup ? (
        <p className={note}>
          <span className="font-medium">{t('workout.warmup')}:</span> {warmup}
        </p>
      ) : null}
      {selfPaced ? <p className={note}>{t('workout.ownPace')}</p> : null}
      {list ? <p className={note}>{t('workout.wholeList')}</p> : null}
      {cap ? (
        <p className={note}>
          {t('workout.timeCap')}: {formatDuration(cap)}
        </p>
      ) : null}
      {lastTime !== null ? (
        <p className={note}>
          {t('workout.lastTime')} <span className="tabular-nums">{formatDuration(lastTime)}</span>
        </p>
      ) : null}
      {lastSets ? <LastPerformanceHint performance={lastSets} /> : null}
    </>
  )
  const toolButtons =
    otherTools.length > 0 ? (
      <div className="flex flex-wrap gap-2">
        {otherTools.map((tool) => (
          <button key={tool.label} type="button" onClick={tool.onClick} className={stageButton}>
            {tool.label}
          </button>
        ))}
      </div>
    ) : null
  const hasExtras =
    notes !== null ||
    toolButtons !== null ||
    equipment.length > 0 ||
    lastTime !== null ||
    Boolean(warmup || selfPaced || list || cap || lastSets)

  return (
    <section
      aria-label={t('workout.now')}
      className={`flex min-h-0 flex-col gap-2 px-4 pt-3 wide:pr-[max(1rem,env(safe-area-inset-right))] overflow-y-auto display:gap-2 wide:flex-1 display:px-8 display:pt-4`}
    >
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {!before && (stage.state !== 'done' || paused) ? (
            <p
              className={`text-xs font-semibold tracking-wide uppercase roomy:text-base display:text-2xl ${
                paused || stage.state === 'next' ? 'text-accent' : 'text-ink-muted'
              }`}
            >
              {paused
                ? t('workout.paused')
                : stage.state === 'next'
                  ? t('workout.next')
                  : t('workout.now')}
            </p>
          ) : null}
          <p
            ref={headingRef}
            tabIndex={-1}
            aria-live="polite"
            className="outline-none compact:flex compact:flex-wrap compact:items-baseline compact:gap-x-3"
          >
            <span className="stage-title font-semibold tracking-tight">{title}</span>
            {detail ? (
              <>
                <span className="sr-only"> · </span>
                <span className="block text-base font-medium text-ink-muted tabular-nums roomy:text-2xl display:text-3xl">
                  {detail}
                </span>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {hasHowTo ? (
            <button
              type="button"
              onClick={() => setShowHowTo((value) => !value)}
              aria-expanded={showHowTo}
              aria-controls="how-to"
              aria-label={t('workout.howTo')}
              title={t('workout.howTo')}
              className={`${stageIconButton} ${showHowTo ? 'bg-accent-soft text-accent' : ''}`}
            >
              <StageIcon name="howTo" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={sound.onClick}
            aria-label={sound.label}
            title={sound.label}
            className={stageIconButton}
          >
            <StageIcon name={sound.mode} />
          </button>
        </div>
      </div>

      {before ? null : notes}

      {clock && !before ? (
        <div className="shrink-0">
          <Clock
            clock={clock}
            paused={paused}
            resting={resting}
            tools={clockTools}
            onAdjustRest={onAdjustRest}
          />
        </div>
      ) : null}

      <div
        ref={detailsRef}
        className={`flex shrink-0 flex-col gap-3 pb-3 ${showHowTo && hasHowTo ? 'tall:min-h-40' : 'tall:min-h-16'} tall:shrink tall:overflow-y-auto tall:overscroll-contain display:gap-3`}
      >
        {hasHowTo ? (
          <div id="how-to" className={showHowTo ? 'flex flex-col gap-3' : 'hidden'}>
            {items.map((item) => (
              <HowTo
                key={item.id}
                item={item}
                named={items.length > 1}
                pastPerformance={pastPerformance}
              />
            ))}
          </div>
        ) : null}

        {endedAmrap ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium roomy:text-lg display:text-2xl">
              {t('workout.amrapRounds')}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onEndedAmrap('remove', endedAmrap.blockId)}
                disabled={endedAmrap.rounds === 0}
                aria-label={`${t('workout.amrap')} · ${t('workout.less')}`}
                className={iconButton}
              >
                −
              </button>
              <output className="min-w-6 text-center text-lg font-semibold tabular-nums display:text-4xl">
                {endedAmrap.rounds}
              </output>
              <button
                type="button"
                onClick={() => onEndedAmrap('add', endedAmrap.blockId)}
                aria-label={`${t('workout.amrap')} · ${t('workout.more')}`}
                className={iconButton}
              >
                +
              </button>
            </div>
          </div>
        ) : null}

        {targets.map((text) => (
          <p key={text} className="stage-target font-semibold tabular-nums">
            {text}
          </p>
        ))}

        {editableTarget ? (
          <EditableTarget
            id={`${editableTarget.exercise.id}:${timedIndexes.join()}`}
            text={
              targetLine(
                {
                  ...editableTarget.exercise,
                  targets: [
                    {
                      ...targetForRound(editableTarget.exercise, round),
                      value: shownValue,
                      weightKg: editableTarget.entry.weightKg,
                    },
                  ],
                },
                t,
                unit,
                { side: stage.side, hideValue: shownValue === null },
              ) || '–'
            }
          >
            <SetFields
              context={t('workout.now')}
              metric={timedMetric}
              entry={editableTarget.entry}
              exerciseRef={editableTarget.exercise.ref}
              showValue={editableTarget.showValue}
              showWeight={editableTarget.showWeight}
              onChange={(patch) => onChange(editableTarget.exercise.id, timedIndexes, patch)}
            />
          </EditableTarget>
        ) : null}

        {fields ? (
          <SetFields
            context={t('workout.now')}
            metric={fields.step.metric}
            entry={fields.entry}
            exerciseRef={exercise?.ref}
            showWeight={
              exercise !== null && exerciseTakesWeight(exercise.ref, fields.entry.weightKg)
            }
            onChange={(patch) => onChange(fields.step.key, [fields.step.index], patch)}
          />
        ) : null}

        {onOpenLoads ? (
          <button
            ref={loadsButtonRef}
            type="button"
            onClick={onOpenLoads}
            className={`flex min-h-14 w-full max-w-3xl shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-base leading-tight transition-colors roomy:min-h-16 roomy:px-5 roomy:text-lg display:min-h-24 display:px-6 display:text-2xl ${
              suggestionCount > 0
                ? 'border-accent bg-accent-soft'
                : 'border-line hover:bg-surface-raised'
            }`}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-semibold">{t('workout.loads')}</span>{' '}
                {suggestionCount > 0 ? (
                  <span className="text-xs font-semibold text-accent min-[360px]:text-sm roomy:text-base display:text-xl">
                    {t('workout.nextStep.count', { count: suggestionCount })}
                  </span>
                ) : null}
              </span>{' '}
              <span className="truncate text-ink-muted">
                {weightSummary || t('workout.noLoads')}
              </span>
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5 shrink-0 display:size-8"
            >
              <path d="m10 6 6 6-6 6" />
            </svg>
          </button>
        ) : null}

        {shorterToday}

        {before ? (
          hasExtras ? (
            <div ref={foldRef}>
              <Disclosure
                summary={t('workout.beforeStart')}
                onToggle={(open) => open && foldRef.current?.scrollIntoView?.({ block: 'nearest' })}
                summaryClassName="min-h-11 text-sm font-medium roomy:min-h-12 roomy:text-lg display:min-h-16 display:text-2xl"
              >
                <div className="flex flex-col gap-3 pb-1">
                  {notes}
                  {extras}
                  {toolButtons}
                </div>
              </Disclosure>
            </div>
          ) : null
        ) : (
          extras
        )}

        {moved ? (
          <p className={`flex flex-wrap items-center gap-x-2 ${note}`}>
            {moved} ·
            <button
              type="button"
              onClick={onUndoMoved}
              className="inline-flex min-h-11 items-center rounded-lg px-1 font-medium text-accent underline underline-offset-4"
            >
              {t('workout.undoSet')}
            </button>
          </p>
        ) : null}

        {before ? null : toolButtons}
      </div>
    </section>
  )
}
