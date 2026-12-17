import { NextResponse, type NextRequest } from 'next/server'
import { sitzungAuffrischen } from '@/lib/supabase/sitzung'

const OEFFENTLICH = new Set(['/anmelden', '/registrieren'])

export async function proxy(request: NextRequest) {
  const { antwort, angemeldet } = await sitzungAuffrischen(request)

  // Aufrufe von Server Actions nicht umleiten: eine Umleitung an dieser Stelle kann der Browser
  // nicht verarbeiten. Jede geschützte Action prüft die Anmeldung selbst und leitet dann weiter.
  if (request.method === 'POST' && request.headers.has('next-action')) return antwort

  const oeffentlich = OEFFENTLICH.has(request.nextUrl.pathname)
  if (angemeldet === false && !oeffentlich) return umleiten(request, antwort, '/anmelden')
  if (angemeldet === true && oeffentlich) return umleiten(request, antwort, '/')
  return antwort
}

// Aufgefrischte oder gelöschte Sitzungs-Cookies müssen auch die Umleitung mitnehmen.
function umleiten(request: NextRequest, antwort: NextResponse, pfad: string) {
  const umleitung = NextResponse.redirect(new URL(pfad, request.url))
  antwort.cookies.getAll().forEach((cookie) => umleitung.cookies.set(cookie))
  return umleitung
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
