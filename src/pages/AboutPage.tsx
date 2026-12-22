import { useTranslation } from 'react-i18next'

const highlightKeys = ['shell', 'tokens', 'routing', 'checks'] as const

const commands = {
  dev: 'npm run dev',
  build: 'npm run build',
  test: 'npm test',
  lint: 'npm run lint',
} as const

const commandKeys = ['dev', 'build', 'test', 'lint'] as const

const structure = {
  pages: 'src/pages',
  components: 'src/components',
  hooks: 'src/hooks',
  i18n: 'src/i18n',
  styles: 'src/index.css',
} as const

const structureKeys = ['pages', 'components', 'hooks', 'i18n', 'styles'] as const

export function AboutPage() {
  const { t } = useTranslation()

  return (
    <div className="flex max-w-3xl flex-col gap-10 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('about.title')}</h1>
        <p className="mt-3 text-ink-muted">{t('about.intro')}</p>
      </header>

      <section aria-labelledby="highlights-heading">
        <h2 id="highlights-heading" className="sr-only">
          {t('about.highlightsHeading')}
        </h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {highlightKeys.map((key) => (
            <li key={key} className="rounded-2xl border border-line bg-surface-raised p-5">
              <h3 className="font-semibold">{t(`about.highlights.${key}.title`)}</h3>
              <p className="mt-1.5 text-sm text-ink-muted">{t(`about.highlights.${key}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="commands-heading">
        <h2 id="commands-heading" className="text-xl font-semibold tracking-tight">
          {t('about.commandsHeading')}
        </h2>
        <dl className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
          {commandKeys.map((key) => (
            <div
              key={key}
              className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <dt>
                <code className="text-sm font-semibold">{commands[key]}</code>
              </dt>
              <dd className="text-sm text-ink-muted">{t(`about.commands.${key}`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="structure-heading">
        <h2 id="structure-heading" className="text-xl font-semibold tracking-tight">
          {t('about.structureHeading')}
        </h2>
        <ul className="mt-4 space-y-2 text-sm text-ink-muted">
          {structureKeys.map((key) => (
            <li key={key}>
              <code className="font-semibold text-ink">{structure[key]}</code> ·{' '}
              {t(`about.structure.${key}`)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
