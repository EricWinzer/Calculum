'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { UsersIcon } from 'lucide-react'
import { LeererZustand } from '@/components/rahmen/leerer-zustand'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { aktuellerStatus, filtereKunden, KUNDENART_TEXT, sortiereKunden } from './kunden.rules'
import type { KundeInListe } from './kunden.data'
import { UstIdnrStatus } from './ustidnr-status'

// Alle Kunden sind geladen; Sortierung und Suche laufen im Browser (design.md → Annahme Listengröße).
export function KundenListe({ kunden }: { kunden: KundeInListe[] }) {
  const [suche, setSuche] = useState('')
  const sortiert = useMemo(() => sortiereKunden(kunden), [kunden])
  const sichtbar = useMemo(() => filtereKunden(sortiert, suche), [sortiert, suche])

  if (kunden.length === 0) {
    return (
      <LeererZustand
        symbol={UsersIcon}
        text="Es sind noch keine Kunden angelegt."
        aktion={
          <Link href="/kunden/neu" className={buttonVariants()}>
            Kunde anlegen
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Input
        type="search"
        aria-label="Kunden suchen"
        placeholder="Nach Name oder Ort suchen"
        value={suche}
        onChange={(ereignis) => setSuche(ereignis.target.value)}
        className="h-9 max-w-sm"
      />
      {sichtbar.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Kein Kunde gefunden.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Ort</TableHead>
              <TableHead>Kundenart</TableHead>
              <TableHead>USt-IdNr.</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sichtbar.map((kunde) => (
              <TableRow key={kunde.id} className="relative">
                <TableCell className="max-w-64 truncate font-medium">
                  {/* Der Link überdeckt die ganze Zeile: Klick irgendwo in der Zeile öffnet den Kunden. */}
                  <Link href={`/kunden/${kunde.id}`} title={kunde.name} className="after:absolute after:inset-0">
                    {kunde.name}
                  </Link>
                </TableCell>
                <TableCell className="max-w-48 truncate" title={kunde.ort}>
                  {kunde.ort}
                </TableCell>
                <TableCell>{KUNDENART_TEXT[kunde.kundenart]}</TableCell>
                <TableCell>
                  <UstIdnrStatus status={aktuellerStatus(kunde.ust_idnr, kunde.pruefungen).status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
