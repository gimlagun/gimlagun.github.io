import { useEffect, useState } from 'react'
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
import { useVoice } from '@/hooks/useVoice'
import { useProfile } from '@/hooks/useProfile'
import { useSync, useSyncMessage } from '@/hooks/useSync'
import { forceUpdate } from '@/lib/appUpdate'
import { buildTime } from '@/lib/buildInfo'
import { isStandalone } from '@/lib/installPrompt'
import { formatDate, formatNumber } from '@/lib/locale'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { readThemePreference, setThemePreference, type ThemePreference } from '@/lib/theme'
import { readVoiceEnabled, setVoiceEnabled, confirmVoice, prepareVoice } from '@/lib/voice'
import { VOICE_PACK_MB } from '@/lib/voicePack'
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
  const { hasVoice, status: voiceStatus } = useVoice(language)
  const { available, status: syncStatus, error: syncError } = useSync()
  const syncMessage = useSyncMessage()
  const syncOn = syncStatus !== 'off'
  const [theme, setTheme] = useState<ThemePreference>(readThemePreference)
  const [unit, setUnit] = useState<WeightUnit>(readWeightUnit)
  const [sound, setSound] = useState<boolean>(readSoundEnabled)
  const [voice, setVoice] = useState<boolean>(readVoiceEnabled)
  const [ready, setReady] = useState<number>(readReadySeconds)
  const [updateState, setUpdateState] = useState<'idle' | 'updating' | 'failed'>('idle')

  // Also when the language changes with the voice on: the next workout may be offline.
  const speaks = sound && voice && hasVoice
  useEffect(() => {
    if (speaks) {
      prepareVoice(language)
    }
  }, [speaks, language])

  function voiceHint(): string {
    if (!hasVoice) {
      return t('voice.unavailable')
    }
    if (voice && (voiceStatus === 'loading' || voiceStatus === 'failed')) {
      return t(`voice.${voiceStatus}`)
    }
    const hint = t('voice.settingHint')
    return voiceStatus === 'ready'
      ? hint
      : `${hint} ${t('voice.download', { size: formatNumber(VOICE_PACK_MB) })}`
  }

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
      confirmVoice(t('voice.on'), language)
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
      confirmVoice(t('voice.on'), language, cueMs('start'))
    }
  }

  const profileHint = profile ? profileSummary(profile, t, language, unit) : ''

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <h1 className="text-title font-semibold tracking-tight">{t('settings.title')}</h1>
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
              className={`min-w-0 flex-1 basis-40 text-detail font-medium ${syncError ? 'text-danger' : 'text-ink-muted'}`}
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
          <span aria-hidden="true" className="text-detail font-medium">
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
              hint={voiceHint()}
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
        {isStandalone() ? null : (
          <SettingsLink
            to="/install"
            label={t('settings.installTitle')}
            hint={t('settings.installBody')}
          />
        )}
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
