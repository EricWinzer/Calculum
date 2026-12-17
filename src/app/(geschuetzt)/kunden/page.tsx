import type { Metadata } from 'next'
import { Users } from 'lucide-react'
import { LeererZustand } from '@/components/rahmen/leerer-zustand'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

export const metadata: Metadata = { title: 'Kunden' }

// Platzhalter bis zum jeweiligen Feature: nur Titel, Symbol und ein Satz, ohne Knopf.
export default async function KundenSeite() {
  await angemeldetenNutzerHolen()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf titel="Kunden" beschreibung="Rechnungsempfänger anlegen und ihre USt-IdNr. prüfen." />
      <LeererZustand symbol={Users} text="Die Kundenverwaltung ist noch nicht verfügbar." />
    </div>
  )
}
