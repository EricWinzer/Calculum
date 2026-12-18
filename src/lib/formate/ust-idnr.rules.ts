// Präfixe der EU-Staaten; Griechenland führt „EL“ statt „GR“.
export const PRAEFIXE = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'ES', 'FI', 'FR', 'HR', 'HU',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
])

export function normalisiereUstIdnr(eingabe: string): string {
  return eingabe.replace(/\s+/g, '').toUpperCase()
}

// Erwartet eine normalisierte USt-IdNr. Prüft nur den Aufbau, nicht die Vergabe (das macht VIES).
export function istGueltigeUstIdnr(nummer: string): boolean {
  const praefix = nummer.slice(0, 2)
  const rest = nummer.slice(2)
  if (!PRAEFIXE.has(praefix)) return false
  return praefix === 'DE' ? /^\d{9}$/.test(rest) : /^[A-Z0-9]{2,12}$/.test(rest)
}
