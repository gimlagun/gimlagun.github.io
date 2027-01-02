import type { LocalizedText } from '../exercises'

/**
 * How hard the cardio of the library is, as the note shown while working. The hard ones also have
 * a target effort; for easy work a number says less than being able to talk.
 */
export const paces = {
  easy: {
    rpe: null,
    note: {
      en: 'Easy: you can talk in full sentences.',
      es: 'Suave: puedes hablar con frases completas.',
      eu: 'Lasai: esaldi osoetan hitz egin dezakezu.',
    },
  },
  steady: {
    rpe: 5,
    note: {
      en: 'Steady: you can still say short sentences.',
      es: 'Constante: aún puedes decir frases cortas.',
      eu: 'Erritmo egonkorra: oraindik esaldi laburrak esan ditzakezu.',
    },
  },
  tempo: {
    rpe: 7,
    note: {
      en: 'You can only say a few words.',
      es: 'Solo puedes decir unas pocas palabras.',
      eu: 'Hitz gutxi batzuk baino ezin dituzu esan.',
    },
  },
  hard: {
    rpe: 8,
    note: {
      en: 'Hard, at a pace you can repeat in the last one.',
      es: 'Fuerte, a un ritmo que puedas repetir en la última.',
      eu: 'Gogor, azkenekoan ere errepika dezakezun erritmoan.',
    },
  },
  build: {
    rpe: 7,
    note: {
      en: 'Each one a little faster, without going all out.',
      es: 'Cada una un poco más rápida, sin llegar al máximo.',
      eu: 'Bakoitza pixka bat azkarrago, ahalegin guztia egin gabe.',
    },
  },
  sprint: {
    rpe: 9,
    note: {
      en: 'Very fast, but relaxed and with good form.',
      es: 'Muy rápido, pero suelto y con buena técnica.',
      eu: 'Oso azkar, baina lasai eta teknika onarekin.',
    },
  },
} satisfies Record<string, { rpe: number | null; note: LocalizedText }>

export type PaceId = keyof typeof paces
