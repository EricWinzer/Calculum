export const GRENZE = 10
export const FENSTER_MS = 60_000

// Gesperrt ist ein Konto, wenn in den letzten 60 Sekunden schon 10 Prüfungen begonnen wurden.
export function gedrosselt(zeitpunkte: number[], jetzt: number): boolean {
  return zeitpunkte.filter((zeit) => jetzt - zeit < FENSTER_MS).length >= GRENZE
}
