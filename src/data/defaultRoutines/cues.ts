import type { LocalizedText } from '../exercises'

export const routineCueIds = [
  'learn',
  'strength',
  'hypertrophy',
  'maintain',
  'technique',
  'control',
  'metcon',
  'intervals',
  'steady',
  'aerobic',
  'easy',
] as const

export type RoutineCueId = (typeof routineCueIds)[number]

/** How hard to work and how to progress, shared by the routines of a kind. */
export const routineCues: Record<RoutineCueId, { hard: LocalizedText; progress?: LocalizedText }> =
  {
    learn: {
      hard: {
        en: 'Pick a weight where you could still do 2 or 3 more reps when you stop.',
        es: 'Elige un peso con el que aún podrías hacer 2 o 3 repeticiones más cuando pares.',
        eu: 'Aukeratu gelditzean oraindik 2 edo 3 errepikapen gehiago egin ahal izango zenituzkeen pisua.',
      },
      progress: {
        en: 'When you complete every set, add a little weight next time.',
        es: 'Cuando completes todas las series, sube un poco el peso la próxima vez.',
        eu: 'Serie guztiak osatzean, igo pixka bat pisua hurrengoan.',
      },
    },
    strength: {
      hard: {
        en: 'Stop each set when you could still do 1 or 2 more reps.',
        es: 'Termina cada serie cuando aún podrías hacer 1 o 2 repeticiones más.',
        eu: 'Amaitu serie bakoitza oraindik 1 edo 2 errepikapen gehiago egin zenitzakeenean.',
      },
      progress: {
        en: 'When you complete every set, add 2.5 kg next time.',
        es: 'Cuando completes todas las series, sube 2,5 kg la próxima vez.',
        eu: 'Serie guztiak osatzean, igo 2,5 kg hurrengoan.',
      },
    },
    hypertrophy: {
      hard: {
        en: 'Finish each set when you could still do 1 or 2 more reps.',
        es: 'Termina cada serie cuando aún podrías hacer 1 o 2 repeticiones más.',
        eu: 'Amaitu serie bakoitza oraindik 1 edo 2 errepikapen gehiago egin zenitzakeenean.',
      },
      progress: {
        en: 'When you complete every set, add a rep or a little weight next time.',
        es: 'Cuando completes todas las series, añade una repetición o un poco de peso la próxima vez.',
        eu: 'Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat hurrengoan.',
      },
    },
    maintain: {
      hard: {
        en: 'Use your usual weight, one where you could still do 2 or 3 more reps when you stop.',
        es: 'Usa tu peso habitual, uno con el que aún podrías hacer 2 o 3 repeticiones más cuando pares.',
        eu: 'Erabili zure ohiko pisua, gelditzean oraindik 2 edo 3 errepikapen gehiago egin ahal izango zenituzkeena.',
      },
      progress: {
        en: 'The aim is to keep your strength, not to add to it.',
        es: 'El objetivo es mantener tu fuerza, no aumentarla.',
        eu: 'Helburua indarra mantentzea da, ez handitzea.',
      },
    },
    technique: {
      hard: {
        en: 'Stop each set while every rep is still clean.',
        es: 'Termina cada serie mientras las repeticiones sigan siendo limpias.',
        eu: 'Amaitu serie bakoitza errepikapenak oraindik garbiak direnean.',
      },
      progress: {
        en: 'Make it harder only when your technique holds to the last set.',
        es: 'Aumenta la dificultad solo cuando la técnica aguante hasta la última serie.',
        eu: 'Zaildu teknikak azken serieraino eusten dionean bakarrik.',
      },
    },
    control: {
      hard: {
        en: 'Stop each set just before your form breaks.',
        es: 'Para cada serie justo antes de perder la técnica.',
        eu: 'Gelditu serie bakoitza teknika galdu baino lehentxeago.',
      },
      progress: {
        en: 'When every set feels easy, add reps or seconds, or pick a harder variation.',
        es: 'Cuando todas las series te resulten fáciles, añade repeticiones o segundos, o elige una variante más difícil.',
        eu: 'Serie guztiak erraz egiten dituzunean, gehitu errepikapenak edo segundoak, edo aukeratu aldaera zailago bat.',
      },
    },
    metcon: {
      hard: {
        en: 'Start at a pace you can hold to the end, and take short breaks before you have to stop.',
        es: 'Empieza a un ritmo que puedas mantener hasta el final y haz pausas cortas antes de tener que parar.',
        eu: 'Hasi amaierara arte eutsi diezaiokezun erritmoan, eta egin atseden laburrak gelditu behar izan aurretik.',
      },
      progress: {
        en: 'Next time, try to beat your result.',
        es: 'La próxima vez, intenta mejorar tu resultado.',
        eu: 'Hurrengoan, saiatu zure emaitza hobetzen.',
      },
    },
    intervals: {
      hard: {
        en: 'Make the last interval as fast as the first.',
        es: 'Haz el último intervalo tan rápido como el primero.',
        eu: 'Egin azken tartea lehenengoa bezain azkar.',
      },
      progress: {
        en: 'When you manage it, go slightly faster next time.',
        es: 'Cuando lo consigas, ve un poco más rápido la próxima vez.',
        eu: 'Lortzen duzunean, joan pixka bat azkarrago hurrengoan.',
      },
    },
    steady: {
      hard: {
        en: 'Work at a pace where you could still talk.',
        es: 'Trabaja a un ritmo en el que aún podrías hablar.',
        eu: 'Egin lan oraindik hitz egiteko moduko erritmoan.',
      },
      progress: {
        en: 'When it feels easy, add a round.',
        es: 'Cuando te resulte fácil, añade una ronda.',
        eu: 'Erraza egiten zaizunean, gehitu erronda bat.',
      },
    },
    aerobic: {
      hard: {
        en: 'Keep a pace where you could still talk.',
        es: 'Mantén un ritmo en el que aún podrías hablar.',
        eu: 'Eutsi oraindik hitz egiteko moduko erritmoari.',
      },
      progress: {
        en: 'When it feels easy, add 2 or 3 minutes.',
        es: 'Cuando te resulte fácil, añade 2 o 3 minutos.',
        eu: 'Erraza egiten zaizunean, gehitu 2 edo 3 minutu.',
      },
    },
    easy: {
      hard: {
        en: 'Move slowly, keep breathing and stop before it hurts.',
        es: 'Muévete despacio, sigue respirando y para antes de que duela.',
        eu: 'Mugitu poliki, jarraitu arnasa hartzen eta gelditu mina izan aurretik.',
      },
    },
  }
