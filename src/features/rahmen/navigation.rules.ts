// Die Bereiche der Navigation in fester Reihenfolge. Ein neuer Bereich ist ein Eintrag hier.
export const BEREICHE = [
  { bezeichnung: 'Rechnungen', pfad: '/rechnungen' },
  { bezeichnung: 'Kunden', pfad: '/kunden' },
  { bezeichnung: 'Firmendaten', pfad: '/firmendaten' },
] as const

// Pfad des Bereichs, zu dem die Adresse gehört (genau gleich oder darunter), sonst undefined.
export function aktiverBereich(pfad: string): string | undefined {
  return BEREICHE.find((bereich) => pfad === bereich.pfad || pfad.startsWith(`${bereich.pfad}/`))?.pfad
}
