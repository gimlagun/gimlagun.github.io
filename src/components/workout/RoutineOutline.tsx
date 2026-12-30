import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { LastPerformanceHint } from '@/components/workout/LastPerformanceHint'
import { SetFields } from '@/components/workout/SetFields'
import { useNow } from '@/hooks/useNow'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { targetLine } from '@/components/workout/runView'
import type { Block } from '@/lib/blockModel'
import {
  blockOccurrences,
  entryPosition,
  formatRounds,
  isSetsBlock,
  targetForRound,
} from '@/lib/blockHelpers'
import { exerciseAmount } from '@/lib/exerciseAmount'
import { exerciseTakesWeight } from '@/lib/exerciseRef'
import { formatDuration, formatPace } from '@/lib/format'
import { lastPerformedSets, type PerformanceSource } from '@/lib/history'
import { formatMetricValue } from '@/lib/metrics'
import { blockPrescription } from '@/lib/routineForm'
import type { Metric } from '@/lib/routines'
import { canSwap, setsChange } from '@/lib/runChanges'
import { nowMove } from '@/lib/runClock'
import type { Run, RunEntry } from '@/lib/runState'
import { segmentDone, timelineOf } from '@/lib/runTimeline'
import { iconButton, stageButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'
import { blockItems, blockKind, type StageItem } from '@/lib/workoutStage'

/** What the full routine can ask of the workout; each one is an action of the user. */
export type OutlineActions = {
  toggle: (key: string, index: number) => void
  update: (key: string, index: number, patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>) => void
  addRound: (blockId: string) => void
  undoRound: (blockId: string) => void
  /** Makes a block the current one and goes back to the figure. */
  doNow: (blockId: string) => void
  /** One more set, round or repeat at the end of a block, or one less. */
  changeSets: (blockId: string, change: 1 | -1) => void
  /** Picks another exercise for what is left of this one. */
  swap: (exerciseId: string) => void
}

/** A number of the block with a button on each side. */
function Stepper({
  label,
  name,
  value,
  onLess,
  onMore,
}: {
  label: string
  /** What the buttons are called for screen readers. */
  name: string
  value: number
  /** Null when it cannot go that way. */
  onLess: (() => void) | null
  onMore: (() => void) | null
}) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium roomy:text-lg display:text-2xl">{label}</span>
      <button
        type="button"
        onClick={() => onLess?.()}
        disabled={onLess === null}
        aria-label={`${name} · ${t('workout.less')}`}
        className={iconButton}
      >
        −
      </button>
      <output className="min-w-6 text-center text-lg font-semibold tabular-nums">{value}</output>
      <button
        type="button"
        onClick={() => onMore?.()}
        disabled={onMore === null}
        aria-label={`${name} · ${t('workout.more')}`}
        className={iconButton}
      >
        +
      </button>
    </div>
  )
}

/** The middle of the movement says more than its start, which is standing for most of them. */
const STILL_TIME = 0.5

const icon = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

function Thumbnail({ item, moving }: { item: StageItem; moving: boolean }) {
  return (
    <span aria-hidden="true" className="flex size-11 shrink-0 roomy:size-16 display:size-20">
      {item.catalogId ? (
        <ExerciseFigure
          catalogId={item.catalogId}
          label={item.name}
          time={moving ? undefined : STILL_TIME}
          className="size-full"
        />
      ) : null}
    </span>
  )
}

/** Rounds an AMRAP block logged, over all its repeats. */
function amrapRoundsOf(run: Run, block: Block): number {
  return timelineOf(run)
    .filter((segment) => segment.blockId === block.id && segment.role === 'work')
    .reduce((sum, segment) => sum + (run.amrapRounds[segment.id] ?? 0), 0)
}

/** The round of an entry counted through the repeats: the number the set or round is called by. */
function occurrenceOf(block: Block, item: StageItem, index: number): number {
  const { repeat, round } = entryPosition(block, item.exercise, index)
  return repeat * (formatRounds(block.format) ?? 0) + round
}

