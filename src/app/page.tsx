import { redirect } from 'next/navigation'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

// Startseite: angemeldet geht es zu den Rechnungen, sonst leitet zugang.ts zur Anmeldung.
export default async function Start() {
  await angemeldetenNutzerHolen()
  redirect('/rechnungen')
}
