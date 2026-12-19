import { Skeleton } from '@/components/ui/skeleton'

// Ladeanzeige der Rechnungsliste in Tabellenform: Kopfzeile und einige Zeilen.
export default function RechnungenLaden() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Rechnungen werden geladen">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-full" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  )
}
