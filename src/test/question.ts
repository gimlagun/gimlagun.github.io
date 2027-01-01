import { fireEvent, screen, within } from '@testing-library/react'

/** What the dialog asks now, or null when nothing is asked. */
export function askedQuestion(): string | null {
  return screen.queryByRole('alertdialog')?.querySelector('p')?.textContent ?? null
}

/** Presses a button of the dialog, such as "Delete plan" or "Keep it". */
export function answerQuestion(name: string): void {
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))
}

/** Goes on with the action, whether or not it asks first. */
export function confirmIfAsked(): void {
  const buttons = screen.queryByRole('alertdialog')?.querySelectorAll('button')
  const confirm = buttons?.[buttons.length - 1]
  if (confirm) {
    fireEvent.click(confirm)
  }
}
