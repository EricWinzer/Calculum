export type Versuch = { id: string; zeitpunkt: number; zustand: 'offen' | 'fehlgeschlagen' }

export const FENSTER_MS = 15 * 60_000

// Gesperrt ist, wer unter seinen letzten `grenze` Versuchen den ältesten höchstens 15 Minuten
// vor dem jüngsten hat; die Sperre endet 15 Minuten nach dem jüngsten.
export function gesperrtBis(versuche: Versuch[], grenze: number, jetzt: number): number | null {
  if (versuche.length < grenze) return null
  const letzte = versuche.map((v) => v.zeitpunkt).sort((a, b) => a - b).slice(-grenze)
  const juengster = letzte[letzte.length - 1]
  if (juengster - letzte[0] > FENSTER_MS) return null
  const ende = juengster + FENSTER_MS
  return ende > jetzt ? ende : null
}
