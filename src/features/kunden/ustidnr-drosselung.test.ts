import { pruefungBeginnen } from './ustidnr-drosselung'

vi.mock('server-only', () => ({}))

let nummer = 0
const neuesKonto = () => `konto-${++nummer}`

describe('Drosselung je Konto (AC-21)', () => {
  it('lässt 10 Prüfungen zu und lehnt die elfte ab', () => {
    const konto = neuesKonto()
    for (let i = 0; i < 10; i++) expect(pruefungBeginnen(konto, 1_000).frei).toBe(true)
    expect(pruefungBeginnen(konto, 1_000).frei).toBe(false)
  })
  it('gibt nach einer Minute wieder frei', () => {
    const konto = neuesKonto()
    for (let i = 0; i < 10; i++) pruefungBeginnen(konto, 0)
    expect(pruefungBeginnen(konto, 59_999).frei).toBe(false)
    expect(pruefungBeginnen(konto, 60_000).frei).toBe(true)
  })
  it('zählt je Konto getrennt', () => {
    const a = neuesKonto()
    const b = neuesKonto()
    for (let i = 0; i < 10; i++) pruefungBeginnen(a, 0)
    expect(pruefungBeginnen(a, 0).frei).toBe(false)
    expect(pruefungBeginnen(b, 0).frei).toBe(true)
  })
  it('zählt auch gleichzeitig eintreffende Anfragen (AC-21)', async () => {
    const konto = neuesKonto()
    const ergebnisse = await Promise.all(
      Array.from({ length: 20 }, async () => pruefungBeginnen(konto, 5_000).frei),
    )
    expect(ergebnisse.filter(Boolean)).toHaveLength(10)
  })
})
