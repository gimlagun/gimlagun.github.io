import { useEffect, useRef, useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { SetFields } from '@/components/workout/SetFields'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { LoadKind } from '@/lib/exerciseRef'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import type { Metric, SetEntry } from '@/lib/routines'
import { compactButton, compactPrimaryButton, iconButton, primaryButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'

/** Quick effort rating after a set: three levels stored on the RPE scale. */
const effortOptions = [
  { key: 'easy', rpe: 6 },
  { key: 'solid', rpe: 8 },
  { key: 'max', rpe: 10 },
] as const

/** The set logged last, which can still be rated, corrected or taken back. */
export type LoggedSet = {
  /** `${key}:${index}`, so each set gets its own closed editor. */
  id: string
  entry: SetEntry
  metric: Metric
  loadKind: LoadKind
  showWeight: boolean
}

function LastSetRow({
  logged,
  resting,
  onRpe,
  onChange,
  onUndo,
}: {
  logged: LoggedSet
  /** The effort is asked while the rest after the set runs. */
  resting: boolean
  onRpe: (rpe: number) => void
  onChange: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
  onUndo: () => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const [editing, setEditing] = useState(false)
  const { entry } = logged
  const summary = [
    entry.value === null ? null : formatMetricValue(logged.metric, entry.value),
    entry.weightKg === null ? null : `${formatWeight(entry.weightKg, unit)} ${unit}`,
  ]
    .filter(Boolean)
    .join(' × ')

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className={`min-w-0 truncate text-sm ${resting ? 'sr-only sm:not-sr-only' : 'mr-auto'}`}>
        <span className="font-semibold">{t('workout.setLogged')}</span>
        <span className="text-ink-muted not-tall:sr-only"> · {summary}</span>
      </p>
      {resting ? (
        <div
          role="group"
          aria-label={t('workout.howWasIt')}
          data-rest-controls
          className="mr-auto flex gap-1"
        >
          {effortOptions.map((option) => {
            const selected = entry.rpe === option.rpe

            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={selected}
                onClick={() => onRpe(option.rpe)}
                className={selected ? compactPrimaryButton : compactButton}
              >
                {t(`workout.effort.${option.key}`)}
              </button>
            )
          })}
        </div>
      ) : null}
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => setEditing((value) => !value)}
          aria-expanded={editing}
          aria-label={`${t('workout.lastSet')} · ${editing ? t('workout.closeEdit') : t('workout.editLogged')}`}
          className={compactButton}
        >
          {editing ? t('workout.closeEdit') : t('workout.editLogged')}
        </button>
        <button
          type="button"
          onClick={onUndo}
          aria-label={`${t('workout.setLogged')} · ${t('workout.undoSet')}`}
          className={compactButton}
        >
          {t('workout.undoSet')}
        </button>
      </div>
      {editing ? (
        <div className="basis-full">
          <SetFields
            context={t('workout.lastSet')}
            metric={logged.metric}
            entry={entry}
            loadKind={logged.loadKind}
            showWeight={logged.showWeight}
            onChange={onChange}
          />
        </div>
      ) : null}
    </div>
  )
}

