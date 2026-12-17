import { aktiverBereich, BEREICHE } from './navigation.rules'

describe('Navigation', () => {
  it('führt Rechnungen, Kunden, Firmendaten in dieser Reihenfolge (AC-1)', () => {
    expect(BEREICHE.map((b) => b.bezeichnung)).toEqual(['Rechnungen', 'Kunden', 'Firmendaten'])
  })

  it('erkennt den aktiven Bereich bei genauer Adresse und darunter (AC-2)', () => {
    expect(aktiverBereich('/kunden')).toBe('/kunden')
    expect(aktiverBereich('/rechnungen/42/druck')).toBe('/rechnungen')
  })

  it('kennt keinen Bereich für fremde oder ähnlich beginnende Adressen', () => {
    expect(aktiverBereich('/')).toBeUndefined()
    expect(aktiverBereich('/kundenliste')).toBeUndefined()
  })
})
