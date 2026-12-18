import { istGueltigePlz, plzMeldung } from './plz.rules'

describe('PLZ-Regel', () => {
  it('verlangt bei DE genau 5 Ziffern', () => {
    expect(istGueltigePlz('12345', 'DE')).toBe(true)
    expect(istGueltigePlz('1234', 'DE')).toBe(false)
    expect(istGueltigePlz('123456', 'DE')).toBe(false)
    expect(istGueltigePlz('1234A', 'DE')).toBe(false)
  })
  it('erlaubt bei anderen Ländern 2 bis 10 Zeichen aus Buchstaben, Ziffern, Leerzeichen und Bindestrich', () => {
    expect(istGueltigePlz('1010', 'AT')).toBe(true)
    expect(istGueltigePlz('SW1A 1AA', 'GB')).toBe(true)
    expect(istGueltigePlz('1', 'AT')).toBe(false)
    expect(istGueltigePlz('12345678901', 'AT')).toBe(false)
    expect(istGueltigePlz('10/10', 'AT')).toBe(false)
  })
  it('nennt die passende Meldung je Land', () => {
    expect(plzMeldung('DE')).toBe('Die PLZ hat 5 Ziffern.')
    expect(plzMeldung('AT')).toBe('Die PLZ hat 2 bis 10 Zeichen.')
  })
})
