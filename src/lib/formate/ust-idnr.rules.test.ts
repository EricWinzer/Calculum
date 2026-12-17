import { istGueltigeUstIdnr, normalisiereUstIdnr } from './ust-idnr.rules'

describe('USt-IdNr.', () => {
  it('entfernt Leerzeichen und schreibt groß', () => {
    expect(normalisiereUstIdnr(' de 123 456 789 ')).toBe('DE123456789')
  })
  it('nimmt deutsche und andere EU-Nummern an', () => {
    expect(istGueltigeUstIdnr('DE123456789')).toBe(true)
    expect(istGueltigeUstIdnr('EL123456789')).toBe(true)
    expect(istGueltigeUstIdnr('ATU12345678')).toBe(true)
  })
  it('verlangt bei DE genau 9 Ziffern (AC-12)', () => {
    expect(istGueltigeUstIdnr('DE12345678')).toBe(false)
    expect(istGueltigeUstIdnr('DE12345678A')).toBe(false)
  })
  it('lehnt unbekannte Präfixe ab, auch GR statt EL', () => {
    expect(istGueltigeUstIdnr('GR123456789')).toBe(false)
    expect(istGueltigeUstIdnr('XX123456789')).toBe(false)
  })
  it('lehnt zu kurze und zu lange Nummern ab', () => {
    expect(istGueltigeUstIdnr('AT1')).toBe(false)
    expect(istGueltigeUstIdnr('AT1234567890123')).toBe(false)
  })
})
