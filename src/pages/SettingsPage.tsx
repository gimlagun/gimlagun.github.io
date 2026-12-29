import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import {
  SettingsAction,
  SettingsChoice,
  SettingsLink,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
} from '@/components/SettingsRows'
import { profileSummary } from '@/components/answerSummary'
import { useHasVoice } from '@/hooks/useHasVoice'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useProfile } from '@/hooks/useProfile'
import { useSync, useSyncMessage } from '@/hooks/useSync'
import { forceUpdate } from '@/lib/appUpdate'
import { buildTime } from '@/lib/buildInfo'
import { formatDate } from '@/lib/locale'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { readThemePreference, setThemePreference, type ThemePreference } from '@/lib/theme'
import { readVoiceEnabled, setVoiceEnabled, speak } from '@/lib/voice'
import { syncNow } from '@/lib/sync'
import { cueMs, playCue, primeSounds, readSoundEnabled, setSoundEnabled } from '@/lib/sounds'
import { readReadySeconds, readySecondsOptions, setReadySeconds } from '@/lib/readySeconds'
import { formatTimeSpan } from '@/lib/format'
import { readWeightUnit, setWeightUnit, type WeightUnit } from '@/lib/units'

const themeOptions: ThemePreference[] = ['system', 'light', 'dark']
const unitOptions: { value: WeightUnit; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
]

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { profile } = useProfile()
  const hasVoice = useHasVoice(language)
  const { available, status: syncStatus, error: syncError } = useSync()
  const syncMessage = useSyncMessage()
  const syncOn = syncStatus !== 'off'
  const [theme, setTheme] = useState<ThemePreference>(readThemePreference)
  const [unit, setUnit] = useState<WeightUnit>(readWeightUnit)
  const [sound, setSound] = useState<boolean>(readSoundEnabled)
  const [voice, setVoice] = useState<boolean>(readVoiceEnabled)
  const [ready, setReady] = useState<number>(readReadySeconds)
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

  function handleReadyChange(next: number) {
    setReady(next)
    setReadySeconds(next)
  }

  function handleSoundTest() {
    primeSounds()
    playCue('start')
    if (voice && hasVoice) {
      speak(t('voice.on'), language, cueMs('start'))
    }
  }

  const profileHint = profile ? profileSummary(profile, t, language, unit) : ''

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('settings.title')}</h1>
      </header>

      <SettingsSection>
        <SettingsLink
          to="/profile"
          label={t('profile.title')}
          hint={profileHint || t('profile.intro')}
        />
        <SettingsLink
          to="/data"
          label={t('settings.dataTitle')}
          hint={
            syncOn
              ? t('sync.connectedBody')
              : t(available ? 'settings.dataBodySync' : 'settings.dataBody')
          }
        />
        {syncOn ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <p
              role="status"
              className={`min-w-0 flex-1 basis-40 text-sm font-medium ${syncError ? 'text-danger' : 'text-ink-muted'}`}
            >
              {syncMessage}
            </p>
            <button type="button" onClick={() => void syncNow()} className={compactPrimaryButton}>
              {t('sync.syncNow')}
            </button>
          </div>
        ) : null}
      </SettingsSection>

      <SettingsSection title={t('settings.preferencesTitle')}>
        <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 sm:px-5">
          {/* The select brings its own label for screen readers. */}
          <span aria-hidden="true" className="text-sm font-medium">
            {t('common.language')}
          </span>
          <LanguageSwitcher />
        </div>
        <SettingsChoice
          label={t('settings.theme')}
          options={themeOptions.map((option) => ({
            value: option,
            label: t(`settings.themes.${option}`),
          }))}
          value={theme}
          onChange={handleThemeChange}
        />
        <SettingsChoice
          label={t('settings.weightUnit')}
          options={unitOptions}
          value={unit}
          onChange={handleUnitChange}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.soundTitle')}>
        <SettingsToggle
          label={t('settings.soundCues')}
          hint={t('settings.soundBody')}
          checked={sound}
          onChange={handleSoundChange}
        />
        {sound ? (
          <>
            <SettingsToggle
              label={t('voice.setting')}
              hint={hasVoice ? t('voice.settingHint') : t('voice.unavailable')}
              checked={voice && hasVoice}
              disabled={!hasVoice}
              onChange={handleVoiceChange}
            />
            <SettingsAction label={t('settings.soundTest')} hint={t('settings.soundTestHint')}>
              <button
                type="button"
                aria-label={t('settings.soundTest')}
                onClick={handleSoundTest}
                className={compactButton}
              >
                {t('settings.soundTestAction')}
              </button>
            </SettingsAction>
          </>
        ) : null}
        <SettingsSelect
          label={t('readySeconds.label')}
          hint={t('readySeconds.hint')}
          options={readySecondsOptions.map((seconds) => ({
            value: seconds,
            label: seconds === 0 ? t('readySeconds.off') : formatTimeSpan(seconds),
          }))}
          value={ready}
          onChange={handleReadyChange}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.appTitle')}>
        {canInstall ? (
          <SettingsAction label={t('settings.installTitle')} hint={t('settings.installBody')}>
            <button
              type="button"
              onClick={() => void promptInstall()}
              className={compactPrimaryButton}
            >
              {t('settings.installAction')}
            </button>
          </SettingsAction>
        ) : null}
        <SettingsAction
          label={t('settings.updateTitle')}
          hint={
            <>
              {buildTime ? (
                <span className="block">
                  {t('settings.buildTime', {
                    date: formatDate(buildTime, { dateStyle: 'medium', timeStyle: 'short' }),
                  })}
                </span>
              ) : null}
              <span role="status" className="block font-medium text-danger empty:hidden">
                {updateState === 'failed' ? t('settings.updateFailed') : ''}
              </span>
            </>
          }
        >
          <button
            type="button"
            onClick={() => void handleUpdate()}
            disabled={updateState === 'updating'}
            className={compactButton}
          >
            {t(updateState === 'updating' ? 'settings.updating' : 'settings.updateAction')}
          </button>
        </SettingsAction>
      </SettingsSection>
    </div>
  )
}
