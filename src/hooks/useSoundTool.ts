import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { playCue, primeSounds, readSoundEnabled, setSoundEnabled } from '@/lib/sounds'
import { readVoiceEnabled, setVoiceEnabled, speak } from '@/lib/voice'
import { useHasVoice } from './useHasVoice'

export type SoundMode = 'off' | 'beeps' | 'voice'

export type SoundTool = { mode: SoundMode; label: string; onClick: () => void }

/**
 * One small button that goes through the ways the workout can sound, and lets each be heard.
 * The voice is only on offer when the device speaks the language of the app.
 */
export function useSoundTool(): SoundTool {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const hasVoice = useHasVoice(language)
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
      speak(t('voice.on'), language)
    }
  }

  return { mode, label: t(`voice.mode.${mode}`), onClick }
}
