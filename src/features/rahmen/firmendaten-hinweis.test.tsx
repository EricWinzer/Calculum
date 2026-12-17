import { render, screen } from '@testing-library/react'
import { FirmendatenHinweisInhalt } from './firmendaten-hinweis'

const firmendatenLaden = vi.fn()
vi.mock('server-only', () => ({}))
vi.mock('@/features/firmendaten/firmendaten.data', () => ({ firmendatenLaden: () => firmendatenLaden() }))
vi.mock('@/features/firmendaten/firmendaten.rules', () => ({
  fehlendePflichtangaben: (stand: { fehlt: string[] }) => stand.fehlt,
}))
vi.mock('next/navigation', () => ({
  unstable_rethrow: (fehler: unknown) => {
    if (fehler instanceof Error && fehler.message.startsWith('REDIRECT')) throw fehler
  },
}))

async function zeigen() {
  const inhalt = await FirmendatenHinweisInhalt()
  return render(<>{inhalt}</>)
}

describe('Hinweisleiste', () => {
  beforeEach(() => vi.clearAllMocks())

  it('zeigt Text und Link, wenn Pflichtangaben fehlen (AC-7)', async () => {
    firmendatenLaden.mockResolvedValue({ fehlt: ['Firmenname'] })
    await zeigen()
    expect(screen.getByText(/Firmendaten vervollständigen, um Rechnungen auszustellen/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zu den Firmendaten' })).toHaveAttribute('href', '/firmendaten')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('zeigt nichts, wenn die Firmendaten vollständig sind (AC-8)', async () => {
    firmendatenLaden.mockResolvedValue({ fehlt: [] })
    const { container } = await zeigen()
    expect(container).toBeEmptyDOMElement()
  })

  it('zeigt nichts, wenn die Firmendaten nicht ladbar sind (EC-2)', async () => {
    firmendatenLaden.mockRejectedValue(new Error('Dienst nicht erreichbar'))
    const { container } = await zeigen()
    expect(container).toBeEmptyDOMElement()
  })

  it('reicht eine Weiterleitung zur Anmeldung durch (EC-2)', async () => {
    firmendatenLaden.mockRejectedValue(new Error('REDIRECT /anmelden'))
    await expect(FirmendatenHinweisInhalt()).rejects.toThrow('REDIRECT /anmelden')
  })
})
