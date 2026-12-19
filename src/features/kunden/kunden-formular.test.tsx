import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KundenFormular } from './kunden-formular'
import { LEERER_KUNDE } from './kunden.rules'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  anlegen: vi.fn(),
  aendern: vi.fn(),
  erfolg: vi.fn(),
  warnung: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  unstable_rethrow: (ursache: unknown) => {
    if (ursache instanceof Error && ursache.message === 'NEXT_REDIRECT') throw ursache
  },
}))
vi.mock('sonner', () => ({ toast: { success: mocks.erfolg, warning: mocks.warnung } }))
vi.mock('./kunden.actions', () => ({ kundeAnlegen: mocks.anlegen, kundeAendern: mocks.aendern }))

const eintragen = (label: string, wert: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: wert } })

const ausfuellen = () => {
  eintragen('Firmenname', 'Muster GmbH')
  eintragen('Straße und Hausnummer', 'Hauptstr. 1')
  eintragen('PLZ', '50667')
  eintragen('Ort', 'Köln')
}

const absenden = async () => {
  await act(async () => {
    fireEvent.submit(screen.getByRole('button', { name: 'Speichern' }).closest('form')!)
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Kundenformular', () => {
  it('legt ein Unternehmen an, zeigt die Rückmeldung und öffnet den Kunden (AC-6, AC-9)', async () => {
    mocks.anlegen.mockResolvedValue({ ok: true, kundeId: 'k1', pruefung: null })
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    eintragen('USt-IdNr. (freiwillig)', 'de 123456789')
    await absenden()

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden/k1'))
    expect(mocks.anlegen).toHaveBeenCalledWith(
      expect.objectContaining({
        kundenart: 'unternehmen',
        name: 'Muster GmbH',
        strasse: 'Hauptstr. 1',
        plz: '50667',
        ort: 'Köln',
        land: 'DE',
        ust_idnr: 'de 123456789',
      }),
    )
    expect(mocks.erfolg).toHaveBeenCalledWith('Kunde gespeichert.')
    expect(mocks.aendern).not.toHaveBeenCalled()
  })

  it('markiert alle fehlerhaften Felder auf einmal und speichert nichts (AC-8, EC-9)', async () => {
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    eintragen('USt-IdNr. (freiwillig)', 'XX1')
    await absenden()

    expect(await screen.findByText('Firmenname fehlt.')).toBeInTheDocument()
    expect(screen.getByText('Straße und Hausnummer fehlt.')).toBeInTheDocument()
    expect(screen.getByText('PLZ fehlt.')).toBeInTheDocument()
    expect(screen.getByText('Ort fehlt.')).toBeInTheDocument()
    expect(screen.getByText(/USt-IdNr\. ist falsch aufgebaut/)).toBeInTheDocument()
    expect(screen.getByLabelText('Firmenname')).toHaveAttribute('aria-invalid', 'true')
    expect(mocks.anlegen).not.toHaveBeenCalled()
  })

  it('verlangt bei Privatpersonen den Namen und zeigt kein USt-IdNr.-Feld (AC-7)', () => {
    render(<KundenFormular anfang={{ ...LEERER_KUNDE, kundenart: 'privatperson' }} />)
    expect(screen.getByLabelText('Vor- und Nachname')).toBeInTheDocument()
    expect(screen.queryByLabelText(/USt-IdNr/)).not.toBeInTheDocument()
    expect(screen.getByLabelText('E-Mail-Adresse (freiwillig)')).toBeInTheDocument()
  })

  it('wechselt beim Anlegen die Kundenart und verwirft die getippte Nummer (AC-7)', async () => {
    mocks.anlegen.mockResolvedValue({ ok: true, kundeId: 'k2', pruefung: null })
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    eintragen('USt-IdNr. (freiwillig)', 'DE123456789')

    fireEvent.click(screen.getByRole('radio', { name: 'Privatperson' }))
    expect(screen.queryByLabelText(/USt-IdNr/)).not.toBeInTheDocument()
    eintragen('Vor- und Nachname', 'Erika Mustermann')
    eintragen('Straße und Hausnummer', 'Weg 1')
    eintragen('PLZ', '50667')
    eintragen('Ort', 'Köln')
    await absenden()

    await waitFor(() => expect(mocks.anlegen).toHaveBeenCalled())
    expect(mocks.anlegen).toHaveBeenCalledWith(
      expect.objectContaining({ kundenart: 'privatperson', ust_idnr: '' }),
    )
  })

  it('zeigt beim Ändern die Kundenart nur an und ruft „ändern“ auf (AC-10)', async () => {
    mocks.aendern.mockResolvedValue({ ok: true, kundeId: 'k3', pruefung: null })
    render(
      <KundenFormular
        kundeId="k3"
        anfang={{ ...LEERER_KUNDE, name: 'Alt GmbH', strasse: 'Weg 2', plz: '50667', ort: 'Köln' }}
      />,
    )
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.getByText('Die Kundenart lässt sich nicht mehr ändern.')).toBeInTheDocument()

    eintragen('Firmenname', 'Neu GmbH')
    await absenden()

    await waitFor(() => expect(mocks.aendern).toHaveBeenCalledWith('k3', expect.objectContaining({ name: 'Neu GmbH' })))
    expect(mocks.anlegen).not.toHaveBeenCalled()
    expect(mocks.push).toHaveBeenCalledWith('/kunden/k3')
  })

  it('führt „Abbrechen“ ohne Speichern zur Liste bzw. zum Kunden', () => {
    const { unmount } = render(<KundenFormular anfang={LEERER_KUNDE} />)
    expect(screen.getByRole('link', { name: 'Abbrechen' })).toHaveAttribute('href', '/kunden')
    unmount()
    render(<KundenFormular anfang={LEERER_KUNDE} kundeId="k9" />)
    expect(screen.getByRole('link', { name: 'Abbrechen' })).toHaveAttribute('href', '/kunden/k9')
    expect(mocks.anlegen).not.toHaveBeenCalled()
    expect(mocks.aendern).not.toHaveBeenCalled()
  })

  it('weist auf eine abgelehnte Prüfung hin, der Kunde ist trotzdem gespeichert (AC-21)', async () => {
    mocks.anlegen.mockResolvedValue({ ok: true, kundeId: 'k4', pruefung: { art: 'gedrosselt' } })
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await absenden()

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden/k4'))
    expect(mocks.warnung).toHaveBeenCalledWith('Zu viele Prüfungen, bitte in einer Minute erneut versuchen.')
  })

  it('weist darauf hin, dass die Prüfung nicht abgeschlossen werden konnte, der Kunde ist gespeichert (BUG-3)', async () => {
    mocks.anlegen.mockResolvedValue({ ok: true, kundeId: 'k5', pruefung: { art: 'nicht_abgeschlossen' } })
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await absenden()

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden/k5'))
    expect(mocks.erfolg).toHaveBeenCalledWith('Kunde gespeichert.')
    expect(mocks.warnung).toHaveBeenCalledWith(
      'Die USt-IdNr. ließ sich nicht prüfen. Bitte auf der Kundenseite erneut prüfen.',
    )
    expect(screen.queryByText(/Dienst ist gerade nicht erreichbar/)).not.toBeInTheDocument()
  })

  // BUG-16: Wurde der Kunde während der Prüfung gelöscht, führt „gespeichert“ auf eine Seite, die es nicht mehr gibt.
  it('bleibt auf dem Formular und meldet einen während der Prüfung gelöschten Kunden (BUG-16, EC-3)', async () => {
    mocks.anlegen.mockResolvedValue({ ok: true, kundeId: 'k6', pruefung: { art: 'kunde_fehlt' } })
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await absenden()

    expect(await screen.findByRole('alert')).toHaveTextContent('Dieser Kunde existiert nicht mehr.')
    expect(mocks.push).not.toHaveBeenCalled()
    expect(mocks.erfolg).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
  })

  // BUG-18: „Dieser Kunde existiert nicht mehr“ ist endgültig; ein neuer Versuch kann nicht gelingen.
  it('meldet beim Ändern einen gelöschten Kunden ohne „Erneut versuchen“ (BUG-18, EC-3)', async () => {
    mocks.aendern.mockResolvedValue({ ok: false, code: 'kunde_nicht_gefunden', meldung: 'Dieser Kunde existiert nicht mehr.' })
    render(<KundenFormular kundeId="k3" anfang={{ ...LEERER_KUNDE, name: 'Alt GmbH', strasse: 'Weg 2', plz: '50667', ort: 'Köln' }} />)
    await absenden()

    expect(await screen.findByRole('alert')).toHaveTextContent('Dieser Kunde existiert nicht mehr.')
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  // BUG-17: Die Meldung gehört zu einem Versuch; ein neuer Versuch räumt sie weg, bevor das Ergebnis kommt.
  it('räumt die Meldung „Kunde existiert nicht mehr“ beim nächsten Absenden weg (BUG-17)', async () => {
    mocks.aendern
      .mockResolvedValueOnce({ ok: true, kundeId: 'k3', pruefung: { art: 'kunde_fehlt' } })
      .mockResolvedValueOnce({ ok: true, kundeId: 'k3', pruefung: null })
    render(<KundenFormular kundeId="k3" anfang={{ ...LEERER_KUNDE, name: 'Alt GmbH', strasse: 'Weg 2', plz: '50667', ort: 'Köln' }} />)
    await absenden()
    expect(await screen.findByRole('alert')).toHaveTextContent('Dieser Kunde existiert nicht mehr.')

    await absenden()
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden/k3'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('zeigt Feldfehler des Servers an den Feldern (AC-8)', async () => {
    mocks.anlegen.mockResolvedValue({
      ok: false,
      code: 'eingabe_ungueltig',
      meldung: 'Bitte die markierten Felder prüfen.',
      feldfehler: { plz: 'Die PLZ hat 5 Ziffern.' },
    })
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await absenden()

    expect(await screen.findByText('Die PLZ hat 5 Ziffern.')).toBeInTheDocument()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('zeigt bei einem Dienstfehler „Erneut versuchen“ und bleibt auf der Seite', async () => {
    mocks.anlegen.mockRejectedValue(new Error('kaputt'))
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await absenden()

    expect(await screen.findByText(/Der Dienst ist gerade nicht erreichbar/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeEnabled()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('reicht die Weiterleitung bei abgelaufener Sitzung weiter (EC-6)', async () => {
    mocks.anlegen.mockRejectedValue(new Error('NEXT_REDIRECT'))
    const fehler = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await expect(absenden()).rejects.toThrow('NEXT_REDIRECT')
    expect(screen.queryByText(/Der Dienst ist gerade nicht erreichbar/)).not.toBeInTheDocument()
    fehler.mockRestore()
  })

  it('sperrt den Knopf, solange gespeichert und geprüft wird (AC-17)', async () => {
    let fertig: (wert: unknown) => void = () => {}
    mocks.anlegen.mockReturnValue(new Promise((aufloesen) => (fertig = aufloesen)))
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    eintragen('USt-IdNr. (freiwillig)', 'DE123456789')
    await absenden()

    const knopf = await screen.findByRole('button', { name: 'Speichere und prüfe …' })
    expect(knopf).toBeDisabled()

    await act(async () => fertig({ ok: true, kundeId: 'k5', pruefung: null }))
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden/k5'))
  })

  it('schreibt ohne Nummer nur „Speichere …“ (AC-17)', async () => {
    mocks.anlegen.mockReturnValue(new Promise(() => {}))
    render(<KundenFormular anfang={LEERER_KUNDE} />)
    ausfuellen()
    await absenden()
    expect(await screen.findByRole('button', { name: 'Speichere …' })).toBeDisabled()
  })
})
