import { writeFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { it } from 'vitest'
import { ExerciseFigure } from './ExerciseFigure'

it('writes a dumbbell preview to /tmp', () => {
  const figures = ['hammer-curl', 'farmer-carry', 'dumbbell-row', 'lateral-raise'].map((catalogId) => {
    const { container } = render(
      <ExerciseFigure catalogId={catalogId} label={catalogId} time={0.35} />,
    )
    return `<figure>${container.innerHTML}<figcaption>${catalogId}</figcaption></figure>`
  })

  const html = `<!doctype html><html><head><style>
    :root {
      --surface: oklch(98.5% 0.004 260);
      --surface-raised: oklch(100% 0 0);
      --ink: oklch(22% 0.02 260);
      --ink-muted: oklch(48% 0.02 260);
      --line: oklch(90% 0.01 260);
      --accent: oklch(52% 0.19 275);
      --accent-soft: oklch(94% 0.04 275);
    }
    body { margin: 0; padding: 14px; background: var(--surface); font-family: sans-serif;
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    figure { margin: 0; padding: 6px; border: 1px solid var(--line); border-radius: 10px;
      background: var(--surface-raised); }
    svg { display: block; width: 100%; height: 260px; }
    figcaption { text-align: center; font-size: 12px; color: var(--ink-muted); }
  </style></head><body>${figures.join('')}</body></html>`

  writeFileSync('/tmp/opencode/dumbbell-preview2.html', html)
})
