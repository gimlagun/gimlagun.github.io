import { equipmentForPreset, equipmentPresets } from '@/data/planTemplates'
import { balanceShare } from './ageDials'
import { loadGeneratorOptions } from './planGeneratorOptions'
import { loadProfile, profileAge, withProfile } from './profile'
import { loadStarterAnswers } from './starter'

/** What the user already told the profile, the generator or the home, so nobody answers twice. */
export function knownAnswers() {
  const options = loadGeneratorOptions()
  const starter = options ? null : loadStarterAnswers()

  const profile = loadProfile()
  const answers = withProfile(
    {
      experience: options?.experience ?? 'beginner',
      equipment:
        options?.equipment ??
        (starter ? equipmentForPreset(starter.equipment) : equipmentPresets['full-gym']),
      easeOn: options?.easeOn ?? [],
      balance: options?.balance,
    },
    profile,
  )

  return {
    ...answers,
    // Only when every session would have it: the prompt has no shares, nor the age.
    balance: balanceShare(answers.balance, profileAge(profile), false) === 1,
    weekdays: options?.weekdays ?? [1, 3, 5],
    sessionMinutes: options?.sessionMinutes ?? starter?.minutes ?? 45,
  }
}
