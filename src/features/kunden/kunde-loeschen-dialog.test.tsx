import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KundeLoeschenDialog } from './kunde-loeschen-dialog'

const mocks = vi.hoisted(() => ({ push: vi.fn(), loeschen: vi.fn(), erfolg: vi.fn() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  unstable_rethrow: (ursache: unknown) => {
    if (ursache instanceof Error && ursache.message === 'NEXT_REDIRECT') throw ursache
  },
}))
vi.mock('sonner', () => ({ toast: { success: mocks.erfolg } }))
vi.mock('./kunden.actions', () => ({ kundeLoeschen: mocks.loeschen }))

// Ohne user-event: ein Klick besteht aus Zeiger- und Mausereignissen, die der Dialog auswertet.
const klicken = async (element: Element) => {
  await act(async () => {
    fireEvent.pointerDown(element)
    fireEvent.mouseDown(element)
    fireEvent.pointerUp(element)
    fireEvent.mouseUp(element)
    fireEvent.click(element)
  })
}

async function dialogOeffnen() {
  render(<KundeLoeschenDialog kundeId="k1" name="Muster GmbH" />)
  await klicken(screen.getByRole('button', { name: 'Löschen' }))
  return screen.findByRole('alertdialog')
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('Kunde löschen', () => {
  it('hält einen langen Namen im Rahmen: feste Spalten und Umbruch an jeder Stelle (BUG-8)', async () => {
    const dialog = await dialogOeffnen()
    expect(dialog.className).toContain('grid-cols-[minmax(0,1fr)]')
    expect(dialog.querySelector('[data-slot="alert-dialog-header"]')?.className).toContain('grid-cols-[minmax(0,1fr)]')
    const beschreibung = dialog.querySelector('[data-slot="alert-dialog-description"]')?.className
    expect(beschreibung).toContain('[overflow-wrap:anywhere]')
    expect(beschreibung).toContain('[word-break:break-word]')
  })

  it('fragt vor dem Löschen nach und nennt den Kunden (AC-13)', async () => {
    const dialog = await dialogOeffnen()
    expect(dialog).toHaveTextContent('Kunde löschen?')
    // Drei Zeilen: „Kunde“, der Name, der Satz zum Prüfverlauf
    const zeilen = [...dialog.querySelectorAll('[data-slot="alert-dialog-description"] > span')].map((z) => z.textContent)
    expect(zeilen).toEqual(['Kunde', 'Muster GmbH', 'und der Prüfverlauf dieses Kunden werden endgültig gelöscht.'])
    expect(mocks.loeschen).not.toHaveBeenCalled()
  })

  it('lässt alles unverändert, wenn der Nutzer abbricht (AC-13)', async () => {
    await dialogOeffnen()
    await klicken(screen.getByRole('button', { name: 'Abbrechen' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(mocks.loeschen).not.toHaveBeenCalled()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('löscht nach der Bestätigung und zeigt danach die Liste (AC-13)', async () => {
    mocks.loeschen.mockResolvedValue({ ok: true })
    const dialog = await dialogOeffnen()
    await klicken(dialog.querySelector('[data-slot="alert-dialog-action"]')!)

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden'))
    expect(mocks.loeschen).toHaveBeenCalledWith('k1')
    expect(mocks.erfolg).toHaveBeenCalledWith('Kunde gelöscht.')
  })

  it('zeigt bei vorhandenen Rechnungen den Grund und sperrt das Löschen (AC-14)', async () => {
    mocks.loeschen.mockResolvedValue({
      ok: false,
      code: 'rechnungen_vorhanden',
      meldung: 'Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.',
    })
    const dialog = await dialogOeffnen()
    const aktion = dialog.querySelector('[data-slot="alert-dialog-action"]')!
    await klicken(aktion)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.',
    )
    expect(aktion).toBeDisabled()
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('sperrt den Knopf, solange gelöscht wird', async () => {
    let fertig: (wert: unknown) => void = () => {}
    mocks.loeschen.mockReturnValue(new Promise((aufloesen) => (fertig = aufloesen)))
    const dialog = await dialogOeffnen()
    await klicken(dialog.querySelector('[data-slot="alert-dialog-action"]')!)

    const knopf = await screen.findByRole('button', { name: 'Lösche …' })
    expect(knopf).toBeDisabled()
    await act(async () => fertig({ ok: true }))
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/kunden'))
  })

  it('meldet einen Dienstfehler und lässt es erneut versuchen', async () => {
    mocks.loeschen.mockRejectedValue(new Error('kaputt'))
    const dialog = await dialogOeffnen()
    const aktion = dialog.querySelector('[data-slot="alert-dialog-action"]')!
    await klicken(aktion)

    expect(await screen.findByRole('alert')).toHaveTextContent('Der Dienst ist gerade nicht erreichbar')
    expect(aktion).toBeEnabled()
  })

  it('reicht die Weiterleitung bei abgelaufener Sitzung weiter (EC-6)', async () => {
    mocks.loeschen.mockRejectedValue(new Error('NEXT_REDIRECT'))
    const fehler = vi.spyOn(console, 'error').mockImplementation(() => {})
    const dialog = await dialogOeffnen()
    await expect(klicken(dialog.querySelector('[data-slot="alert-dialog-action"]')!)).rejects.toThrow('NEXT_REDIRECT')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fehler.mockRestore()
  })
})
