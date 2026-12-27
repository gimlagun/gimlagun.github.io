import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ProfileCard } from '@/components/ProfileCard'
import { useHasVoice } from '@/hooks/useHasVoice'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useSync, useSyncMessage } from '@/hooks/useSync'
import { forceUpdate } from '@/lib/appUpdate'
import { buildTime } from '@/lib/buildInfo'
import { formatDate } from '@/lib/locale'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { readThemePreference, setThemePreference, type ThemePreference } from '@/lib/theme'
import { readVoiceEnabled, setVoiceEnabled, speak } from '@/lib/voice'
import { syncNow } from '@/lib/sync'
import { cueMs, playCue, primeSounds, readSoundEnabled, setSoundEnabled } from '@/lib/sounds'
import { readWeightUnit, setWeightUnit, type WeightUnit } from '@/lib/units'

const themeOptions: ThemePreference[] = ['system', 'light', 'dark']

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const hasVoice = useHasVoice(language)
  const { available, status: syncStatus, error: syncError } = useSync()
  const syncMessage = useSyncMessage()
  const syncOn = syncStatus !== 'off'
  const [theme, setTheme] = useState<ThemePreference>(readThemePreference)
  const [unit, setUnit] = useState<WeightUnit>(readWeightUnit)
  const [sound, setSound] = useState<boolean>(readSoundEnabled)
  const [voice, setVoice] = useState<boolean>(readVoiceEnabled)
  const { canInstall, promptInstall } = useInstallPrompt()
  const [updateState, setUpdateState] = useState<'idle' | 'updating' | 'failed'>('idle')

  async function handleUpdate() {
    setUpdateState('updating')
    try {
      await forceUpdate()
    } catch {
      setUpdateState('failed')
    }
  }

  function handleThemeChange(next: ThemePreference) {
    setTheme(next)
    setThemePreference(next)
  }

  function handleUnitChange(next: WeightUnit) {
    setUnit(next)
    setWeightUnit(next)
  }

  function handleSoundChange(enabled: boolean) {
    setSound(enabled)
    setSoundEnabled(enabled)
  }

  function handleVoiceChange(enabled: boolean) {
    setVoice(enabled)
    setVoiceEnabled(enabled)
    if (enabled) {
      speak(t('voice.on'), language)
    }
  }

  function handleSoundTest() {
    primeSounds()
    playCue('start')
    if (voice && hasVoice) {
      speak(t('voice.on'), language, cueMs('start'))
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('settings.title')}</h1>
      </header>

      <ProfileCard unit={unit} />

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('settings.dataTitle')}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {syncOn
            ? t('sync.connectedBody')
            : t(available ? 'settings.dataBodySync' : 'settings.dataBody')}
        </p>
        {syncOn ? (
          <p
            role="status"
            className={`mt-3 text-sm font-medium ${syncError ? 'text-danger' : 'text-ink-muted'}`}
          >
            {syncMessage}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          {syncOn ? (
            <button type="button" onClick={() => void syncNow()} className={primaryButton}>
              {t('sync.syncNow')}
            </button>
          ) : null}
          <Link to="/data" className={secondaryButton}>
            {t('settings.dataAction')}
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('settings.appearanceTitle')}</h2>
        <div className="mt-4 flex flex-col gap-1.5">
          <label htmlFor="theme" className="text-sm font-medium">
            {t('settings.theme')}
          </label>
          <select
            id="theme"
            value={theme}
            onChange={(event) => handleThemeChange(event.target.value as ThemePreference)}
            className={inputField}
          >
            {themeOptions.map((option) => (
              <option key={option} value={option}>
                {t(`settings.themes.${option}`)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('settings.unitsTitle')}</h2>
        <div className="mt-4 flex flex-col gap-1.5">
          <label htmlFor="weight-unit" className="text-sm font-medium">
            {t('settings.weightUnit')}
          </label>
          <select
            id="weight-unit"
            value={unit}
            onChange={(event) => handleUnitChange(event.target.value as WeightUnit)}
            className={inputField}
          >
            <option value="kg">kg</option>
            <option value="lb">lb</option>
          </select>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('settings.soundTitle')}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t('settings.soundBody')}</p>
        <label className="mt-4 flex items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={sound}
            onChange={(event) => handleSoundChange(event.target.checked)}
            className="size-5 accent-accent"
          />
          {t('settings.soundCues')}
        </label>
        {sound ? (
          <label className="mt-3 flex items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={voice && hasVoice}
              disabled={!hasVoice}
              onChange={(event) => handleVoiceChange(event.target.checked)}
              className="size-5 accent-accent"
            />
            {t('voice.setting')}
          </label>
        ) : null}
        {sound ? (
          <p className="mt-1 text-sm text-ink-muted">
            {hasVoice ? t('voice.settingHint') : t('voice.unavailable')}
          </p>
        ) : null}
        {sound ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={handleSoundTest} className={secondaryButton}>
              {t('settings.soundTest')}
            </button>
            <p className="text-sm text-ink-muted">{t('settings.soundTestHint')}</p>
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('settings.languageTitle')}</h2>
        <div className="mt-4">
          <LanguageSwitcher />
        </div>
      </section>

      {canInstall ? (
        <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{t('settings.installTitle')}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t('settings.installBody')}</p>
          <button
            type="button"
            onClick={() => void promptInstall()}
            className={`${primaryButton} mt-4`}
          >
            {t('settings.installAction')}
          </button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('settings.updateTitle')}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t('settings.updateBody')}</p>
        <button
          type="button"
          onClick={() => void handleUpdate()}
          disabled={updateState === 'updating'}
          className={`${secondaryButton} mt-4`}
        >
          {t(updateState === 'updating' ? 'settings.updating' : 'settings.updateAction')}
        </button>
        <p role="status" className="mt-2 text-sm text-ink-muted empty:hidden">
          {updateState === 'failed' ? t('settings.updateFailed') : ''}
        </p>
      </section>

      {buildTime ? (
        <footer className="text-xs text-ink-muted">
          {t('settings.buildTime', {
            date: formatDate(buildTime, { dateStyle: 'medium', timeStyle: 'short' }),
          })}
        </footer>
      ) : null}
    </div>
  )
}
