// The review page: every chosen exercise moving, as the app draws it.
import { useEffect, useRef, useState } from 'react'
import { ExerciseFigure } from '@/components/ExerciseFigure'

export type Item = { id: string; name: string; instructions: string; faults: string[] }

/** Only figures on the screen move, so that a long page stays quick. */
function Card({ item }: { item: Item }) {
  const place = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setSeen(Boolean(entry?.isIntersecting)))
    if (place.current) watcher.observe(place.current)
    return () => watcher.disconnect()
  }, [])
  return (
    <article ref={place}>
      <div>
        {seen ? <ExerciseFigure catalogId={item.id} label={item.name} className="" /> : null}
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
      </header>
      <main>
        {items.map((item) => (
          <Card key={item.id} item={item} />
        ))}
      </main>
    </>
  )
}
