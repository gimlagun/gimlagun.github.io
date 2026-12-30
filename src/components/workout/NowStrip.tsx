import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { formatDuration } from '@/lib/format'
import { stageWords, type Stage } from '@/lib/workoutStage'

/** More than this and none of them can be made out in one row. */
const MAX_FIGURES = 3

/**
 * The workout in one row, while a panel (the full routine or the loads) needs the screen: the
 * figure keeps moving, next to the name and the clock.
 */
export function NowStrip({
  stage,
  headingRef,
  paused,
}: {
  stage: Stage
  headingRef: Ref<HTMLParagraphElement>
  paused: boolean
}) {
  const { t } = useTranslation()
  const { clock, items } = stage
  const { title, detail } = stageWords(stage, t)
  const preparing = clock?.kind === 'rest' || clock?.kind === 'getReady'
  const figures = items
    .flatMap((item) => (item.catalogId ? [{ ...item, catalogId: item.catalogId }] : []))
    .slice(0, MAX_FIGURES)

  return (
    <section
      aria-label={t('workout.now')}
      className={`flex shrink-0 items-center gap-3 border-b border-line px-4 py-1 wide:py-2 display:gap-6 display:px-8 ${
        stage.state === 'next' ? 'bg-accent-soft' : 'bg-surface-raised'
      }`}
    >
      {/* Beside the numbers the figure keeps its own place. The name says what it shows. */}
      {figures.length > 0 ? (
        <div aria-hidden="true" className="flex shrink-0 wide:hidden">
          {figures.map((item) => (
            <ExerciseFigure
              key={item.id}
              catalogId={item.catalogId}
              label={item.name}
              performance={stage.performance ?? undefined}
              className={`h-16 roomy:h-28 ${figures.length === 1 ? 'w-20 roomy:w-36' : 'w-12 roomy:w-24'}`}
            />
          ))}
        </div>
      ) : null}
      <p ref={headingRef} tabIndex={-1} aria-live="polite" className="min-w-0 flex-1 outline-none">
        <span className="block truncate text-base font-semibold roomy:text-2xl display:text-4xl">
          {title}
        </span>
        {detail ? (
          <>
            <span className="sr-only"> · </span>
            <span className="block truncate text-sm text-ink-muted tabular-nums roomy:text-lg display:text-2xl">
              {detail}
            </span>
          </>
        ) : null}
      </p>
      {clock ? (
        <p
          className={`shrink-0 font-mono text-3xl font-semibold tabular-nums roomy:text-5xl display:text-6xl ${
            !clock.running || paused ? 'text-ink-muted' : preparing ? 'text-accent' : 'text-ink'
          }`}
        >
          <span className="sr-only">{t(`workout.${clock.kind}`)} </span>
          <span>{formatDuration(clock.seconds)}</span>
        </p>
      ) : null}
    </section>
  )
}
