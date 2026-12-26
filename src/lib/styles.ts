export const primaryButton =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90'

export const secondaryButton =
  'inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-5 text-sm font-semibold transition-colors hover:bg-surface-raised'

export const compactButton =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface'

export const compactPrimaryButton =
  'inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-3 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90'

/** Compact buttons of the workout screen, which grow on a wall display to be hit in passing. */
export const stageButton = `${compactButton} roomy:min-h-12 roomy:px-5 roomy:text-base display:min-h-16 display:px-6 display:text-xl`

export const stagePrimaryButton = `${compactPrimaryButton} roomy:min-h-12 roomy:px-5 roomy:text-base display:min-h-16 display:px-6 display:text-xl`

export const dangerButton =
  'inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold text-danger transition-colors hover:bg-surface'

export const iconButton =
  'inline-flex size-11 items-center justify-center rounded-xl border border-line text-base font-semibold transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40'

/** An icon among the numbers of the workout, which grows with them. */
export const stageIconButton = `${iconButton} shrink-0 roomy:size-12 display:size-16`

export const inputField =
  'min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted'

/** Chip for choosing answers, such as a goal or the training days. */
export function choiceChip(selected: boolean): string {
  return selected
    ? 'rounded-full border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-accent-ink'
    : 'rounded-full border border-line-strong px-3 py-1.5 text-sm font-medium text-ink-muted'
}

/** Main actions kept in reach at the bottom of a long page. Goes with `data-bottom-bar`. */
export const bottomBar =
  'tall:sticky bottom-[calc(var(--bottom-nav)+var(--training-bar))] z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8'

/** A toggle chip of a filter bar. */
export function chipClass(active: boolean): string {
  return `inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
    active
      ? 'border-accent bg-accent-soft text-accent'
      : 'border-line-strong text-ink-muted hover:border-accent hover:text-accent'
  }`
}
