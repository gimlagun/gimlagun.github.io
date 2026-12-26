import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Comes into view when it opens, as a small phone has no room below the line. Hands the focus back
 * to the line when the clock moves on and takes the fields away.
 */
function Fields({
  buttonRef,
  children,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const fields = ref.current
    const button = buttonRef.current
    fields?.scrollIntoView({ block: 'nearest' })
    return () => {
      if (fields?.contains(document.activeElement)) {
        button?.focus()
      }
    }
  }, [buttonRef])

  return <div ref={ref}>{children}</div>
}

/** What the set asks for, as a button that opens its fields while the clock goes on. */
export function EditableTarget({
  id,
  text,
  children,
}: {
  /** Names the set: the fields close when another one takes its place. */
  id: string
  text: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [openId, setOpenId] = useState<string | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const open = openId === id

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpenId(open ? null : id)}
        aria-expanded={open}
        aria-label={`${text} · ${open ? t('workout.closeEdit') : t('workout.editLogged')}`}
        className="stage-target -mx-2 flex min-h-11 max-w-full items-center gap-2 self-start rounded-lg px-2 text-left font-semibold tabular-nums transition-colors hover:bg-surface-raised display:min-h-16"
      >
        <span className="min-w-0">{text}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5 shrink-0 text-ink-muted roomy:size-6 display:size-9"
        >
          <path d="M4 20h4L19 9l-4-4L4 16z" />
        </svg>
      </button>
      {open ? <Fields buttonRef={buttonRef}>{children}</Fields> : null}
    </>
  )
}
