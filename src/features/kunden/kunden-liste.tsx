'use client'

import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { UsersIcon } from 'lucide-react'
import { LeererZustand } from '@/components/rahmen/leerer-zustand'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { aktuellerStatus, filtereKunden, KUNDENART_TEXT, sortiereKunden } from './kunden.rules'
import type { KundeInListe } from './kunden.data'
import { UstIdnrStatus } from './ustidnr-status'

// Der Link füllt die Zelle. Die Zelle schneidet Überlauf ab (truncate) und der Fokusring der Seite steht
// außerhalb des Links: Ohne den inneren Versatz (mit ! gegen die Regel in globals.css) wäre er abgeschnitten.
const ZELLENLINK = 'block p-2 focus-visible:-outline-offset-2!'

// Weitere Links derselben Zeile: nur für die Maus, nicht in der Tab-Reihenfolge. Der Inhalt bleibt für
// Vorlesen sichtbar (kein aria-hidden): Ort, Kundenart und Status stehen sonst nirgends in der Zeile.
function ZeilenLink({ kundeId, titel, klasse, children }: { kundeId: string; titel?: string; klasse?: string; children: ReactNode }) {
  return (
    <Link href={`/kunden/${kundeId}`} title={titel} tabIndex={-1} className={`${ZELLENLINK} ${klasse ?? ''}`}>
      {children}
    </Link>
  )
}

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
              <TableRow key={kunde.id}>
                {/* Jede Zelle trägt ihren eigenen Link: Klick irgendwo in der Zeile öffnet den Kunden, ganz ohne
                    Positionierung (ein überlagernder Link brauchte die Zeile als Bezugsrahmen, Safari liefert den nicht). */}
                <TableCell className="max-w-64 truncate p-0 font-medium">
                  <Link href={`/kunden/${kunde.id}`} title={kunde.name} className={`${ZELLENLINK} truncate`}>
                    {kunde.name}
                  </Link>
                </TableCell>
                <TableCell className="max-w-48 truncate p-0">
                  <ZeilenLink kundeId={kunde.id} titel={kunde.ort} klasse="truncate">
                    {kunde.ort}
                  </ZeilenLink>
                </TableCell>
                <TableCell className="p-0">
                  <ZeilenLink kundeId={kunde.id}>{KUNDENART_TEXT[kunde.kundenart]}</ZeilenLink>
                </TableCell>
                <TableCell className="p-0">
                  <ZeilenLink kundeId={kunde.id}>
                    <UstIdnrStatus status={aktuellerStatus(kunde.ust_idnr, kunde.pruefungen).status} />
                  </ZeilenLink>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
