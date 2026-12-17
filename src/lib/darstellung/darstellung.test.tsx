import { act, render, screen } from '@testing-library/react'
import { DARSTELLUNG_SCHLUESSEL } from './darstellung.rules'
import { DarstellungAnbieter, useDarstellung } from './darstellung'

type Hoerer = () => void
let geraetDunkel: boolean
let hoerer: Hoerer[]
let daten: Map<string, string>
let speicher: { getItem: ReturnType<typeof vi.fn>; setItem: ReturnType<typeof vi.fn> }

function Anzeige() {
  const { wahl, darstellung, waehlen } = useDarstellung()
  return (
    <>
      <p data-testid="stand">{`${wahl}/${darstellung}`}</p>
      <button onClick={() => waehlen('dunkel')}>dunkel</button>
      <button onClick={() => waehlen('hell')}>hell</button>
      <button onClick={() => waehlen('system')}>system</button>
    </>
  )
}
const stand = () => screen.getByTestId('stand').textContent
const istDunkel = () => document.documentElement.classList.contains('dark')
const zeigen = () =>
  render(
    <DarstellungAnbieter>
      <Anzeige />
    </DarstellungAnbieter>,
  )

describe('Darstellungs-Anbieter', () => {
  beforeEach(() => {
    geraetDunkel = false
    hoerer = []
    daten = new Map()
    speicher = {
      getItem: vi.fn((k: string) => daten.get(k) ?? null),
      setItem: vi.fn((k: string, v: string) => void daten.set(k, v)),
    }
    vi.stubGlobal('localStorage', speicher)
    window.matchMedia = vi.fn(() => ({
      get matches() {
        return geraetDunkel
      },
      addEventListener: (_: string, h: Hoerer) => hoerer.push(h),
      removeEventListener: (_: string, h: Hoerer) => void (hoerer = hoerer.filter((x) => x !== h)),
    })) as unknown as typeof window.matchMedia
    document.documentElement.className = ''
  })
  afterEach(() => vi.unstubAllGlobals())

  it('folgt ohne Wahl der Geräteeinstellung (AC-12)', () => {
    geraetDunkel = true
    zeigen()
    expect(stand()).toBe('system/dunkel')
    expect(istDunkel()).toBe(true)
  })

  it('liest die gespeicherte Wahl (AC-13)', () => {
    daten.set(DARSTELLUNG_SCHLUESSEL, 'dunkel')
    zeigen()
    expect(stand()).toBe('dunkel/dunkel')
    expect(istDunkel()).toBe(true)
  })

  it('wechselt sofort und speichert die Wahl (AC-13)', () => {
    zeigen()
    act(() => screen.getByText('dunkel').click())
    expect(stand()).toBe('dunkel/dunkel')
    expect(istDunkel()).toBe(true)
    expect(daten.get(DARSTELLUNG_SCHLUESSEL)).toBe('dunkel')
    act(() => screen.getByText('hell').click())
    expect(istDunkel()).toBe(false)
  })

  it('gilt bei gesperrtem Speicher bis zum Neuladen weiter (EC-6)', () => {
    speicher.getItem.mockImplementation(() => {
      throw new DOMException('gesperrt', 'SecurityError')
    })
    speicher.setItem.mockImplementation(() => {
      throw new DOMException('gesperrt', 'SecurityError')
    })
    zeigen()
    expect(stand()).toBe('system/hell')
    act(() => screen.getByText('dunkel').click())
    expect(stand()).toBe('dunkel/dunkel')
    expect(istDunkel()).toBe(true)
  })

  it('folgt bei „System“ einem Wechsel der Geräteeinstellung (AC-12)', () => {
    zeigen()
    expect(istDunkel()).toBe(false)
    geraetDunkel = true
    act(() => hoerer.forEach((h) => h()))
    expect(stand()).toBe('system/dunkel')
    expect(istDunkel()).toBe(true)
  })

  it('ignoriert die Geräteeinstellung bei fester Wahl (AC-13)', () => {
    daten.set(DARSTELLUNG_SCHLUESSEL, 'hell')
    zeigen()
    geraetDunkel = true
    act(() => hoerer.forEach((h) => h()))
    expect(stand()).toBe('hell/hell')
    expect(istDunkel()).toBe(false)
  })
})
