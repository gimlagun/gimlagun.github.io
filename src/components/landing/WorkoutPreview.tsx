import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseCatalogById, localizedText } from '@/data/exercises'
import { useInView } from '@/hooks/useInView'
import { usePrefersReducedMotion } from '@/hooks/useLoopTime'
import { formatDuration } from '@/lib/format'
import { secondaryButton } from '@/lib/styles'

// The figures are heavy, so they load when the preview comes near the screen. The landing page
// does without them when they cannot be loaded.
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

/** A short workout playing by itself, drawn like the workout screen on a phone. */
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
      className="mx-auto flex w-full max-w-72 flex-col overflow-hidden rounded-[2.5rem] border-8 border-line bg-surface"
    >
      {/* The text beside it says what this shows; a clock read out every second would not help. */}
      <div aria-hidden="true">
        <div
          className={`h-64 p-4 transition-colors duration-300 ${resting ? 'bg-accent-soft' : 'bg-surface-raised'}`}
        >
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
        <div className="flex flex-col items-center gap-1 border-t border-line px-4 pt-5 text-center">
          <p className={`text-sm font-semibold ${resting ? 'text-accent' : 'text-ink-muted'}`}>
            {t(resting ? 'workout.rest' : 'workout.now')}
          </p>
          <p className="font-mono text-6xl font-semibold tabular-nums">{formatDuration(seconds)}</p>
          <p className="flex min-h-14 items-center text-lg font-semibold">
            {resting ? t('voice.next', { what: name }) : name}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        className={`${secondaryButton} mx-4 mt-2 mb-5`}
      >
        {t(paused ? 'landing.preview.play' : 'landing.preview.pause')}
      </button>
    </div>
  )
}
