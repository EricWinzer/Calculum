import type { Metadata } from 'next'
import { FileText } from 'lucide-react'
import { LeererZustand } from '@/components/rahmen/leerer-zustand'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

export const metadata: Metadata = { title: 'Rechnungen' }

// Platzhalter bis zum jeweiligen Feature: nur Titel, Symbol und ein Satz, ohne Knopf.
export default async function RechnungenSeite() {
  await angemeldetenNutzerHolen()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf titel="Rechnungen" beschreibung="Rechnungen schreiben, ausstellen und drucken." />
      <LeererZustand symbol={FileText} text="Rechnungen schreiben ist noch nicht verfügbar." />
    </div>
  )
}
