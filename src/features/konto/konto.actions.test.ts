import { abmelden, anmelden, registrieren } from './konto.actions'

const signUp = vi.fn()
const signInWithPassword = vi.fn()
const signOut = vi.fn()
let ip = '10.0.0.1'

vi.mock('server-only', () => ({}))
vi.mock('next/navigation', () => ({
  redirect: (ziel: string) => {
    throw new Error(`REDIRECT ${ziel}`)
  },
}))
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': ip }) }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { signUp, signInWithPassword, signOut } }),
}))

let nummer = 0
const neueEingabe = () => ({
  email: `n${++nummer}@example.com`,
  passwort: 'geheim-1234',
  captchaToken: 'token',
})
const fehlerVonSupabase = (code: string, status = 400, name = 'AuthApiError') => ({
  data: { session: null },
  error: { name, code, status },
})
const erfolg = { data: { session: {} }, error: null }

beforeEach(() => {
  vi.clearAllMocks()
  ip = `10.0.1.${++nummer}`
  signUp.mockResolvedValue(erfolg)
  signInWithPassword.mockResolvedValue(erfolg)
  signOut.mockResolvedValue({ error: null })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('registrieren', () => {
  it('legt das Konto mit CAPTCHA-Token an und leitet zu den Firmendaten (AC-1)', async () => {
    const eingabe = neueEingabe()
    await expect(registrieren(eingabe)).rejects.toThrow('REDIRECT /firmendaten')
    expect(signUp).toHaveBeenCalledWith({
      email: eingabe.email,
      password: eingabe.passwort,
      options: { captchaToken: 'token' },
    })
  })
  it('ruft Supabase bei zu kurzem Passwort nicht auf (AC-2)', async () => {
    const ergebnis = await registrieren({ ...neueEingabe(), passwort: 'kurz' })
    expect(ergebnis.feldfehler?.passwort).toContain('10 Zeichen')
    expect(signUp).not.toHaveBeenCalled()
  })
  it('verlangt das CAPTCHA-Token (AC-7)', async () => {
    const ergebnis = await registrieren({ ...neueEingabe(), captchaToken: '' })
    expect(ergebnis.code).toBe('captcha_ungueltig')
    expect(signUp).not.toHaveBeenCalled()
  })
  it('meldet eine vergebene Adresse nur als „nicht möglich“ (AC-3, EC-1)', async () => {
    signUp.mockResolvedValue(fehlerVonSupabase('user_already_exists', 422))
    const ergebnis = await registrieren(neueEingabe())
    expect(ergebnis).toEqual({ code: 'registrierung_nicht_moeglich', meldung: 'Registrierung nicht möglich.' })
  })
  it('meldet ein abgelehntes CAPTCHA (EC-4)', async () => {
    signUp.mockResolvedValue(fehlerVonSupabase('captcha_failed'))
    expect((await registrieren(neueEingabe())).code).toBe('captcha_ungueltig')
  })
  it('meldet, wenn der Dienst nicht erreichbar ist (EC-3)', async () => {
    signUp.mockResolvedValue(fehlerVonSupabase('', 0, 'AuthRetryableFetchError'))
    expect((await registrieren(neueEingabe())).code).toBe('dienst_nicht_erreichbar')
  })
  it('lehnt eine Eingabe ab, die kein Objekt ist', async () => {
    expect((await registrieren(null)).code).toBe('eingabe_ungueltig')
  })
})

describe('anmelden', () => {
  it('meldet an und leitet in den geschützten Bereich (AC-4)', async () => {
    await expect(anmelden(neueEingabe())).rejects.toThrow('REDIRECT /')
  })
  it('antwortet bei unbekannter Adresse und falschem Passwort gleich (AC-5)', async () => {
    signInWithPassword.mockResolvedValue(fehlerVonSupabase('invalid_credentials'))
    expect(await anmelden(neueEingabe())).toEqual({
      code: 'anmeldung_fehlgeschlagen',
      meldung: 'E-Mail-Adresse oder Passwort ist falsch.',
    })
  })
  it('sperrt nach 5 Fehlversuchen, auch mit richtigem Passwort, und nennt die Wartezeit (AC-6)', async () => {
    const eingabe = neueEingabe()
    signInWithPassword.mockResolvedValue(fehlerVonSupabase('invalid_credentials'))
    for (let i = 0; i < 5; i++) await anmelden(eingabe)
    signInWithPassword.mockResolvedValue(erfolg)
    const ergebnis = await anmelden({ ...eingabe, email: ` ${eingabe.email.toUpperCase()}` })
    expect(ergebnis.meldung).toBe('Zu viele Fehlversuche. Erneuter Versuch in 15 Minuten möglich.')
    expect(signInWithPassword).toHaveBeenCalledTimes(5)
  })
  it('lässt sich durch gleichzeitige Anfragen ohne CAPTCHA nicht aussperren (BUG-2)', async () => {
    signInWithPassword.mockImplementation(async ({ options }) =>
      options.captchaToken === 'falsch' ? fehlerVonSupabase('captcha_failed') : erfolg,
    )
    const eingabe = neueEingabe()
    const fremde = Array.from({ length: 5 }, () => anmelden({ ...eingabe, captchaToken: 'falsch' }))
    await expect(anmelden(eingabe)).rejects.toThrow('REDIRECT /')
    await Promise.all(fremde)
  })
  it('zählt je IP den vom Proxy angehängten Eintrag, nicht den mitgeschickten (BUG-3)', async () => {
    signInWithPassword.mockResolvedValue(fehlerVonSupabase('invalid_credentials'))
    for (let i = 0; i < 20; i++) {
      ip = `203.0.113.${i}, 10.9.9.9`
      await anmelden(neueEingabe())
    }
    ip = '198.51.100.7, 10.9.9.9'
    expect((await anmelden(neueEingabe())).code).toBe('gesperrt')
  })
  it('zählt CAPTCHA- und Dienstfehler nicht als Fehlversuch', async () => {
    const eingabe = neueEingabe()
    signInWithPassword.mockResolvedValue(fehlerVonSupabase('captcha_failed'))
    for (let i = 0; i < 4; i++) await anmelden(eingabe)
    signInWithPassword.mockRejectedValue(new Error('Netz weg'))
    for (let i = 0; i < 4; i++) expect((await anmelden(eingabe)).code).toBe('dienst_nicht_erreichbar')
    signInWithPassword.mockResolvedValue(erfolg)
    await expect(anmelden(eingabe)).rejects.toThrow('REDIRECT /')
  })
  it('schreibt weder E-Mail noch Passwort ins Protokoll', async () => {
    signInWithPassword.mockResolvedValue(fehlerVonSupabase('unexpected_failure', 500))
    const eingabe = neueEingabe()
    await anmelden(eingabe)
    const protokoll = JSON.stringify(vi.mocked(console.error).mock.calls)
    expect(protokoll).toContain('unexpected_failure')
    expect(protokoll).not.toContain(eingabe.email)
    expect(protokoll).not.toContain(eingabe.passwort)
  })
})

describe('abmelden', () => {
  it('beendet die Sitzung und leitet zur Anmeldung (AC-10)', async () => {
    await expect(abmelden()).rejects.toThrow('REDIRECT /anmelden')
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  })
  it('leitet nicht weiter, wenn die Sitzung nicht beendet werden konnte', async () => {
    signOut.mockResolvedValue({ error: { name: 'AuthRetryableFetchError', status: 0 } })
    expect((await abmelden()).code).toBe('dienst_nicht_erreichbar')
  })
})
