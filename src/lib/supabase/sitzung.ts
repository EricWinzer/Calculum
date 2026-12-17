// Sitzung für den Proxy auffrischen und gemeinsame Regeln für Supabase-Aufrufe.
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Ein pausiertes Projekt soll eine Meldung zeigen statt zu hängen (EC-3).
const ZEITLIMIT_MS = 10_000

export function fetchMitZeitlimit(eingabe: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const zeitlimit = AbortSignal.timeout(ZEITLIMIT_MS)
  const signal = init?.signal ? AbortSignal.any([init.signal, zeitlimit]) : zeitlimit
  return fetch(eingabe, { ...init, signal })
}

// Liegt der Fehler am Dienst (nicht erreichbar, Zeitlimit, Serverfehler) und nicht an der Anfrage?
export function istDienstfehler(fehler: { name?: string; status?: number }): boolean {
  if (fehler.name === 'AuthRetryableFetchError' || fehler.name === 'AuthUnknownError') return true
  return fehler.status === 0 || (fehler.status ?? 0) >= 500
}

// angemeldet ist null, wenn sich das gerade nicht klären lässt.
export async function sitzungAuffrischen(
  request: NextRequest,
): Promise<{ antwort: NextResponse; angemeldet: boolean | null }> {
  let antwort = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: fetchMitZeitlimit },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          antwort = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => antwort.cookies.set(name, value, options))
          Object.entries(headers ?? {}).forEach(([name, value]) => antwort.headers.set(name, value))
        },
      },
    },
  )

  const { data, error } = await supabase.auth.getClaims()
  if (data?.claims) return { antwort, angemeldet: true }
  if (error && istDienstfehler(error)) return { antwort, angemeldet: null }
  return { antwort, angemeldet: false }
}
