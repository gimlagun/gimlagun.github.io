import { useState, type ReactNode, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { LastPerformanceHint } from '@/components/workout/ExerciseInfo'
import { SetFields } from '@/components/workout/SetFields'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseCatalogById, localizedText } from '@/data/exercises'
import { exerciseDescription, exerciseLoadKind, exerciseTakesWeight } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { lastPerformedSets, type PerformanceSource } from '@/lib/history'
import { formatMetricValue } from '@/lib/metrics'
import type { ActiveWorkout, SetEntry } from '@/lib/routines'
import { iconButton, stageButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import type { WorkoutStep } from '@/lib/workout'
import {
  isListBlock,
  targetText,
  type Stage,
  type StageClock,
  type StageItem,
} from '@/lib/workoutStage'

/** The AMRAP that just ended, whose rounds can be set now that the hands are free. */
export type EndedAmrap = { blockId: string; rounds: number }

/** A small button for the few things that are not the main action. */
export type Tool = { label: string; onClick: () => void }

function Clock({
  clock,
  paused,
  resting,
  onAdjustRest,
}: {
  clock: StageClock
  paused: boolean
  /** The clock is a rest or a countdown of the workout, which can be made longer or shorter. */
  resting: boolean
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
      <p className={`stage-clock font-mono font-semibold tabular-nums ${tone}`}>
        {formatDuration(clock.seconds)}
      </p>
    </div>
  )

  if (!resting || paused) {
    return time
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

/** The words behind the figure: what the exercise is, how it is done and how it went last time. */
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
  const texts = howToTexts(item, language)

  return (
    <div className="flex flex-col gap-1 text-sm text-ink-muted roomy:text-lg display:text-xl">
      {named ? <p className="font-semibold text-ink">{item.name}</p> : null}
      {texts.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {named && item.exercise ? (
        <LastPerformanceHint
          performance={lastPerformedSets(pastPerformance, item.exercise, language)}
        />
      ) : null}
    </div>
  )
}

function howToTexts(item: StageItem, language: string): string[] {
  const catalog = item.catalogId ? exerciseCatalogById.get(item.catalogId) : undefined
  const description = item.exercise
    ? exerciseDescription(item.exercise.ref, language)
    : catalog
      ? localizedText(catalog.description, language)
      : ''

  return [
    description,
    catalog?.instructions ? localizedText(catalog.instructions, language) : '',
  ].filter((text) => text !== '')
}

/**
 * What the figure is doing, in words and numbers: the name, the set, the one clock that matters
 * and what the set asks for. The name and the clock stay put; only what is below them scrolls, or
 * gives way to the full routine.
 */
export function NowPanel({
  stage,
  headingRef,
  workout,
  paused,
  resting,
  collapsed,
  loads,
  loadsOpen,
  amrapRounds,
  equipment,
  endedAmrap,
  onEndedAmrap,
  lastTime,
  tools,
  moved,
  pastPerformance,
  onUndoMoved,
  onAdjustRest,
  onChange,
}: {
  stage: Stage
  headingRef: Ref<HTMLParagraphElement>
  workout: ActiveWorkout
  /** The clocks are stopped. */
  paused: boolean
  resting: boolean
  /** The full routine takes the place of everything below the clock. */
  collapsed: boolean
  /** The weights of the session, set up before the first set. */
  loads: ReactNode
  /** They are open, in place of the fields of one set. */
  loadsOpen: boolean
  /** Rounds of the AMRAP on screen. */
  amrapRounds: number
  /** Names of what to set up while the block waits for Start; empty otherwise. */
  equipment: string[]
  endedAmrap: EndedAmrap | null
  onEndedAmrap: (change: 'add' | 'remove', blockId: string) => void
  /** Seconds a ladder or for-time block took the last time. */
  lastTime: number | null
  tools: Tool[]
  /** A block was just moved to the end, and that can still be taken back. */
  moved: boolean
  pastPerformance: PerformanceSource[]
  onUndoMoved: () => void
  onAdjustRest: (deltaSeconds: number) => void
  onChange: (step: WorkoutStep, patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const [showHowTo, setShowHowTo] = useState(false)
  const { block, step, items, round, clock } = stage
  const settingLoads = Boolean(loads) && loadsOpen
  const single = items.length === 1 ? items[0] : undefined
  const exercise = single?.exercise ?? null

  const roundLabel = round
    ? `${t(block?.kind === 'sets' ? 'workout.set' : 'workout.round')} ${round.number} / ${round.total}`
    : null
  // A list is called by its kind; one exercise by its name, with the kind next to the round.
  const kindLabel =
    block && block.kind !== 'sets' && block.kind !== 'interval' ? t(`workout.${block.kind}`) : null
  const title = single?.name ?? kindLabel ?? t('workout.allDone')
  const detail = [
    stage.side ? t(`workout.sides.${stage.side}`) : null,
    roundLabel,
    single && block?.kind !== 'circuit' ? kindLabel : null,
  ].filter((text) => text !== null)

  // Sets the user counts are edited where they are logged; the clock logs the others.
  const holding = workout.activity?.kind === 'hold'
  const entry = step ? workout.entries[step.key]?.[step.index] : undefined
  const editable =
    !settingLoads &&
    !holding &&
    block !== null &&
    (block.kind === 'sets'
      ? block.setDurationSeconds === null
      : block.kind === 'circuit'
        ? block.roundDurationSeconds === null
        : block.kind === 'interval' && block.work.metric === 'distance')
  const fields = editable && step && entry ? { step, entry } : null

  // The clock of a timed interval already says how long it is.
  const timedInterval = block?.kind === 'interval' && block.work.metric === 'time'
  const targets = [
    fields || settingLoads || holding
      ? null
      : exercise
        ? targetText(exercise, t, unit, {
            side: stage.side,
            hideValue: block?.kind === 'ladder',
          }) || null
        : single && block?.kind === 'interval' && !timedInterval
          ? formatMetricValue(block.work.metric, block.work.value)
          : null,
    block?.kind === 'ladder' ? block.scheme.join(' · ') : null,
    block?.kind === 'amrap' ? `${t('workout.roundsDone')}: ${amrapRounds}` : null,
    block?.kind === 'forTime' ? `${t('workout.roundsDone')}: ${block.rounds}` : null,
  ].filter((text) => text !== null)

  const warmup =
    block?.kind === 'sets' &&
    block.warmup.length > 0 &&
    !workout.entries[block.exercise.id]?.some((item) => item.done)
      ? block.warmup
          .map(
            (set) =>
              `${formatMetricValue(block.exercise.target.metric, set.value)}${
                set.weightKg !== null ? ` × ${formatWeight(set.weightKg, unit)} ${unit}` : ''
              }`,
          )
          .join(' · ')
      : null
  const sharedRound =
    block?.kind === 'circuit' &&
    block.roundDurationSeconds !== null &&
    block.restBetweenRoundsSeconds === 0 &&
    block.rounds > 1 &&
    items.length > 1
  const selfPaced =
    sharedRound ||
    (block?.kind === 'sets' &&
      block.setDurationSeconds !== null &&
      block.restSeconds === 0 &&
      block.sets > 1 &&
      exercise?.target.metric === 'reps')
  const hasHowTo = items.some((item) => howToTexts(item, language).length > 0)

  const note = 'text-sm text-ink-muted roomy:text-lg display:text-2xl'

  return (
    <section
      aria-label={t('workout.now')}
      className={`flex min-h-0 flex-col gap-2 px-4 pt-3 wide:pr-[max(1rem,env(safe-area-inset-right))] overflow-y-auto display:gap-2 display:px-8 display:pt-4 ${
        collapsed ? 'shrink-0' : 'wide:flex-1'
      }`}
    >
      <div className="shrink-0">
        {stage.state !== 'done' || paused ? (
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
          {detail.length > 0 ? (
            <>
              <span className="sr-only"> · </span>
              <span className="block text-base font-medium text-ink-muted tabular-nums roomy:text-2xl display:text-3xl">
                {detail.join(' · ')}
              </span>
            </>
          ) : null}
        </p>
      </div>

      {clock ? (
        <div className="shrink-0">
          <Clock clock={clock} paused={paused} resting={resting} onAdjustRest={onAdjustRest} />
        </div>
      ) : null}

      <div
        className={`shrink-0 flex-col gap-3 pb-3 tall:min-h-16 tall:shrink tall:overflow-y-auto tall:overscroll-contain display:gap-3 ${
          collapsed ? 'hidden' : 'flex'
        }`}
      >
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

        {fields ? (
          <SetFields
            context={t('workout.now')}
            metric={fields.step.metric}
            entry={fields.entry}
            loadKind={exercise ? exerciseLoadKind(exercise.ref) : undefined}
            showWeight={
              exercise !== null && exerciseTakesWeight(exercise.ref, fields.entry.weightKg)
            }
            onChange={(patch) => onChange(fields.step, patch)}
          />
        ) : null}

        {loads}

        {equipment.length > 0 ? (
          <p className="text-sm font-medium roomy:text-lg display:text-2xl">
            {t('workout.setUp', { items: equipment.join(', ') })}
          </p>
        ) : null}
        {warmup && !settingLoads ? (
          <p className={note}>
            <span className="font-medium">{t('workout.warmup')}:</span> {warmup}
          </p>
        ) : null}
        {selfPaced ? <p className={note}>{t('workout.ownPace')}</p> : null}
        {isListBlock(block) ? <p className={note}>{t('workout.wholeList')}</p> : null}
        {block?.kind === 'forTime' && block.timeCapSeconds ? (
          <p className={note}>
            {t('workout.timeCap')}: {formatDuration(block.timeCapSeconds)}
          </p>
        ) : null}
        {lastTime !== null ? (
          <p className={note}>
            {t('workout.lastTime')}{' '}
            <span className="font-mono tabular-nums">{formatDuration(lastTime)}</span>
          </p>
        ) : null}
        {fields && exercise ? (
          <LastPerformanceHint
            performance={lastPerformedSets(pastPerformance, exercise, language)}
          />
        ) : null}

        {moved ? (
          <p className={`flex flex-wrap items-center gap-x-2 ${note}`}>
            {t('workout.laterMoved')} ·
            <button
              type="button"
              onClick={onUndoMoved}
              className="inline-flex min-h-11 items-center rounded-lg px-1 font-medium text-accent underline underline-offset-4"
            >
              {t('workout.undoSet')}
            </button>
          </p>
        ) : null}

        {tools.length > 0 || hasHowTo ? (
          <div className="flex flex-wrap gap-2">
            {hasHowTo ? (
              <button
                type="button"
                onClick={() => setShowHowTo((value) => !value)}
                aria-expanded={showHowTo}
                aria-controls="how-to"
                className={stageButton}
              >
                {showHowTo ? t('workout.hideDetails') : t('workout.showDetails')}
              </button>
            ) : null}
            {tools.map((tool) => (
              <button key={tool.label} type="button" onClick={tool.onClick} className={stageButton}>
                {tool.label}
              </button>
            ))}
          </div>
        ) : null}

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
      </div>
    </section>
  )
}
