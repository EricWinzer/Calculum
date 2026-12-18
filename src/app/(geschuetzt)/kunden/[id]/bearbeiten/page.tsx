import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { kundeLaden } from '@/features/kunden/kunden.data'
import { fuersFormular } from '@/features/kunden/kunden.rules'
import { KundenFormular } from '@/features/kunden/kunden-formular'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'

export const metadata: Metadata = { title: 'Kunde bearbeiten' }

export default async function KundeBearbeitenSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Fremde oder unbekannte Kunden gibt es für diesen Nutzer nicht: „Seite nicht gefunden“ (AC-26).
  const kunde = await kundeLaden(id)
  if (!kunde) notFound()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf titel="Kunde bearbeiten" beschreibung={kunde.name} />
      <KundenFormular kundeId={kunde.id} anfang={fuersFormular(kunde)} />
    </div>
  )
}
