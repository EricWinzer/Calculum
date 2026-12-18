import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { InfoIcon, PencilIcon } from 'lucide-react'
import { Seitenkopf } from '@/components/rahmen/seitenkopf'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { andereKundenMitNummer, kundeLaden, pruefungenLaden } from '@/features/kunden/kunden.data'
import { KUNDENART_TEXT } from '@/features/kunden/kunden.rules'
import { KundeLoeschenDialog } from '@/features/kunden/kunde-loeschen-dialog'
import { Pruefverlauf } from '@/features/kunden/pruefverlauf'
import { UstIdnrKarte } from '@/features/kunden/ustidnr-karte'
import { FirmendatenHinweis } from '@/features/rahmen/firmendaten-hinweis'
import { LAENDER } from '@/lib/formate/laender.rules'

export const metadata: Metadata = { title: 'Kunde' }

export default async function KundeSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Fremde oder unbekannte Kunden gibt es für diesen Nutzer nicht: „Seite nicht gefunden“ (AC-26).
  const kunde = await kundeLaden(id)
  if (!kunde) notFound()

  const istUnternehmen = kunde.kundenart === 'unternehmen'
  const [pruefungen, doppelte] = await Promise.all([
    istUnternehmen ? pruefungenLaden(id) : [],
    kunde.ust_idnr ? andereKundenMitNummer(id, kunde.ust_idnr) : [],
  ])
  const land = LAENDER.find(({ code }) => code === kunde.land)?.name ?? kunde.land

  return (
    <div className="flex flex-col gap-8">
      <FirmendatenHinweis />
      <Seitenkopf
        titel={kunde.name}
        beschreibung={KUNDENART_TEXT[kunde.kundenart]}
        aktion={
          <div className="flex flex-wrap gap-2">
            <Link href={`/kunden/${kunde.id}/bearbeiten`} className={buttonVariants({ variant: 'outline' })}>
              <PencilIcon aria-hidden />
              Bearbeiten
            </Link>
            <KundeLoeschenDialog kundeId={kunde.id} name={kunde.name} />
          </div>
        }
      />

      {doppelte.length > 0 && (
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription className="text-foreground [overflow-wrap:anywhere]">
            Diese USt-IdNr. hat auch {doppelte.length === 1 ? 'der Kunde' : 'die Kunden'}: {doppelte.join(', ')}.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Angaben</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
            <dt className="text-muted-foreground">Kundenart</dt>
            <dd>{KUNDENART_TEXT[kunde.kundenart]}</dd>
            <dt className="text-muted-foreground">Name</dt>
            <dd className="[overflow-wrap:anywhere]">{kunde.name}</dd>
            <dt className="text-muted-foreground">Anschrift</dt>
            <dd className="[overflow-wrap:anywhere]">
              {kunde.strasse}
              <br />
              {kunde.plz} {kunde.ort}
              <br />
              {land}
            </dd>
            <dt className="text-muted-foreground">E-Mail</dt>
            <dd className="break-all">{kunde.email ?? 'Keine Angabe'}</dd>
          </dl>
        </CardContent>
      </Card>

      {istUnternehmen && (
        <>
          <UstIdnrKarte kundeId={kunde.id} nummer={kunde.ust_idnr} pruefungen={pruefungen} />
          <Pruefverlauf pruefungen={pruefungen} />
        </>
      )}
    </div>
  )
}
