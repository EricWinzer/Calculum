import 'server-only'
import { angemeldetenNutzerHolen, DienstNichtErreichbar } from '@/lib/auth/zugang'
import { createClient } from '@/lib/supabase/server'
import type { Firmendaten } from './firmendaten.schema'

const SPALTEN =
  'firmenname, strasse, plz, ort, land, steuernummer, ust_idnr, iban, bic, bankname, telefon, kontakt_email, fusszeile'

export type FirmendatenStand = Record<keyof Firmendaten, string | null>

function ablehnen(aktion: string, status: number, code?: string): never {
  console.error(`[firmendaten] ${aktion} fehlgeschlagen:`, code, status)
  if (status === 0 || status >= 500) throw new DienstNichtErreichbar()
  throw new Error(`Firmendaten ${aktion} fehlgeschlagen`)
}

// Beide Funktionen arbeiten mit der Sitzung des Nutzers; Row Level Security gilt zusätzlich.
export async function firmendatenLaden(): Promise<FirmendatenStand> {
  const nutzer = await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { data, error, status } = await supabase
    .from('firmendaten')
    .select(SPALTEN)
    .eq('konto_id', nutzer.id)
    .single()
  if (error) ablehnen('Laden', status, error.code)
  return data as FirmendatenStand
}

export async function firmendatenSpeichern(daten: Firmendaten): Promise<void> {
  const nutzer = await angemeldetenNutzerHolen()
  const supabase = await createClient()
  const { error, status } = await supabase
    .from('firmendaten')
    .update(daten)
    .eq('konto_id', nutzer.id)
    .select('konto_id')
    .single()
  if (error) ablehnen('Speichern', status, error.code)
}
