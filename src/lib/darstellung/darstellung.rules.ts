// Regeln der Darstellungswahl (Hell/Dunkel/System). Rein: kein Browser-Zugriff.
export const DARSTELLUNG_SCHLUESSEL = 'calculum-darstellung'

export const WAHLEN = ['system', 'hell', 'dunkel'] as const
export type Wahl = (typeof WAHLEN)[number]
export type Darstellung = 'hell' | 'dunkel'

// Ein fehlender oder unbekannter Wert gilt als „system“.
export function wahlLesen(wert: unknown): Wahl {
  return WAHLEN.find((wahl) => wahl === wert) ?? 'system'
}

export function aufloesen(wahl: Wahl, geraetDunkel: boolean): Darstellung {
  if (wahl === 'system') return geraetDunkel ? 'dunkel' : 'hell'
  return wahl
}