function PauseIcon({ paused }: { paused: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-5 display:size-10"
    >
      {paused ? <path d="M8 5.5v13l11-6.5z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
    </svg>
  )
}

/** The bar fixed to the bottom: the running rest, the last set and the main action. */
export function WorkoutBar({
  actionRef,
  pauseRef,
  paused,
  onPause,
  onResume,
  onHeight,
  resting,
  restRemaining,
  onAdjustRest,
  onSkipRest,
  restLabel,
  skipLabel,
  restNext,
  logged,
  onRpe,
  onChangeLogged,
  onUndoLogged,
  onUndoBlock,
  action,
  elapsedSeconds,
  doneSets,
  totalSets,
  nextLabel,
}: {
  actionRef: Ref<HTMLButtonElement>
  /** Pause and Resume are one button, so focus stays on it. Null before the workout starts. */
  pauseRef: Ref<HTMLButtonElement>
  paused: boolean
  onPause: (() => void) | null
  onResume: () => void
  onHeight: (height: number) => void
  /** A rest or a countdown is running. */
  resting: boolean
  restRemaining: number
  onAdjustRest: (deltaSeconds: number) => void
  onSkipRest: () => void
  /** Rest between sets, or getting ready for a block. */
  restLabel: string
  skipLabel: string
  /** What comes after the rest, shown where the Now card is out of sight. */
  restNext: string | undefined
  logged: LoggedSet | null
  onRpe: (rpe: number) => void
  onChangeLogged: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
  onUndoLogged: () => void
  /** Takes back a block that was just finished in one tap; null when there is none. */
  onUndoBlock: (() => void) | null
  action: { label: string; onClick: () => void } | null
  elapsedSeconds: number
  doneSets: number
  totalSets: number
  nextLabel: string | undefined
}) {
  const { t } = useTranslation()
  const barRef = useRef<HTMLDivElement>(null)

  // The bar's height changes with its content; the page keeps that much room free.
  useEffect(() => {
    const node = barRef.current
    if (!node || typeof ResizeObserver === 'undefined') {
      return
    }

    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--bottom-bar', `${node.offsetHeight}px`)
      onHeight(node.offsetHeight)
    })
    observer.observe(node)

    return () => {
      observer.disconnect()
      root.style.removeProperty('--bottom-bar')
    }
  }, [onHeight])

  return (
    <div
      ref={barRef}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface-raised/95 backdrop-blur"
    >
      <div className="mx-auto flex w-full max-w-6xl items-start gap-2 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8 display:max-w-7xl display:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-2 not-tall:flex-row not-tall:flex-wrap not-tall:items-center display:flex-row display:flex-wrap display:items-center display:gap-6">
          {resting && !paused ? (
            <section
              aria-label={restLabel}
              data-rest-controls
              className="flex min-h-11 flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-baseline gap-2">
                <p className="sr-only text-xs font-medium text-ink-muted sm:not-sr-only display:text-2xl">
                  {restLabel}
                </p>
                <p className="font-mono text-2xl font-semibold tabular-nums sm:text-3xl display:text-[5rem] display:leading-none">
                  {formatDuration(restRemaining)}
                </p>
              </div>
              {restNext ? (
                <p className="hidden max-w-52 truncate text-sm font-medium not-tall:block">
                  {t('workout.next')}: {restNext}
                </p>
              ) : null}
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => onAdjustRest(-15)} className={compactButton}>
                  −15 s
                </button>
                <button type="button" onClick={() => onAdjustRest(15)} className={compactButton}>
                  +15 s
                </button>
                <button type="button" onClick={onSkipRest} className={compactButton}>
                  {skipLabel}
                </button>
              </div>
            </section>
          ) : (
            <div className="flex min-h-11 items-center justify-between gap-3 text-xs text-ink-muted display:text-xl">
              <span className="shrink-0 font-mono text-sm whitespace-nowrap tabular-nums display:text-2xl">
                {paused ? (
                  <span className="font-sans font-semibold text-accent">
                    {t('workout.paused')} ·{' '}
                  </span>
                ) : null}
                {formatDuration(elapsedSeconds)} · {doneSets}/{totalSets}
              </span>
              <span className="min-w-0 truncate text-right">
                {nextLabel ? `${t('workout.next')}: ${nextLabel}` : t('workout.lastStep')}
              </span>
            </div>
          )}
          {logged ? (
            <LastSetRow
              key={logged.id}
              logged={logged}
              resting={resting && !paused}
              onRpe={onRpe}
              onChange={onChangeLogged}
              onUndo={onUndoLogged}
            />
          ) : onUndoBlock ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{t('workout.blockFinished')}</p>
              <button
                type="button"
                onClick={onUndoBlock}
                aria-label={`${t('workout.blockFinished')} · ${t('workout.undoSet')}`}
                className={compactButton}
              >
                {t('workout.undoSet')}
              </button>
            </div>
          ) : null}
          {action ? (
            <button
              ref={actionRef}
              type="button"
              onClick={action.onClick}
              className={`${primaryButton} min-h-14 w-full text-lg not-tall:ml-auto not-tall:w-auto not-tall:px-8 display:ml-auto display:w-auto display:px-20 display:min-h-24 display:text-3xl`}
            >
              {action.label}
            </button>
          ) : null}
        </div>
        {onPause ? (
          <button
            ref={pauseRef}
            type="button"
            onClick={paused ? onResume : onPause}
            aria-label={paused ? t('workout.resumeWorkout') : t('workout.pause')}
            className={`${iconButton} shrink-0 display:size-20`}
          >
            <PauseIcon paused={paused} />
          </button>
        ) : null}
      </div>
    </div>
  )
}
