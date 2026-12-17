// @vitest-environment node
import { NextRequest, NextResponse } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { proxy } from './proxy'

const sitzungAuffrischen = vi.fn()
vi.mock('@/lib/supabase/sitzung', () => ({
  sitzungAuffrischen: (request: NextRequest) => sitzungAuffrischen(request),
}))

const aufruf = (pfad: string, init?: ConstructorParameters<typeof NextRequest>[1]) =>
  proxy(new NextRequest(`http://localhost:3000${pfad}`, init))
const sitzung = (angemeldet: boolean | null) =>
  sitzungAuffrischen.mockImplementation(async () => ({ antwort: NextResponse.next(), angemeldet }))
const ziel = (antwort: NextResponse) => antwort.headers.get('location')

describe('proxy', () => {
  beforeEach(() => vi.clearAllMocks())

  it('leitet Unangemeldete von geschützten Adressen zur Anmeldung (AC-8)', async () => {
    sitzung(false)
    expect(ziel(await aufruf('/firmendaten'))).toBe('http://localhost:3000/anmelden')
    expect(ziel(await aufruf('/anmelden'))).toBeNull()
  })

  it('leitet Angemeldete von Anmelde- und Registrierseite weg (AC-9)', async () => {
    sitzung(true)
    expect(ziel(await aufruf('/anmelden'))).toBe('http://localhost:3000/')
    expect(ziel(await aufruf('/registrieren'))).toBe('http://localhost:3000/')
    expect(ziel(await aufruf('/firmendaten'))).toBeNull()
  })

  it('leitet nicht um, wenn sich die Anmeldung nicht klären lässt (EC-3)', async () => {
    sitzung(null)
    expect(ziel(await aufruf('/firmendaten'))).toBeNull()
  })

  it('leitet Aufrufe von Server Actions nicht um (EC-5)', async () => {
    sitzung(false)
    const antwort = await aufruf('/firmendaten', { method: 'POST', headers: { 'next-action': 'x' } })
    expect(ziel(antwort)).toBeNull()
  })
})
