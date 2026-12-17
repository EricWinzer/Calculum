import { firmendatenSpeichern } from './firmendaten.actions'

const getUser = vi.fn()
const update = vi.fn()
const eq = vi.fn()
const single = vi.fn()

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (ziel: string) => {
    throw new Error(`REDIRECT ${ziel}`)
  },
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser },
    from: () => ({
      update: (daten: unknown) => {
        update(daten)
        return { eq: (...args: unknown[]) => (eq(...args), { select: () => ({ single }) }) }
      },
    }),
  }),
}))

const gueltig = {
  firmenname: 'ARIES', strasse: 'Weg 1', plz: '12345', ort: 'Stadt', land: 'DE',
  steuernummer: '12/345/67890', ust_idnr: '', iban: 'DE89 3704 0044 0532 0130 00',
  bic: '', bankname: '', telefon: '', kontakt_email: '', fusszeile: '',
}

beforeEach(() => {
  vi.clearAllMocks()
  getUser.mockResolvedValue({ data: { user: { id: 'konto-a' } }, error: null })
  single.mockResolvedValue({ data: {}, error: null, status: 200 })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('Firmendaten speichern', () => {
  it('speichert vereinheitlicht und nur in der eigenen Zeile (AC-11, AC-14, EC-6)', async () => {
    const ergebnis = await firmendatenSpeichern({ ...gueltig, konto_id: 'konto-b' })
    expect(ergebnis.ok).toBe(true)
    expect(eq).toHaveBeenCalledWith('konto_id', 'konto-a')
    expect(update.mock.calls[0][0]).toMatchObject({ iban: 'DE89370400440532013000', bic: null })
    expect(update.mock.calls[0][0]).not.toHaveProperty('konto_id')
  })
  it('speichert bei Fehlern nichts und nennt die Felder (AC-12)', async () => {
    const ergebnis = await firmendatenSpeichern({ ...gueltig, iban: 'DE00', firmenname: '' })
    expect(ergebnis).toMatchObject({ ok: false, code: 'eingabe_ungueltig' })
    expect(!ergebnis.ok && Object.keys(ergebnis.feldfehler ?? {})).toEqual(['firmenname', 'iban'])
    expect(update).not.toHaveBeenCalled()
  })
  it('leitet ohne Sitzung zur Anmeldung und schreibt nichts (EC-5)', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: { name: 'AuthSessionMissingError', status: 400 } })
    await expect(firmendatenSpeichern(gueltig)).rejects.toThrow('REDIRECT /anmelden')
    expect(update).not.toHaveBeenCalled()
  })
  it('meldet, wenn der Dienst nicht erreichbar ist (EC-3)', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: { name: 'AuthRetryableFetchError', status: 0 } })
    expect(await firmendatenSpeichern(gueltig)).toMatchObject({ ok: false, code: 'dienst_nicht_erreichbar' })
  })
  it('meldet keinen Erfolg, wenn die Datenbank nichts geändert hat', async () => {
    single.mockResolvedValue({ data: null, error: { code: 'PGRST116' }, status: 406 })
    await expect(firmendatenSpeichern(gueltig)).rejects.toThrow('Speichern fehlgeschlagen')
  })
})