/** Whole sets or rounds done, both sides and every exercise included, as the figure counts them. */
function doneOccurrences(run: Run, block: Block): number {
  if (block.format.kind === 'amrap') {
    return amrapRoundsOf(run, block)
  }

  const pending = new Set(
    block.exercises.flatMap((exercise) =>
      (run.entries[exercise.id] ?? []).flatMap((entry, index) => {
        if (entry.done) {
          return []
        }
        const { repeat, round } = entryPosition(block, exercise, index)
        return [repeat * (formatRounds(block.format) ?? 0) + round]
      }),
    ),
  )
  return blockOccurrences(block) - pending.size
}

/** Whether all the work of the block is over. */
function blockIsDone(run: Run, block: Block): boolean {
  return timelineOf(run)
    .filter((segment) => segment.blockId === block.id && segment.role === 'work')
    .every((segment) => segmentDone(run, segment))
}

/** One set in one line: what it says, a tick, and its fields only when they are asked for. */
function SetLine({
  item,
  metric,
  planned,
  entry,
  label,
  title,
  editing,
  onEdit,
  onToggle,
  onChange,
}: {
  item: StageItem
  metric: Metric
  /** Seconds of a hold on the clock, which a set still to do does not have. */
  planned: number | null
  entry: RunEntry
  /** "Set 1 · L": tells the set apart for screen readers. */
  label: string
  /** What the line shows, which leaves out what its group already says. */
  title: string
  editing: boolean
  onEdit: () => void
  onToggle: () => void
  onChange: (patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const { exercise, name } = item
  const value = entry.value ?? (entry.done ? null : planned)
  const work =
    value === null
      ? '–'
      : metric === 'reps' && entry.weightKg === null
        ? t('workout.repCount', { count: value })
        : formatMetricValue(metric, value)
  const time =
    entry.durationSeconds === null
      ? null
      : metric === 'distance'
        ? formatPace(entry.durationSeconds, entry.value ?? 0)
        : formatDuration(entry.durationSeconds)
  const result = [
    entry.weightKg === null ? work : `${work} × ${formatWeight(entry.weightKg, unit)} ${unit}`,
    time,
    entry.rpe === null ? null : t('workout.rpe', { value: entry.rpe }),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          aria-expanded={editing}
          aria-label={`${name} · ${label} · ${result} · ${t('workout.editLogged')}`}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left text-sm transition-colors hover:bg-surface-raised roomy:text-lg display:min-h-16 display:text-2xl"
        >
          <span className="min-w-0 flex-1 truncate text-ink-muted">{title}</span>
          <span
            className={`shrink-0 tabular-nums ${entry.done ? 'font-semibold' : 'text-ink-muted'}`}
          >
            {result}
          </span>
          <svg {...icon} className="size-4 shrink-0 text-ink-muted display:size-7">
            <path d="M4 20h4L19 9l-4-4L4 16z" />
          </svg>
        </button>
        <label className="flex size-11 shrink-0 items-center justify-center display:size-16">
          <input
            type="checkbox"
            checked={entry.done}
            onChange={onToggle}
            aria-label={`${name} · ${label}`}
            className="size-6 accent-accent display:size-9"
          />
        </label>
      </div>
      {editing ? (
        <div className="pt-1 pb-3">
          <SetFields
            context={`${name} · ${label}`}
            metric={metric}
            entry={entry}
            exerciseRef={exercise?.ref}
            showWeight={exercise !== null && exerciseTakesWeight(exercise.ref, entry.weightKg)}
            onChange={onChange}
          />
        </div>
      ) : null}
    </li>
  )
}

/** What opens under a block: its sets to tick or correct, and the way to do it now. */
function BlockSets({
  block,
  items,
  workout,
  done,
  pastPerformance,
  onDoNow,
  actions,
}: {
  block: Block
  items: StageItem[]
  workout: Run
  done: boolean
  pastPerformance: PerformanceSource[]
  /** Null for the block under way and for finished ones. */
  onDoNow: (() => void) | null
  actions: OutlineActions
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const [editing, setEditing] = useState<string | null>(null)
  const grouped = items.length > 1
  const rounds = block.format.kind === 'amrap' ? amrapRoundsOf(workout, block) : 0

  function line(item: StageItem, index: number) {
    const entry = workout.entries[item.id]?.[index]
    if (!entry) {
      return null
    }

    const id = `${item.id}:${index}`
    const number = occurrenceOf(block, item, index) + 1
    const occurrence = `${t(isSetsBlock(block) ? 'workout.set' : 'workout.round')} ${number}`
    const side = entry.side ? t(`workout.sides.${entry.side}`) : null

    return (
      <SetLine
        key={id}
        item={item}
        metric={
          targetForRound(item.exercise, entryPosition(block, item.exercise, index).round).metric
        }
        planned={block.format.kind === 'timed' ? exerciseAmount(block, item.exercise) : null}
        entry={entry}
        label={[occurrence, side].filter(Boolean).join(' · ')}
        title={[grouped ? item.name : occurrence, side].filter(Boolean).join(' · ')}
        editing={editing === id}
        onEdit={() => setEditing(editing === id ? null : id)}
        onToggle={() => actions.toggle(item.id, index)}
        onChange={(patch) => actions.update(item.id, index, patch)}
      />
    )
  }

  const sets = setsChange(workout, block.id)
  const setsLabel =
    sets &&
    t(
      { set: 'workout.setsDone', round: 'workout.roundsDone', repeat: 'workout.repeats' }[
        sets.unit
      ],
    )
  const swappable = items.filter((item) => canSwap(workout, item.id))

  // An AMRAP only counts rounds.
  const listed = block.format.kind !== 'amrap'
  const note = 'text-sm text-ink-muted roomy:text-base display:text-xl'
  const warmupOf = isSetsBlock(block) ? block.exercises[0] : undefined

  return (
    <div className="flex flex-col gap-2 pb-3 pl-2">
      {onDoNow || swappable.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {onDoNow ? (
            <button type="button" onClick={onDoNow} className={stageButton}>
              {t('workout.doNow')}
            </button>
          ) : null}
          {swappable.map((item) => {
            const label = t('planImport.swapExercise', { exercise: item.name })
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => actions.swap(item.id)}
                aria-label={label}
                className={`${stageButton} text-left`}
              >
                {grouped ? label : t('workout.swap')}
              </button>
            )
          })}
        </div>
      ) : null}

      {warmupOf && warmupOf.warmup.length > 0 && !done ? (
        <p className={note}>
          <span className="font-medium">{t('workout.warmup')}:</span>{' '}
          {warmupOf.warmup
            .map((set) =>
              [
                formatMetricValue(targetForRound(warmupOf, 0).metric, set.value),
                set.weightKg === null ? null : `${formatWeight(set.weightKg, unit)} ${unit}`,
              ]
                .filter(Boolean)
                .join(' × '),
            )
            .join(' · ')}
        </p>
      ) : null}

      {items.map((item) =>
        item.exercise ? (
          <LastPerformanceHint
            key={item.id}
            name={grouped ? item.name : null}
            performance={lastPerformedSets(pastPerformance, item.exercise, language)}
          />
        ) : null,
      )}

      {block.format.kind === 'amrap' && (done || rounds > 0) ? (
        <Stepper
          label={t('workout.roundsDone')}
          name={t('workout.amrap')}
          value={rounds}
          onLess={rounds > 0 ? () => actions.undoRound(block.id) : null}
          onMore={() => actions.addRound(block.id)}
        />
      ) : null}

      {!listed ? null : grouped ? (
        <ol className="flex flex-col gap-2">
          {Array.from({ length: blockOccurrences(block) }, (_, round) => (
            <li key={round}>
              <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase display:text-lg">
                {t('workout.round')} {round + 1}
              </p>
              <ul>
                {items.flatMap((item) =>
                  (workout.entries[item.id] ?? []).map((_entry, index) =>
                    occurrenceOf(block, item, index) === round ? line(item, index) : null,
                  ),
                )}
              </ul>
            </li>
          ))}
        </ol>
      ) : (
        <ul>
          {items.flatMap((item) =>
            (workout.entries[item.id] ?? []).map((_entry, index) => line(item, index)),
          )}
        </ul>
      )}

      {sets && setsLabel ? (
        <Stepper
          label={setsLabel}
          name={`${items.map((item) => item.name).join(' + ')} · ${setsLabel}`}
          value={sets.sets}
          onLess={sets.canRemove ? () => actions.changeSets(block.id, -1) : null}
          onMore={sets.canAdd ? () => actions.changeSets(block.id, 1) : null}
        />
      ) : null}
    </div>
  )
}

