export function normalisiereIban(eingabe: string): string {
  return eingabe.replace(/\s+/g, '').toUpperCase()
}

// Erwartet eine normalisierte IBAN. Prüfziffer nach ISO 13616 (Modulo 97).
export function istGueltigeIban(iban: string): boolean {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false
  if (iban.startsWith('DE') && iban.length !== 22) return false

  const umgestellt = iban.slice(4) + iban.slice(0, 4)
  let rest = 0
  for (const zeichen of umgestellt) {
    // Buchstaben zählen als 10 bis 35.
    for (const ziffer of String(parseInt(zeichen, 36))) {
      rest = (rest * 10 + Number(ziffer)) % 97
    }
  }
  return rest === 1
}

export function formatiereIban(iban: string): string {
  return iban.replace(/(.{4})(?=.)/g, '$1 ')
}
