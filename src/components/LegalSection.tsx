export type LegalLink = { href: string; label: string }

/** One titled section of the privacy policy or the terms of service. */
export function LegalSection({
  title,
  paragraphs,
  links = [],
}: {
  title: string
  paragraphs: readonly string[]
  links?: readonly LegalLink[]
}) {
  return (
    <section>
      <h2 className="text-heading font-semibold tracking-tight">{title}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="mt-3 text-ink-muted">
          {paragraph}
        </p>
      ))}
      {links.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {links.map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline underline-offset-4"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
