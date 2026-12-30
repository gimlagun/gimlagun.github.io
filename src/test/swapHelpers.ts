import { fireEvent, screen, within } from '@testing-library/react'
import { exerciseCatalog, localizedText } from '@/data/exercises'

/** Opens the picker of the nth Swap button and chooses its first exercise; returns the catalog id. */
export function swapExerciseNumber(position = 0): string {
  const swap = screen.getAllByRole('button', { name: /^Swap / })[position]
  if (!swap) {
    throw new Error('no swap button')
  }
  fireEvent.click(swap)

  // The first row is a heading.
  const choose = within(screen.getByRole('dialog'))
    .getAllByRole('listitem')
    .flatMap((row) => within(row).queryAllByRole('button'))[0]
  const name = choose?.querySelector('span span')?.textContent ?? ''
  const entry = exerciseCatalog.find((candidate) => localizedText(candidate.name, 'en') === name)
  if (!choose || !entry) {
    throw new Error(`no catalog row for "${name}"`)
  }

  fireEvent.click(choose)
  return entry.id
}
