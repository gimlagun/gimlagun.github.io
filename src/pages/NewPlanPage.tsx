import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { secondaryButton } from '@/lib/styles'

const choices = [
  { id: 'generate', to: '/plans/generate' },
  { id: 'readyMade', to: '/plans#ready-made-plans' },
  { id: 'import', to: '/plans/import' },
  { id: 'manual', to: '/plans/new/manual' },
] as const

export function NewPlanPage() {
  const { t } = useTranslation()

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('plans.newTitle')}</h1>
      </header>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {choices.map((choice) => (
          <li key={choice.id}>
            <Link
              to={choice.to}
              className={`flex h-full flex-col gap-2 rounded-2xl border bg-surface-raised p-5 transition-colors hover:border-accent sm:p-6 ${choice.id === 'generate' ? 'border-accent' : 'border-line'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold tracking-tight">
                  {t(`plans.newOptions.${choice.id}.title`)}
                </h2>
                {choice.id === 'generate' ? (
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
                    {t('plans.suggested')}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-ink-muted">{t(`plans.newOptions.${choice.id}.body`)}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div>
        <Link to="/plans" className={secondaryButton}>
          {t('plans.backToPlans')}
        </Link>
      </div>
    </div>
  )
}
