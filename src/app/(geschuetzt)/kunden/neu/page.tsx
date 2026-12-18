import type { Metadata } from 'next'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { LEERER_KUNDE } from '@/features/kunden/kunden.rules'
import { KundenFormular } from '@/features/kunden/kunden-formular'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { angemeldetenNutzerHolen } from '@/lib/auth/zugang'

export const metadata: Metadata = { title: 'Kunde anlegen' }

export default async function KundeAnlegenSeite() {
  await angemeldetenNutzerHolen()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf titel="Kunde anlegen" beschreibung="Ein Unternehmen oder eine Privatperson als Rechnungsempfänger." />
      <KundenFormular anfang={LEERER_KUNDE} />
    </div>
  )
}
