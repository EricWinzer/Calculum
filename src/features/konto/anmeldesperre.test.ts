import { versuchAbschliessen, versuchBeginnen } from './anmeldesperre'

vi.mock('server-only', () => ({}))

const MIN = 60_000
let nummer = 0
const neu = () => ({ email: `u${++nummer}@example.com`, ip: `10.0.0.${nummer}` })

async function beginnen(email: string, ip: string, jetzt = 0) {
  const versuch = await versuchBeginnen(email, ip, jetzt)
  if (!versuch.frei) throw new Error('unerwartet gesperrt')
  return versuch.kennung
}
const fehlschlag = async (email: string, ip: string, jetzt = 0) =>
  versuchAbschliessen(await beginnen(email, ip, jetzt), 'fehlgeschlagen')

// Ein freigegebener Versuch muss abgeschlossen werden, sonst wartet der nächste derselben Adresse.
async function istFrei(email: string, ip: string, jetzt = 0) {
  const versuch = await versuchBeginnen(email, ip, jetzt)
  if (versuch.frei) versuchAbschliessen(versuch.kennung, 'neutral')
  return versuch.frei
}

describe('Anmeldesperre', () => {
  it('lehnt den sechsten Versuch ab und nennt das Ende der Sperre (AC-6)', async () => {
    const { email, ip } = neu()
    for (let i = 0; i < 5; i++) await fehlschlag(email, ip)
    expect(await versuchBeginnen(email, ip, 1 * MIN)).toEqual({ frei: false, gesperrtBis: 15 * MIN })
  })
  it('prüft von 20 gleichzeitigen Fehlversuchen nur 5 (AC-6)', async () => {
    const { email, ip } = neu()
    let geprueft = 0
    await Promise.all(
      Array.from({ length: 20 }, async () => {
        const versuch = await versuchBeginnen(email, ip, 0)
        if (!versuch.frei) return
        geprueft++
        await Promise.resolve()
        versuchAbschliessen(versuch.kennung, 'fehlgeschlagen')
      }),
    )
    expect(geprueft).toBe(5)
  })
  it('lässt fremde Versuche ohne gültiges CAPTCHA niemanden aussperren (BUG-2)', async () => {
    const { email, ip } = neu()
    const fremde = Array.from({ length: 5 }, () => versuchBeginnen(email, ip, 0))
    const eigener = versuchBeginnen(email, '10.2.2.2', 0)
    for (const wartend of fremde) {
      const versuch = await wartend
      if (versuch.frei) versuchAbschliessen(versuch.kennung, 'neutral')
    }
    expect((await eigener).frei).toBe(true)
  })
  it('sperrt eine IP wegen offener Versuche nur kurz, nie 15 Minuten (BUG-2)', async () => {
    const ip = '10.3.3.3'
    const offen = await Promise.all(
      Array.from({ length: 20 }, (_, i) => versuchBeginnen(`offen${i}@example.com`, ip, 0)),
    )
    const eigener = await versuchBeginnen('frisch@example.com', ip, 0)
    for (const versuch of [...offen, eigener]) {
      if (versuch.frei) versuchAbschliessen(versuch.kennung, 'neutral')
    }
    expect(eigener).toEqual({ frei: false, gesperrtBis: null })
    expect(await istFrei('frisch@example.com', ip)).toBe(true)
  })
  it('prüft von 30 gleichzeitigen Fehlversuchen einer IP nur 20 (BUG-6)', async () => {
    const ip = '10.4.4.4'
    let geprueft = 0
    await Promise.all(
      Array.from({ length: 30 }, async (_, i) => {
        const versuch = await versuchBeginnen(`welle${i}@example.com`, ip, 0)
        if (!versuch.frei) return
        geprueft++
        await Promise.resolve()
        versuchAbschliessen(versuch.kennung, 'fehlgeschlagen')
      }),
    )
    expect(geprueft).toBe(20)
    expect(await versuchBeginnen('danach@example.com', ip, 1 * MIN)).toEqual({
      frei: false,
      gesperrtBis: 15 * MIN,
    })
  })
  it('weist ab, wenn schon 20 Versuche für die Adresse warten', async () => {
    const { email, ip } = neu()
    const alle = Array.from({ length: 21 }, () => versuchBeginnen(email, ip, 0))
    expect(await alle[20]).toEqual({ frei: false, gesperrtBis: null })
    for (const wartend of alle.slice(0, 20)) {
      const versuch = await wartend
      if (versuch.frei) versuchAbschliessen(versuch.kennung, 'neutral')
    }
    expect(await istFrei(email, ip)).toBe(true)
  })
  it('behandelt andere Schreibweisen als dieselbe Adresse (EC-2)', async () => {
    const { email, ip } = neu()
    for (let i = 0; i < 5; i++) await fehlschlag(email, ip)
    expect(await istFrei(`  ${email.toUpperCase()} `, '10.9.9.9')).toBe(false)
  })
  it('löscht nach Erfolg die Fehlversuche der Adresse', async () => {
    const { email, ip } = neu()
    for (let i = 0; i < 4; i++) await fehlschlag(email, ip)
    versuchAbschliessen(await beginnen(email, ip), 'erfolgreich')
    for (let i = 0; i < 5; i++) await fehlschlag(email, ip)
    expect(await istFrei(email, ip)).toBe(false)
  })
  it('zählt neutrale Versuche nicht', async () => {
    const { email, ip } = neu()
    for (let i = 0; i < 10; i++) versuchAbschliessen(await beginnen(email, ip), 'neutral')
    expect(await istFrei(email, ip)).toBe(true)
  })
  it('sperrt eine IP nach 20 Fehlversuchen über viele Adressen', async () => {
    const ip = '10.1.1.1'
    for (let i = 0; i < 20; i++) await fehlschlag(`viele${i}@example.com`, ip)
    expect(await istFrei('frisch@example.com', ip)).toBe(false)
  })
  it('ist nach 15 Minuten wieder frei', async () => {
    const { email, ip } = neu()
    for (let i = 0; i < 5; i++) await fehlschlag(email, ip)
    expect(await istFrei(email, ip, 15 * MIN)).toBe(true)
  })
})
