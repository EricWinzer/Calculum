import { versuchAbschliessen, versuchBeginnen } from './anmeldesperre'

vi.mock('server-only', () => ({}))

const MIN = 60_000
let nummer = 0
const neu = () => ({ email: `u${++nummer}@example.com`, ip: `10.0.0.${nummer}` })

function beginnen(email: string, ip: string, jetzt = 0) {
  const versuch = versuchBeginnen(email, ip, jetzt)
  if (!versuch.frei) throw new Error('unerwartet gesperrt')
  return versuch.kennung
}
const fehlschlag = (email: string, ip: string, jetzt = 0) =>
  versuchAbschliessen(beginnen(email, ip, jetzt), 'fehlgeschlagen')

describe('Anmeldesperre', () => {
  it('lehnt den sechsten Versuch ab und nennt das Ende der Sperre (AC-6)', () => {
    const { email, ip } = neu()
    for (let i = 0; i < 5; i++) fehlschlag(email, ip)
    expect(versuchBeginnen(email, ip, 1 * MIN)).toEqual({ frei: false, gesperrtBis: 15 * MIN })
  })
  it('zählt offene Versuche mit: von 20 gleichzeitigen kommen nur 5 durch', () => {
    const { email, ip } = neu()
    const frei = Array.from({ length: 20 }, () => versuchBeginnen(email, ip, 0).frei)
    expect(frei.filter(Boolean)).toHaveLength(5)
  })
  it('behandelt andere Schreibweisen als dieselbe Adresse (EC-2)', () => {
    const { email, ip } = neu()
    for (let i = 0; i < 5; i++) fehlschlag(email, ip)
    expect(versuchBeginnen(`  ${email.toUpperCase()} `, '10.9.9.9', 0).frei).toBe(false)
  })
  it('löscht nach Erfolg die Fehlversuche der Adresse', () => {
    const { email, ip } = neu()
    for (let i = 0; i < 4; i++) fehlschlag(email, ip)
    versuchAbschliessen(beginnen(email, ip), 'erfolgreich')
    for (let i = 0; i < 5; i++) fehlschlag(email, ip)
    expect(versuchBeginnen(email, ip, 0).frei).toBe(false)
  })
  it('zählt neutrale Versuche nicht', () => {
    const { email, ip } = neu()
    for (let i = 0; i < 10; i++) versuchAbschliessen(beginnen(email, ip), 'neutral')
    expect(versuchBeginnen(email, ip, 0).frei).toBe(true)
  })
  it('sperrt eine IP nach 20 Fehlversuchen über viele Adressen', () => {
    const ip = '10.1.1.1'
    for (let i = 0; i < 20; i++) fehlschlag(`viele${i}@example.com`, ip)
    expect(versuchBeginnen('frisch@example.com', ip, 0).frei).toBe(false)
  })
  it('ist nach 15 Minuten wieder frei', () => {
    const { email, ip } = neu()
    for (let i = 0; i < 5; i++) fehlschlag(email, ip)
    expect(versuchBeginnen(email, ip, 15 * MIN).frei).toBe(true)
  })
})
