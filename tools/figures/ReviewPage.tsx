// The review page: every chosen exercise moving, as the app draws it.
import { useEffect, useRef, useState } from 'react'
import { ExerciseFigure, MannequinFigure } from '@/components/ExerciseFigure'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'

export type Item = { id: string; name: string; instructions: string; faults: string[] }

/** Only figures on the screen move, so that a long page stays quick. */
function Card({ item, compare }: { item: Item; compare: boolean }) {
  const place = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setSeen(Boolean(entry?.isIntersecting)))
    if (place.current) watcher.observe(place.current)
    return () => watcher.disconnect()
  }, [])
  const animation = findExerciseAnimation(item.id)
  return (
    <article ref={place}>
      <div>
        {seen ? <ExerciseFigure catalogId={item.id} label={item.name} className="" /> : null}
        {seen && compare && animation ? (
          <MannequinFigure
            catalogId={item.id}
            label={`${item.name}, mannequin`}
            animation={animation}
            className=""
          />
        ) : null}
      </div>
      <h2>{item.name}</h2>
      <p>{item.instructions}</p>
      {item.faults.length ? (
        <details>
          <summary>Known faults: {item.faults.length}</summary>
          <ul>
            {item.faults.map((fault) => (
              <li key={fault}>{fault}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </article>
  )
}

export function ReviewPage({ items }: { items: Item[] }) {
  const [dark, setDark] = useState(() => {
    const { theme } = document.documentElement.dataset
    return theme ? theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [compare, setCompare] = useState(false)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  return (
    <>
      <header>
        <h1>Exercise figures: {items.length}</h1>
        <label>
          <input type="checkbox" checked={dark} onChange={() => setDark(!dark)} /> Dark
        </label>
        <label>
          <input type="checkbox" checked={compare} onChange={() => setCompare(!compare)} /> Show the
          mannequin too
        </label>
      </header>
      <main>
        {items.map((item) => (
          <Card key={item.id} item={item} compare={compare} />
        ))}
      </main>
    </>
  )
}
