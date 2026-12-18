import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Pruefung } from './kunden.rules'
import { Pruefverlauf } from './pruefverlauf'
import { UstIdnrKarte } from './ustidnr-karte'

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), pruefen: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
  unstable_rethrow: (ursache: unknown) => {
    if (ursache instanceof Error && ursache.message === 'NEXT_REDIRECT') throw ursache
  },
}))
vi.mock('./kunden.actions', () => ({ ustIdnrPruefen: mocks.pruefen }))

const NUMMER = 'DE123456789'
const eintrag = (extra: Partial<Pruefung> = {}): Pruefung => ({
  ust_idnr: NUMMER,
  ergebnis: 'gueltig',
  grund: null,
  abgerufen_am: '2026-12-18T13:32:00Z',
  ...extra,
})

const erneutPruefen = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Erneut prüfen' }))
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Karte „USt-IdNr.“', () => {
  it('zeigt Nummer, Status und Zeitpunkt der letzten Prüfung (AC-15)', () => {
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[eintrag()]} />)
    expect(screen.getByText(NUMMER)).toBeInTheDocument()
    expect(screen.getByText('Gültig')).toBeInTheDocument()
    expect(screen.getByText('Abgerufen am 18.12.2026, 14:32 Uhr')).toBeInTheDocument()
  })

  it('nennt bei „Nicht prüfbar“ den Grund (AC-18, AC-19)', () => {
    render(
      <UstIdnrKarte
        kundeId="k1"
        nummer={NUMMER}
        pruefungen={[eintrag({ ergebnis: 'nicht_pruefbar', grund: 'zeitueberschreitung' })]}
      />,
    )
    expect(screen.getByText('Nicht prüfbar')).toBeInTheDocument()
    expect(screen.getByText('VIES hat nicht geantwortet, bitte später erneut prüfen.')).toBeInTheDocument()
  })

  it('sagt „Noch nicht geprüft“, wenn zur heutigen Nummer keine Prüfung existiert (AC-20)', () => {
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[eintrag({ ust_idnr: 'DE999999999' })]} />)
    expect(screen.getByText('Noch nicht geprüft')).toBeInTheDocument()
    expect(screen.queryByText(/Abgerufen am/)).not.toBeInTheDocument()
  })

  it('bietet ohne Nummer weder Status-Prüfung noch „Erneut prüfen“ an (EC-8)', () => {
    render(<UstIdnrKarte kundeId="k1" nummer={null} pruefungen={[]} />)
    expect(screen.getByText('Keine')).toBeInTheDocument()
    expect(screen.getByText('Keine USt-IdNr. eingetragen.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Erneut prüfen' })).not.toBeInTheDocument()
  })

  it('prüft erneut und lädt die Seite neu, damit das Ergebnis erscheint (AC-16)', async () => {
    mocks.pruefen.mockResolvedValue({ ok: true, pruefung: { art: 'geprueft', ergebnis: 'gueltig', grund: null } })
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    await erneutPruefen()

    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled())
    expect(mocks.pruefen).toHaveBeenCalledWith('k1')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('zeigt „Prüfe …“ und sperrt den Knopf, solange die Prüfung läuft (AC-17)', async () => {
    let fertig: (wert: unknown) => void = () => {}
    mocks.pruefen.mockReturnValue(new Promise((aufloesen) => (fertig = aufloesen)))
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    await erneutPruefen()

    const knopf = await screen.findByRole('button', { name: 'Prüfe …' })
    expect(knopf).toBeDisabled()
    fireEvent.click(knopf)
    expect(mocks.pruefen).toHaveBeenCalledTimes(1)

    await act(async () => fertig({ ok: true, pruefung: { art: 'geprueft', ergebnis: 'gueltig', grund: null } }))
    expect(await screen.findByRole('button', { name: 'Erneut prüfen' })).toBeEnabled()
  })

  it('meldet eine gedrosselte Prüfung (AC-21)', async () => {
    mocks.pruefen.mockResolvedValue({ ok: true, pruefung: { art: 'gedrosselt' } })
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    await erneutPruefen()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Zu viele Prüfungen, bitte in einer Minute erneut versuchen.',
    )
  })

  it('meldet einen gelöschten Kunden (EC-3)', async () => {
    mocks.pruefen.mockResolvedValue({ ok: false, code: 'kunde_nicht_gefunden', meldung: 'Dieser Kunde existiert nicht mehr.' })
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    await erneutPruefen()
    expect(await screen.findByRole('alert')).toHaveTextContent('Dieser Kunde existiert nicht mehr.')
  })

  // BUG-1: Ein Neuladen ersetzt die Seite eines gelöschten Kunden durch „nicht gefunden“ und nimmt die Meldung weg.
  it('lädt die Seite nicht neu, solange nur eine Meldung angezeigt wird (BUG-1)', async () => {
    mocks.pruefen.mockResolvedValueOnce({ ok: false, code: 'kunde_nicht_gefunden', meldung: 'Dieser Kunde existiert nicht mehr.' })
    mocks.pruefen.mockResolvedValueOnce({ ok: true, pruefung: { art: 'kunde_fehlt' } })
    mocks.pruefen.mockResolvedValueOnce({ ok: true, pruefung: { art: 'gedrosselt' } })
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    for (let i = 0; i < 3; i++) await erneutPruefen()
    expect(mocks.refresh).not.toHaveBeenCalled()
  })

  it('meldet einen Dienstfehler und lässt es erneut versuchen', async () => {
    mocks.pruefen.mockRejectedValue(new Error('kaputt'))
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    await erneutPruefen()
    expect(await screen.findByRole('alert')).toHaveTextContent('Der Dienst ist gerade nicht erreichbar')
    expect(screen.getByRole('button', { name: 'Erneut prüfen' })).toBeEnabled()
  })

  it('reicht die Weiterleitung bei abgelaufener Sitzung weiter (EC-6)', async () => {
    mocks.pruefen.mockRejectedValue(new Error('NEXT_REDIRECT'))
    const fehler = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<UstIdnrKarte kundeId="k1" nummer={NUMMER} pruefungen={[]} />)
    await expect(erneutPruefen()).rejects.toThrow('NEXT_REDIRECT')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fehler.mockRestore()
  })
})

