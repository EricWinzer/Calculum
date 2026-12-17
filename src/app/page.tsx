import { redirect } from 'next/navigation'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

// Vorläufig bis PROJ-2: angemeldet geht es zu den Firmendaten.
export default async function Start() {
  await angemeldetenNutzerHolen()
  redirect('/firmendaten')
}
