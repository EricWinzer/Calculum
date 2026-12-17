'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { istDienstfehler } from '@/lib/supabase/sitzung'
import { versuchAbschliessen, versuchBeginnen } from './anmeldesperre'
import { fehler, gesperrtFehler, type KontoFehler } from './konto.rules'
import { zugangsSchema } from './konto.schema'

type AuthFehler = { name?: string; code?: string; status?: number }

// Protokolliert nur den Fehlercode, nie E-Mail, Passwort oder Token.
function protokollieren(aktion: string, ursache: AuthFehler) {
  console.error(`[konto] ${aktion} fehlgeschlagen:`, ursache.code || ursache.name, ursache.status)
}

function pruefen(eingabe: unknown) {
  const ergebnis = zugangsSchema.safeParse(eingabe)
  if (ergebnis.success) return { daten: ergebnis.data }

  const felder: NonNullable<KontoFehler['feldfehler']> = {}
  for (const { path, message } of ergebnis.error.issues) {
    if (path[0] === 'email' || path[0] === 'passwort') felder[path[0]] ??= message
  }
  // Fehlt nur das Token, liegt es am CAPTCHA und nicht an den Eingaben.
  const nurToken = ergebnis.error.issues.every((i) => i.path[0] === 'captchaToken')
  return {
    ablehnung: nurToken
      ? fehler('captcha_ungueltig')
      : { ...fehler('eingabe_ungueltig'), feldfehler: felder },
  }
}

// Fehler, die weder an den Zugangsdaten noch am Konto liegen.
function allgemeinerFehler(ursache: AuthFehler): KontoFehler | null {
  if (ursache.code === 'captcha_failed') return fehler('captcha_ungueltig')
  if (ursache.status === 429) return fehler('zu_viele_anfragen')
  if (istDienstfehler(ursache)) return fehler('dienst_nicht_erreichbar')
  return null
}

export async function registrieren(eingabe: unknown): Promise<KontoFehler> {
  const { daten, ablehnung } = pruefen(eingabe)
  if (ablehnung) return ablehnung

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: daten.email,
    password: daten.passwort,
    options: { captchaToken: daten.captchaToken },
  })
  if (error) {
    const allgemein = allgemeinerFehler(error)
    if (allgemein) {
      if (allgemein.code === 'dienst_nicht_erreichbar') protokollieren('Registrierung', error)
      return allgemein
    }
    if (error.code === 'weak_password') {
      return {
        ...fehler('eingabe_ungueltig'),
        feldfehler: { passwort: 'Dieses Passwort wird nicht angenommen. Bitte ein anderes wählen.' },
      }
    }
    if (error.code !== 'user_already_exists') protokollieren('Registrierung', error)
    return fehler('registrierung_nicht_moeglich')
  }
  // Ohne Sitzung wäre in Supabase die E-Mail-Bestätigung eingeschaltet (siehe design.md).
  if (!data.session) return fehler('registrierung_nicht_moeglich')

  redirect('/firmendaten')
}

export async function anmelden(eingabe: unknown): Promise<KontoFehler> {
  const { daten, ablehnung } = pruefen(eingabe)
  if (ablehnung) return ablehnung

  const weitergeleitet = (await headers()).get('x-forwarded-for')
  // Nur den letzten Eintrag hängt ein vorgeschalteter Proxy an; alles davor kann der Aufrufer
  // erfinden. Ohne Proxy ist auch er fälschbar (design.md → Ausnahme SEC-04).
  const ip = weitergeleitet?.split(',').at(-1)?.trim() || 'unbekannt'
  const versuch = await versuchBeginnen(daten.email, ip)
  if (!versuch.frei) {
    if (versuch.gesperrtBis === null) return fehler('zu_viele_anfragen')
    return gesperrtFehler(versuch.gesperrtBis, Date.now())
  }

  // Bleibt „neutral“, wenn der Aufruf abbricht: der Versuch zählt dann nicht.
  let ergebnis: 'erfolgreich' | 'fehlgeschlagen' | 'neutral' = 'neutral'
  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: daten.email,
      password: daten.passwort,
      options: { captchaToken: daten.captchaToken },
    })
    if (error) {
      const allgemein = allgemeinerFehler(error)
      if (error.code !== 'invalid_credentials' && error.code !== 'captcha_failed') {
        protokollieren('Anmeldung', error)
      }
      if (allgemein) return allgemein
      ergebnis = 'fehlgeschlagen'
      return fehler('anmeldung_fehlgeschlagen')
    }
    ergebnis = 'erfolgreich'
  } catch (ursache) {
    protokollieren('Anmeldung', ursache as AuthFehler)
    return fehler('dienst_nicht_erreichbar')
  } finally {
    versuchAbschliessen(versuch.kennung, ergebnis)
  }

  redirect('/')
}

export async function abmelden(): Promise<KontoFehler> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) {
    protokollieren('Abmeldung', error)
    return fehler('dienst_nicht_erreichbar')
  }
  redirect('/anmelden')
}
