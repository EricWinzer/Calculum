import type { Metadata } from 'next'
import Link from 'next/link'
import { PlusIcon } from 'lucide-react'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { buttonVariants } from '@/components/ui/button'
import { kundenListe } from '@/features/kunden/kunden.data'
import { KundenListe } from '@/features/kunden/kunden-liste'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'

export const metadata: Metadata = { title: 'Kunden' }

export default async function KundenSeite() {
  // Die Datenfunktion prüft die Anmeldung: ohne Sitzung führt sie zur Anmeldeseite (AC-25).
  const kunden = await kundenListe()

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf
        titel="Kunden"
        beschreibung="Rechnungsempfänger anlegen und ihre USt-IdNr. prüfen."
        // Ohne Kunden trägt der leere Zustand die Aktion; so steht sie nicht doppelt da.
        aktion={
          kunden.length > 0 && (
            <Link href="/kunden/neu" className={buttonVariants()}>
              <PlusIcon aria-hidden />
              Kunde anlegen
            </Link>
          )
        }
      />
      <KundenListe kunden={kunden} />
    </div>
  )
}
