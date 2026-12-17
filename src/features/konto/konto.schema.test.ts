import { wartezeitInMinuten } from './konto.rules'
import { formularSchema, zugangsSchema } from './konto.schema'

const gueltig = { email: 'a@example.com', passwort: 'geheim-1234', captchaToken: 'token' }

describe('Zugangsdaten', () => {
  it('macht aus Groß-/Kleinschreibung und Randleerzeichen dieselbe Adresse (EC-2)', () => {
    const ergebnis = zugangsSchema.safeParse({ ...gueltig, email: '  A@Example.COM ' })
    expect(ergebnis.data?.email).toBe('a@example.com')
  })
  it('verlangt mindestens 10 Zeichen und nennt die Länge (AC-2)', () => {
    const ergebnis = formularSchema.safeParse({ email: 'a@example.com', passwort: '123456789' })
    expect(ergebnis.error?.issues[0]?.message).toBe('Das Passwort braucht mindestens 10 Zeichen.')
  })
  it('nimmt genau 10 Zeichen an und lehnt mehr als 72 ab', () => {
    expect(formularSchema.safeParse({ ...gueltig, passwort: 'x'.repeat(10) }).success).toBe(true)
    expect(formularSchema.safeParse({ ...gueltig, passwort: 'x'.repeat(73) }).success).toBe(false)
  })
  it('lehnt eine ungültige oder zu lange E-Mail ab', () => {
    expect(formularSchema.safeParse({ ...gueltig, email: 'keine-adresse' }).success).toBe(false)
    expect(formularSchema.safeParse({ ...gueltig, email: `${'a'.repeat(250)}@b.de` }).success).toBe(false)
  })
  it('verlangt ein CAPTCHA-Token (AC-7)', () => {
    expect(zugangsSchema.safeParse({ ...gueltig, captchaToken: '' }).success).toBe(false)
  })
})

describe('Wartezeit', () => {
  it('rundet auf ganze Minuten auf und nennt mindestens eine', () => {
    expect(wartezeitInMinuten(15 * 60_000, 0)).toBe(15)
    expect(wartezeitInMinuten(61_000, 0)).toBe(2)
    expect(wartezeitInMinuten(500, 0)).toBe(1)
  })
})
