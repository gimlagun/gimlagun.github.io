import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useNow } from '@/hooks/useNow'
import { announce } from '@/lib/announcements'
import type { ActiveWorkout } from '@/lib/routines'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { trainingStatus, trainingSteps, type Translate } from '@/lib/trainingStatus'
import { pause, resume } from '@/lib/workoutClock'
import { runAction } from '@/lib/workoutRun'

/**
 * The workout in progress, seen from any other screen: where it is, how far, and Pause or
 * Resume. It never logs sets: that is for the workout page, which the whole text links to.
 * Its height is published as `--training-bar`, so the page, the focus scroll and the routine
 * editor's save bar leave room for it.
 */
export function TrainingBar() {
  const workout = useActiveWorkout()

  // The clock only runs while there is a bar to show.
  return workout !== null && workout.startedAt !== null ? <RunningBar workout={workout} /> : null
}

function RunningBar({ workout }: { workout: ActiveWorkout }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const now = useNow()
  const barRef = useRef<HTMLElement>(null)
  const translate: Translate = useCallback((key, options) => String(t(key, { ...options })), [t])

  const { routine, steps } = useMemo(
    () => trainingSteps(workout, translate, language),
    // The steps follow the routine copy, its loads and the session order, not the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workout.routine, workout.loads, workout.blockOrder, translate, language],
  )

  useLayoutEffect(() => {
    const node = barRef.current
    if (!node) {
      return
    }

    const root = document.documentElement
    const publish = () => root.style.setProperty('--training-bar', `${node.offsetHeight}px`)
    publish()

    if (typeof ResizeObserver === 'undefined') {
      return () => root.style.removeProperty('--training-bar')
    }

    const observer = new ResizeObserver(publish)
    observer.observe(node)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--training-bar')
    }
  }, [])

  const status = trainingStatus(workout, routine, steps, now, translate, language)

  // Taken away from the workout page: whatever comes due meanwhile is unattended.
  function togglePause() {
    if (status.paused) {
      runAction((current, at) => resume(current, at), Date.now(), false)
      announce(null)
    } else {
      runAction((current, at) => pause(current, at), Date.now(), false)
      announce(t('workout.paused'))
    }
  }

  return (
    <section
      ref={barRef}
      aria-label={t('workout.inProgress')}
      data-training-bar
      className="fixed inset-x-0 bottom-(--bottom-nav) z-10 border-t border-line bg-surface-raised/95 pb-(--training-safe) backdrop-blur"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2 sm:px-6 lg:px-8 display:max-w-7xl display:gap-6">
        <Link
          to={`/workout/${workout.routine.id}`}
          className="flex min-w-0 flex-1 flex-col rounded-lg py-0.5"
        >
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold display:text-xl">
              {status.main}
            </span>
            <span
              aria-label={t('workout.progress', { done: status.doneSets, total: status.totalSets })}
              className="shrink-0 text-xs text-ink-muted tabular-nums display:text-base"
            >
              {status.doneSets}/{status.totalSets}
            </span>
          </span>
          {status.detail ? (
            <span className="truncate text-xs text-ink-muted display:text-base">
              {status.detail}
            </span>
          ) : null}
          {status.awaySets > 0 ? (
            <span className="truncate text-xs font-medium text-accent display:text-base">
              {t('workout.loggedAway', { n: status.awaySets })}
            </span>
          ) : null}
        </Link>
        <button
          type="button"
          onClick={togglePause}
          className={`${status.paused ? compactPrimaryButton : compactButton} shrink-0 whitespace-nowrap display:min-h-14 display:px-8 display:text-xl`}
        >
          {status.paused ? t('workout.resumeWorkout') : t('workout.pause')}
        </button>
      </div>
    </section>
  )
}
