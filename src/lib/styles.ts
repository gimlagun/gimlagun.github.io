export const primaryButton =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-detail font-semibold text-accent-ink transition-opacity hover:opacity-90'

export const secondaryButton =
  'inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-5 text-detail font-semibold transition-colors hover:bg-surface-raised'

/** An action or a place next to a main button, as quiet as a link. */
export const textLink =
  'inline-flex min-h-11 items-center text-detail font-medium text-accent underline-offset-4 hover:underline'

const compactShape =
  'inline-flex min-h-10 items-center justify-center rounded-lg px-3 font-semibold'
const compactLook = `${compactShape} border border-line transition-colors hover:bg-surface`
const compactPrimaryLook = `${compactShape} bg-accent text-accent-ink transition-opacity hover:opacity-90`

export const compactButton = `${compactLook} text-detail`

export const compactPrimaryButton = `${compactPrimaryLook} text-detail`

/** Compact buttons of the workout screen, which grow on a wall display to be hit in passing. */
export const stageButton = `${compactLook} text-xs roomy:min-h-12 roomy:px-5 roomy:text-base display:min-h-16 display:px-6 display:text-xl`

export const stagePrimaryButton = `${compactPrimaryLook} text-xs roomy:min-h-12 roomy:px-5 roomy:text-base display:min-h-16 display:px-6 display:text-xl`

/** Deletes or removes something, everywhere but in a menu. */
export const dangerButton =
  'inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-line px-4 text-detail font-semibold text-danger transition-colors hover:bg-surface'

/** The same in the workout, which keeps it quieter. */
export const stageDangerButton =
  'inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-detail font-semibold text-danger transition-colors hover:bg-surface'

export const iconButton =
  'inline-flex size-11 items-center justify-center rounded-xl border border-line text-reading font-semibold transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40'

/** An icon among the numbers of the workout, which grows with them. */
export const stageIconButton = `${iconButton} shrink-0 roomy:size-12 display:size-16`

export const inputField =
  'min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-reading text-ink placeholder:text-ink-muted'

/** Every chip that can be pressed: an answer, a filter or, never chosen, a quick action. */
export function choiceChip(selected: boolean): string {
  return `inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-detail font-medium transition-colors ${
    selected
      ? 'border-accent bg-accent text-accent-ink'
      : 'border-line-strong text-ink-muted hover:border-accent hover:text-accent'
  }`
}

/** Main actions kept in reach at the bottom of a long page. Goes with `data-bottom-bar`. */
export const bottomBar =
  'tall:sticky bottom-[calc(var(--bottom-nav)+var(--training-bar))] z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8'
