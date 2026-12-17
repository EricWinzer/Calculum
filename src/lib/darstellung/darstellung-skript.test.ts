import { DARSTELLUNG_SCHLUESSEL } from './darstellung.rules'
import { DARSTELLUNG_SKRIPT } from './darstellung-skript'

function geraet(dunkel: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: dunkel }) as unknown as typeof window.matchMedia
}
// Eigener Speicher: Die Testumgebung stellt kein verlässliches localStorage bereit.
function speicherBereitstellen() {
  const daten = new Map<string, string>()
  const speicher = {
    getItem: vi.fn((schluessel: string) => daten.get(schluessel) ?? null),
    setItem: (schluessel: string, wert: string) => void daten.set(schluessel, wert),
  }
  vi.stubGlobal('localStorage', speicher)
  return speicher
}
const ausfuehren = () => new Function(DARSTELLUNG_SKRIPT)()
const istDunkel = () => document.documentElement.classList.contains('dark')

describe('Darstellungs-Skript', () => {
  let speicher: ReturnType<typeof speicherBereitstellen>
  beforeEach(() => {
    speicher = speicherBereitstellen()
    document.documentElement.className = ''
  })
  afterEach(() => vi.unstubAllGlobals())

  it('setzt „dark“ bei gespeicherter Wahl „dunkel“, auch wenn das Gerät hell ist (AC-13)', () => {
    geraet(false)
    speicher.setItem(DARSTELLUNG_SCHLUESSEL, 'dunkel')
    ausfuehren()
    expect(istDunkel()).toBe(true)
  })

  it('setzt „dark“ nicht bei „hell“, auch wenn das Gerät dunkel ist (AC-13)', () => {
    geraet(true)
    speicher.setItem(DARSTELLUNG_SCHLUESSEL, 'hell')
    ausfuehren()
    expect(istDunkel()).toBe(false)
  })

  it('folgt ohne Wahl dem Gerät (AC-12)', () => {
    geraet(true)
    ausfuehren()
    expect(istDunkel()).toBe(true)
  })

  it('behandelt einen unbekannten Wert wie „system“', () => {
    geraet(false)
    speicher.setItem(DARSTELLUNG_SCHLUESSEL, 'blau')
    ausfuehren()
    expect(istDunkel()).toBe(false)
  })

  it('entfernt „dark“ wieder, wenn die Wahl hell ist', () => {
    geraet(false)
    document.documentElement.classList.add('dark')
    speicher.setItem(DARSTELLUNG_SCHLUESSEL, 'hell')
    ausfuehren()
    expect(istDunkel()).toBe(false)
  })

  it('folgt bei gesperrtem Speicher dem Gerät und wirft nicht (EC-6)', () => {
    geraet(true)
    speicher.getItem.mockImplementation(() => {
      throw new DOMException('gesperrt', 'SecurityError')
    })
    expect(ausfuehren).not.toThrow()
    expect(istDunkel()).toBe(true)
  })
})
