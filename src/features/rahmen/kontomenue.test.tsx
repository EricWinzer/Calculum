import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Kontomenue } from './kontomenue'
import { DarstellungAnbieter } from '@/lib/darstellung/darstellung'

const abmelden = vi.fn()
const toastError = vi.fn()
vi.mock('server-only', () => ({}))
vi.mock('@/features/konto/konto.actions', () => ({ abmelden: () => abmelden() }))
vi.mock('sonner', () => ({ toast: { error: (meldung: string) => toastError(meldung) } }))
vi.mock('next/navigation', () => ({
  unstable_rethrow: (fehler: unknown) => {
    if (fehler instanceof Error && fehler.message.startsWith('REDIRECT')) throw fehler
  },
}))

const EMAIL = 'eine.sehr.lange.adresse@beispiel-firma.example'

// Ohne user-event: ein Klick besteht aus Zeiger- und Mausereignissen, die das Menü auswertet.
const nutzer = {
  click: async (element: Element) => {
    await act(async () => {
      fireEvent.pointerDown(element)
      fireEvent.mouseDown(element)
      fireEvent.pointerUp(element)
      fireEvent.mouseUp(element)
      fireEvent.click(element)
    })
  },
}

async function menueOeffnen() {
  render(
    <DarstellungAnbieter>
      <Kontomenue email={EMAIL} />
    </DarstellungAnbieter>,
  )
  await nutzer.click(screen.getByRole('button', { name: new RegExp(EMAIL) }))
  return nutzer
}

describe('Kontomenü', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const daten = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => daten.get(k) ?? null,
      setItem: (k: string, v: string) => void daten.set(k, v),
    })
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia
  })
  afterEach(() => vi.unstubAllGlobals())

  it('zeigt E-Mail, Darstellung mit aktiver Wahl und Abmelden (AC-10)', async () => {
    await menueOeffnen()
    expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: 'Hell' })).not.toBeChecked()
    expect(screen.getByRole('menuitemradio', { name: 'Dunkel' })).not.toBeChecked()
    expect(screen.getByRole('menuitem', { name: 'Abmelden' })).toBeInTheDocument()
  })

  it('kürzt die lange E-Mail-Adresse und zeigt sie voll als Titel (EC-5)', async () => {
    await menueOeffnen()
    const knopf = screen.getByRole('button', { name: new RegExp(EMAIL) })
    expect(knopf).toHaveAttribute('title', EMAIL)
    expect(knopf.querySelector('.truncate')).not.toBeNull()
  })

  it('wechselt die Darstellung über das Menü (AC-10)', async () => {
    const nutzer = await menueOeffnen()
    await nutzer.click(screen.getByRole('menuitemradio', { name: 'Dunkel' }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('ruft Abmelden auf, und läuft es noch, geschieht bei erneutem Wählen nichts zusätzlich (AC-11, EC-7)', async () => {
    abmelden.mockReturnValue(new Promise(() => {})) // läuft und endet nicht
    await menueOeffnen()
    // Zwei schnelle Klicks hintereinander, noch bevor die Oberfläche neu gezeichnet wird.
    const eintrag = screen.getByRole('menuitem', { name: 'Abmelden' })
    await act(async () => {
      fireEvent.click(eintrag)
      fireEvent.click(eintrag)
    })
    expect(abmelden).toHaveBeenCalledTimes(1)
  })

  it('zeigt bei scheiterndem Abmelden die Meldung als Toast (EC-7)', async () => {
    abmelden.mockResolvedValue({ meldung: 'Der Dienst ist gerade nicht erreichbar.' })
    const nutzer = await menueOeffnen()
    await nutzer.click(screen.getByRole('menuitem', { name: 'Abmelden' }))
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Der Dienst ist gerade nicht erreichbar.'))
  })

  it('zeigt die Dienstmeldung, wenn die Action wirft (EC-7)', async () => {
    abmelden.mockRejectedValue(new Error('Netz weg'))
    const nutzer = await menueOeffnen()
    await nutzer.click(screen.getByRole('menuitem', { name: 'Abmelden' }))
    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(1))
    expect(toastError.mock.calls[0][0]).toMatch(/nicht erreichbar/)
  })
})
