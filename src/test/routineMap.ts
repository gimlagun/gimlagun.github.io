import { fireEvent, screen } from '@testing-library/react'
import { confirmIfAsked } from './question'

/** Opens the full routine of the workout screen, if it is not open yet. */
export function openRoutine() {
  const show = screen.queryByRole('button', { name: 'Show full routine' })
  if (show) {
    fireEvent.click(show)
  }
}

export function closeRoutine() {
  fireEvent.click(screen.getByRole('button', { name: 'Hide full routine' }))
}

/** Finds the tick of a set by its name ("Bench press · Set 1"), opening the blocks in turn. */
export function setTick(name: RegExp): HTMLElement {
  openRoutine()
  const rows = () =>
    [...document.querySelectorAll<HTMLElement>('#full-routine h2 button')].filter(
      (row) => row.getAttribute('aria-expanded') === 'false',
    )

  let tick = screen.queryByRole('checkbox', { name })
  for (const row of rows()) {
    if (tick) {
      break
    }
    fireEvent.click(row)
    tick = screen.queryByRole('checkbox', { name })
  }

  return tick ?? screen.getByRole('checkbox', { name })
}

/** Ticks or unticks a set in the full routine and goes back to the figure. */
export function tickSet(name: RegExp) {
  fireEvent.click(setTick(name))
  closeRoutine()
}

/** Finish workout is the main button once all is done, and at the end of the routine before. */
export function askToFinish() {
  if (!screen.queryByRole('button', { name: 'Finish workout' })) {
    openRoutine()
  }
  fireEvent.click(screen.getByRole('button', { name: 'Finish workout' }))
}

/** Finishes the workout, also with sets that are not done. */
export function pressFinish() {
  askToFinish()
  confirmIfAsked()
}
