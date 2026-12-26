import { lazy, Suspense, useRef, useState } from 'react'
import { useInView } from '@/hooks/useInView'

const ExerciseFigure = lazy(() =>
  import('@/components/ExerciseFigure').then((module) => ({ default: module.ExerciseFigure })),
)

/** A small still picture of an exercise that loads once it is near the screen. */
export function ExerciseThumbnail({
  catalogId,
  className = '',
}: {
  catalogId: string
  className?: string
}) {
  const box = useRef<HTMLSpanElement>(null)
  const inView = useInView(box)
  const [shown, setShown] = useState(false)
  if (inView && !shown) {
    setShown(true)
  }

  return (
    <span aria-hidden="true" ref={box} className={`flex shrink-0 ${className}`}>
      {shown ? (
        <Suspense fallback={null}>
          <ExerciseFigure catalogId={catalogId} label="" still className="size-full" />
        </Suspense>
      ) : null}
    </span>
  )
}
