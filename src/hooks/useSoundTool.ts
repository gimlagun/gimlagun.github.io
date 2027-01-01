import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { playCue, primeSounds, readSoundEnabled, setSoundEnabled } from '@/lib/sounds'
import { readVoiceEnabled, setVoiceEnabled, confirmVoice } from '@/lib/voice'
import { useVoice } from './useVoice'

export type SoundMode = 'off' | 'beeps' | 'voice'

export type SoundTool = { mode: SoundMode; label: string; onClick: () => void }

/**
 * One small button that goes through the ways the workout can sound, and lets each be heard.
 * The voice is only on offer when the app can speak its language.
 */
export function useSoundTool(): SoundTool {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { hasVoice, status } = useVoice(language)
  const [sound, setSound] = useState(readSoundEnabled)
  const [voice, setVoice] = useState(readVoiceEnabled)
  const mode: SoundMode = !sound ? 'off' : voice && hasVoice ? 'voice' : 'beeps'

  function onClick() {
    const next: SoundMode =
      mode === 'off' ? 'beeps' : mode === 'beeps' && hasVoice ? 'voice' : 'off'

    setSound(next !== 'off')
    setSoundEnabled(next !== 'off')
    // Without a voice in this language the choice made in another one is kept.
    if (hasVoice) {
      setVoice(next === 'voice')
      setVoiceEnabled(next === 'voice')
    }

    if (next === 'beeps') {
      primeSounds()
      playCue('soon')
    } else if (next === 'voice') {
      confirmVoice(t('voice.on'), language)
    }
  }

  const label =
    mode === 'voice' && (status === 'loading' || status === 'failed')
      ? t(`voice.${status}`)
      : t(`voice.mode.${mode}`)
  return { mode, label, onClick }
}
