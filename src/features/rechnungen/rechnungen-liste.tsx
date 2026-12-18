import Link from 'next/link'
import type { ReactNode } from 'react'
import { FileTextIcon } from 'lucide-react'
import { LeererZustand } from '@/components/rahmen/leerer-zustand'
import { buttonVariants } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { centAusDb, datumAnzeige, euroAnzeige, type RechnungInListe } from './rechnung.rules'

// Der Link füllt die Zelle. Die Zelle schneidet Überlauf ab (truncate) und der Fokusring der Seite steht
// außerhalb des Links: Ohne den inneren Versatz (mit ! gegen die Regel in globals.css) wäre er abgeschnitten.
const ZELLENLINK = 'block p-2 focus-visible:-outline-offset-2!'

// Weitere Links derselben Zeile: nur für die Maus, nicht in der Tab-Reihenfolge. Der Inhalt bleibt für
// Vorlesen sichtbar (kein aria-hidden): Kunde, Datum und Betrag stehen sonst nirgends in der Zeile.
function ZeilenLink({ rechnungId, titel, klasse, children }: { rechnungId: string; titel?: string; klasse?: string; children: ReactNode }) {
  return (
    <Link href={`/rechnungen/${rechnungId}`} title={titel} tabIndex={-1} className={`${ZELLENLINK} ${klasse ?? ''}`}>
      {children}
    </Link>
  )
}

// Server-Komponente ohne Interaktion: Die Datenschicht liefert die Rechnungen schon „neueste zuerst“ und
// höchstens 500 davon; „gekuerzt“ sagt, ob es mehr gibt (design.md → Entscheidungen 18 und 19).
export function RechnungenListe({ rechnungen, gekuerzt }: { rechnungen: RechnungInListe[]; gekuerzt: boolean }) {
  if (rechnungen.length === 0) {
    return (
      <LeererZustand
        symbol={FileTextIcon}
        text="Es sind noch keine Rechnungen geschrieben."
        aktion={
          <Link href="/rechnungen/neu" className={buttonVariants()}>
            Rechnung schreiben
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Rechnungsnummer</TableHead>
            <TableHead>Kunde</TableHead>
            <TableHead>Rechnungsdatum</TableHead>
            <TableHead className="text-right">Brutto</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rechnungen.map((rechnung) => (
            <TableRow key={rechnung.id}>
              {/* Jede Zelle trägt ihren eigenen Link: Klick irgendwo in der Zeile öffnet die Rechnung, ganz ohne
                  Positionierung (ein überlagernder Link brauchte die Zeile als Bezugsrahmen, Safari liefert den nicht). */}
              <TableCell className="p-0 font-mono">
                <Link href={`/rechnungen/${rechnung.id}`} className={ZELLENLINK}>
                  {rechnung.rechnungsnummer}
                </Link>
              </TableCell>
              {/* Name aus der Kopie auf der Rechnung, nicht vom aktuellen Kunden (design.md → Entscheidung 20).
                  Lange Namen ohne Leerzeichen werden mit „…“ gekürzt und stehen vollständig im Tooltip (EC-8). */}
              <TableCell className="max-w-64 truncate p-0">
                <ZeilenLink rechnungId={rechnung.id} titel={rechnung.empfaenger_name} klasse="truncate">
                  {rechnung.empfaenger_name}
                </ZeilenLink>
              </TableCell>
              <TableCell className="p-0">
                <ZeilenLink rechnungId={rechnung.id}>{datumAnzeige(rechnung.rechnungsdatum)}</ZeilenLink>
              </TableCell>
              <TableCell className="p-0 text-right tabular-nums">
                <ZeilenLink rechnungId={rechnung.id}>{euroAnzeige(centAusDb(rechnung.bruttosumme))}</ZeilenLink>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {gekuerzt && <p className="text-xs text-muted-foreground">Es werden die neuesten 500 Rechnungen angezeigt.</p>}
    </div>
  )
}