/**
 * The map of the workout: what is done, where the user is and what is left, one row per block.
 * The figure and the clock lead the set under way, so here a row only opens to do a block now, to
 * correct a set, or to change what is left of it.
 */
export function RoutineOutline({
  workout,
  blocks,
  currentBlock,
  pastPerformance,
  actions,
}: {
  workout: Run
  /** The blocks as the session runs them. */
  blocks: Block[]
  currentBlock: Block | null
  pastPerformance: PerformanceSource[]
  actions: OutlineActions
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const now = useNow()
  const [open, setOpen] = useState<string | null>(null)

  return (
    <ol className="flex flex-col gap-1 px-2 py-2 display:gap-2 display:px-6">
      {blocks.map((block) => {
        const items = blockItems(block, language)
        const [single] = isSetsBlock(block) ? items : []
        const current = currentBlock?.id === block.id
        const done = blockIsDone(workout, block)
        const expanded = open === block.id
        const count = doneOccurrences(workout, block)
        const total = blockOccurrences(block)
        const prescription = [
          blockPrescription(block, unit, t),
          single && single.exercise.sides !== 'together' ? t('routines.perSide') : null,
        ]
          .filter(Boolean)
          .join(' · ')
        const small = 'text-sm text-ink-muted tabular-nums roomy:text-base display:text-xl'
        const strong = 'leading-tight font-semibold roomy:text-xl display:text-3xl'

        return (
          <li
            key={block.id}
            data-current={current || undefined}
            className={`rounded-xl border px-2 ${
              current ? 'border-accent bg-accent-soft' : 'border-transparent'
            }`}
          >
            <h2>
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : block.id)}
                aria-expanded={expanded}
                aria-current={current ? 'step' : undefined}
                className="flex min-h-14 w-full items-center gap-2 py-1 text-left display:min-h-24 display:gap-4"
              >
                <span className={`min-w-0 flex-1 ${done ? 'opacity-55' : ''}`}>
                  {single ? (
                    <span className="flex items-center gap-3">
                      <Thumbnail item={single} moving={expanded} />
                      <span className="min-w-0">
                        <span className={`block ${strong}`}>{single.name}</span>
                        <span className={`block ${small}`}>{prescription}</span>
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className="flex flex-wrap items-baseline gap-x-2 pt-1">
                        <span className={strong}>{blockKind(block, t) ?? ''}</span>
                        <span className={small}>{prescription}</span>
                      </span>
                      {items.map((item) => (
                        <span key={item.id} className="flex items-center gap-3">
                          <Thumbnail item={item} moving={expanded} />
                          <span className="min-w-0 text-sm leading-tight roomy:text-lg display:text-2xl">
                            {item.name}{' '}
                            {item.exercise ? (
                              <span className="text-ink-muted tabular-nums">
                                {targetLine(item.exercise, t, unit, {
                                  hideValue: block.format.kind === 'forTime' && item.varies,
                                  short: true,
                                })}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      ))}
                    </>
                  )}
                </span>
                {done ? (
                  <svg
                    {...icon}
                    strokeWidth={3}
                    className="size-6 shrink-0 text-accent display:size-10"
                  >
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                ) : null}
                {done ? (
                  <span className="sr-only">{t('workout.markDone')}</span>
                ) : count > 0 || current ? (
                  <span className="shrink-0 text-base font-semibold text-accent tabular-nums roomy:text-xl display:text-3xl">
                    {block.format.kind === 'amrap' ? count : `${count} / ${total}`}
                  </span>
                ) : null}
                <svg
                  {...icon}
                  className={`size-5 shrink-0 text-ink-muted transition-transform display:size-8 ${expanded ? 'rotate-180' : ''}`}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            </h2>
            {expanded ? (
              <BlockSets
                block={block}
                items={items}
                workout={workout}
                done={done}
                pastPerformance={pastPerformance}
                onDoNow={nowMove(workout, now, block.id) ? () => actions.doNow(block.id) : null}
                actions={actions}
              />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
