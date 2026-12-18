// Gemeinsame PLZ-Regel für Firmendaten und Kunden: bei Land DE genau 5 Ziffern, sonst 2 bis 10
// Zeichen aus Buchstaben, Ziffern, Leerzeichen und Bindestrich.
export function istGueltigePlz(plz: string, land: string): boolean {
  return land === 'DE' ? /^\d{5}$/.test(plz) : /^[A-Za-z0-9 -]{2,10}$/.test(plz)
}

export function plzMeldung(land: string): string {
  return land === 'DE' ? 'Die PLZ hat 5 Ziffern.' : 'Die PLZ hat 2 bis 10 Zeichen.'
}
