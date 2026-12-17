import { formatiereIban, istGueltigeIban, normalisiereIban } from './iban.rules'

describe('IBAN', () => {
  it('entfernt Leerzeichen und schreibt groß (EC-7)', () => {
    expect(normalisiereIban(' de89 3704 0044 0532 0130 00 ')).toBe('DE89370400440532013000')
  })
  it('nimmt gültige IBANs an', () => {
    expect(istGueltigeIban('DE89370400440532013000')).toBe(true)
    expect(istGueltigeIban('AT611904300234573201')).toBe(true)
    expect(istGueltigeIban('GB82WEST12345698765432')).toBe(true)
  })
  it('lehnt eine falsche Prüfziffer ab (AC-12)', () => {
    expect(istGueltigeIban('DE88370400440532013000')).toBe(false)
  })
  it('lehnt eine deutsche IBAN mit falscher Länge ab', () => {
    // Prüfziffer passt, aber 21 statt 22 Zeichen
    expect(istGueltigeIban('DE4137040044053201300')).toBe(false)
  })
  it('lehnt Unsinn und leere Eingabe ab', () => {
    expect(istGueltigeIban('HALLO')).toBe(false)
    expect(istGueltigeIban('')).toBe(false)
  })
  it('zeigt Vierergruppen', () => {
    expect(formatiereIban('DE89370400440532013000')).toBe('DE89 3704 0044 0532 0130 00')
  })
})