describe('Prüfverlauf', () => {
  it('zeigt jeden Abruf mit Zeitpunkt, Nummer, Ergebnis und Grund, neueste oben (AC-22)', () => {
    render(
      <Pruefverlauf
        pruefungen={[
          eintrag({ abgerufen_am: '2026-12-17T09:00:00Z', ust_idnr: 'DE111111111', ergebnis: 'ungueltig' }),
          eintrag({ abgerufen_am: '2026-12-18T13:32:00Z', ergebnis: 'nicht_pruefbar', grund: 'land_nicht_abgedeckt' }),
        ]}
      />,
    )
    const zeilen = screen.getAllByRole('row').slice(1)
    expect(zeilen).toHaveLength(2)
    expect(within(zeilen[0]).getByText('18.12.2026, 14:32 Uhr')).toBeInTheDocument()
    expect(within(zeilen[0]).getByText(NUMMER)).toBeInTheDocument()
    expect(within(zeilen[0]).getByText('Nicht prüfbar')).toBeInTheDocument()
    expect(within(zeilen[0]).getByText('Dieses Land wird von VIES nicht abgedeckt.')).toBeInTheDocument()
    expect(within(zeilen[1]).getByText('17.12.2026, 10:00 Uhr')).toBeInTheDocument()
    expect(within(zeilen[1]).getByText('DE111111111')).toBeInTheDocument()
    expect(within(zeilen[1]).getByText('Ungültig')).toBeInTheDocument()
  })

  it('sagt, dass noch keine Prüfung abgerufen wurde', () => {
    render(<Pruefverlauf pruefungen={[]} />)
    expect(screen.getByText('Es wurde noch keine Prüfung abgerufen.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
