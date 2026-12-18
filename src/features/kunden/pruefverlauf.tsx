import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { GRUND_TEXT, neuesteZuerst, zeitpunktAnzeige, type Pruefung } from './kunden.rules'
import { UstIdnrStatus } from './ustidnr-status'

// Der Verlauf ist ein Nachweis: jeder VIES-Abruf steht darin, auch „Nicht prüfbar“ (AC-22).
export function Pruefverlauf({ pruefungen }: { pruefungen: Pruefung[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Prüfverlauf</CardTitle>
        <CardDescription>Alle Abrufe bei VIES, die neueste Prüfung steht oben.</CardDescription>
      </CardHeader>
      <CardContent>
        {pruefungen.length === 0 ? (
          <p className="text-sm text-muted-foreground">Es wurde noch keine Prüfung abgerufen.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Abgerufen am</TableHead>
                <TableHead>USt-IdNr.</TableHead>
                <TableHead>Ergebnis</TableHead>
                <TableHead>Grund</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {neuesteZuerst(pruefungen).map((p) => (
                <TableRow key={`${p.abgerufen_am}-${p.ust_idnr}`}>
                  <TableCell className="whitespace-nowrap">{zeitpunktAnzeige(p.abgerufen_am)}</TableCell>
                  <TableCell className="font-mono">{p.ust_idnr}</TableCell>
                  <TableCell>
                    <UstIdnrStatus status={p.ergebnis} />
                  </TableCell>
                  <TableCell className="whitespace-normal text-muted-foreground">
                    {p.grund ? GRUND_TEXT[p.grund] : ''}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
