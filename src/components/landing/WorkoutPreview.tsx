import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseCatalogById, localizedText } from '@/data/exercises'
import { useInView } from '@/hooks/useInView'
import { usePrefersReducedMotion } from '@/hooks/useLoopTime'
import { formatDuration } from '@/lib/format'
import { iconButton } from '@/lib/styles'

// The figures are heavy, so they load after the page, which does without them when they cannot be loaded.
const ExerciseFigure = lazy(() =>
  import('@/components/ExerciseFigure')
    .then((module) => ({ default: module.ExerciseFigure }))
    .catch(() => ({ default: () => null })),
)

const EXERCISES = ['air-squat', 'push-up', 'glute-bridge'] as const
const WORK_SECONDS = 10
const REST_SECONDS = 5
const STEP_SECONDS = WORK_SECONDS + REST_SECONDS

/** What the preview shows after `elapsed` seconds: work, then a rest that shows what comes next. */
function previewAt(elapsed: number) {
  const step = Math.floor(elapsed / STEP_SECONDS)
  const inStep = elapsed % STEP_SECONDS
  const resting = inStep >= WORK_SECONDS
  return {
    resting,
    seconds: (resting ? STEP_SECONDS : WORK_SECONDS) - inStep,
    exerciseId: EXERCISES[(step + (resting ? 1 : 0)) % EXERCISES.length] ?? EXERCISES[0],
  }
}

/** A short workout playing by itself, drawn like the workout screen: the figure beside the clock. */
export function WorkoutPreview() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref)
  const reducedMotion = usePrefersReducedMotion()
  const [paused, setPaused] = useState(reducedMotion)
  const [elapsed, setElapsed] = useState(0)
  const running = inView && !paused

  useEffect(() => {
    if (!running) {
      return
    }
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [running])

  const { resting, seconds, exerciseId } = previewAt(elapsed)
  const exercise = exerciseCatalogById.get(exerciseId)
  const name = exercise ? localizedText(exercise.name, language) : ''

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-3xl border border-line bg-surface-raised"
    >
      {/* The text beside it says what this shows; a clock read out every second would not help. */}
      <div
        aria-hidden="true"
        className="grid h-44 grid-cols-[2fr_3fr] grid-rows-1 sm:h-64 sm:grid-cols-2 display:h-80"
      >
        <div className="min-h-0 min-w-0 p-3 sm:p-5">
          {inView ? (
            <Suspense fallback={null}>
              <ExerciseFigure
                key={exerciseId}
                catalogId={exerciseId}
                label={name}
                time={paused ? 0 : undefined}
                className="size-full"
              />
            </Suspense>
          ) : null}
        </div>
        <div
          className={`flex min-w-0 flex-col p-3 transition-colors duration-300 sm:justify-center sm:p-5 ${resting ? 'bg-accent-soft' : ''}`}
        >
          <p className={`text-detail font-semibold ${resting ? 'text-accent' : 'text-ink-muted'}`}>
            {t(resting ? 'workout.rest' : 'workout.now')}
          </p>
          <p className="text-5xl font-semibold tabular-nums sm:text-7xl">
            {formatDuration(seconds)}
          </p>
          <p className="mt-1 min-h-12 text-reading leading-5 font-semibold break-words sm:min-h-14 sm:text-heading">
            {resting ? t('voice.next', { what: name }) : name}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={t(paused ? 'landing.preview.play' : 'landing.preview.pause')}
        className={`${iconButton} absolute top-2 right-2 bg-surface-raised sm:top-3 sm:right-3`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-5">
          <path d={paused ? 'M8 5v14l11-7Z' : 'M7 5h3.5v14H7ZM13.5 5H17v14h-3.5Z'} />
        </svg>
      </button>
    </div>
  )
}
