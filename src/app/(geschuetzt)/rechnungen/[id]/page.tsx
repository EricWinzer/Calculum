import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PrinterIcon } from 'lucide-react'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { buttonVariants } from '@/components/ui/button'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { RechnungDokument } from '@/features/rechnungen/rechnung-dokument'
import { rechnungLaden } from '@/features/rechnungen/rechnungen.data'

export const metadata: Metadata = { title: 'Rechnung' }

export default async function RechnungSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Fremde, unbekannte und ungültige Kennungen sehen gleich aus: „Seite nicht gefunden“ (AC-12).
  const rechnung = await rechnungLaden(id)
  if (!rechnung) notFound()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      {/* Bewusst ohne „Bearbeiten“ und „Löschen“: Eine ausgestellte Rechnung ist fest (AC-9). */}
      <Seitenkopf
        titel={`Rechnung ${rechnung.rechnungsnummer}`}
        beschreibung="Ausgestellte Rechnungen lassen sich nicht mehr ändern oder löschen."
        aktion={
          <Link href={`/rechnungen/${rechnung.id}/druck`} className={buttonVariants()}>
            <PrinterIcon aria-hidden />
            Drucken
          </Link>
        }
      />
      <RechnungDokument rechnung={rechnung} />
    </div>
  )
}
