import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { DruckLeiste } from '@/features/rechnungen/druck-leiste'
import { RechnungDokument } from '@/features/rechnungen/rechnung-dokument'
import { rechnungLaden } from '@/features/rechnungen/rechnungen.data'

type Seitenparameter = { params: Promise<{ id: string }> }

// Titel und Seite brauchen dieselbe Rechnung; so wird sie je Anfrage nur einmal geladen.
const laden = cache(rechnungLaden)

// Der Titel wird beim Speichern als PDF zum Dateinamen, z. B. „Rechnung 20260001 · Calculum“.
export async function generateMetadata({ params }: Seitenparameter): Promise<Metadata> {
  const rechnung = await laden((await params).id)
  return { title: rechnung ? `Rechnung ${rechnung.rechnungsnummer}` : 'Rechnung' }
}

export default async function DruckSeite({ params }: Seitenparameter) {
  const { id } = await params
  // Fremde, unbekannte und ungültige Kennungen sehen gleich aus: „Seite nicht gefunden“ (AC-12).
  const rechnung = await laden(id)
  if (!rechnung) notFound()

  return (
    <>
      <DruckLeiste rechnungId={rechnung.id} />
      <RechnungDokument rechnung={rechnung} />
    </>
  )
}
