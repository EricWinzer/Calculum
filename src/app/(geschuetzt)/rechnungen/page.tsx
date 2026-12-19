import type { Metadata } from 'next'
import Link from 'next/link'
import { PlusIcon } from 'lucide-react'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { buttonVariants } from '@/components/ui/button'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { RechnungenListe } from '@/features/rechnungen/rechnungen-liste'
import { rechnungenListe } from '@/features/rechnungen/rechnungen.data'

export const metadata: Metadata = { title: 'Rechnungen' }

export default async function RechnungenSeite() {
  // Die Datenfunktion prüft die Anmeldung: ohne Sitzung führt sie zur Anmeldeseite.
  const { rechnungen, gekuerzt } = await rechnungenListe()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf
        titel="Rechnungen"
        beschreibung="Rechnungen schreiben, ansehen und drucken."
        // Ohne Rechnungen trägt der leere Zustand die Aktion; so steht sie nicht doppelt da (AC-1).
        aktion={
          rechnungen.length > 0 && (
            <Link href="/rechnungen/neu" className={buttonVariants()}>
              <PlusIcon aria-hidden />
              Rechnung schreiben
            </Link>
          )
        }
      />
      <RechnungenListe rechnungen={rechnungen} gekuerzt={gekuerzt} />
    </div>
  )
}
