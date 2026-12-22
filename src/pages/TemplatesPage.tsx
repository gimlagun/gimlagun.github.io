import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { localizedText } from '../data/exercises'
import {
  createRoutineFromTemplate,
  routineTemplates,
  type RoutineTemplate,
} from '../data/templates'
import { useRoutines } from '../hooks/useRoutines'
import { primaryButton } from '../lib/styles'

export function TemplatesPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { createRoutine } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language

  function addTemplate(template: RoutineTemplate) {
    createRoutine(createRoutineFromTemplate(template, language))
    navigate('/')
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('templates.title')}
        </h1>
        <p className="text-ink-muted">{t('templates.subtitle')}</p>
      </header>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {routineTemplates.map((template) => (
          <li key={template.id}>
            <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  {localizedText(template.name, language)}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {localizedText(template.description, language)}
                </p>
              </div>
              <p className="text-xs font-medium text-ink-muted">
                {t('templates.blocks')}: {template.blocks.length} · {t('templates.formats')}:{' '}
                {new Set(template.blocks.map((block) => block.kind)).size}
              </p>
              <button
                type="button"
                onClick={() => addTemplate(template)}
                className={`${primaryButton} mt-auto self-start`}
              >
                {t('templates.add')}
              </button>
            </article>
          </li>
        ))}
      </ul>
    </div>
  )
}
