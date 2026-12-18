import { Skeleton } from '@/components/ui/skeleton'

// Ladeanzeige einer Rechnung: Seitenkopf mit Aktion und das Blatt in A4-Breite.
export default function RechnungLaden() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Rechnung wird geladen">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-56 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <Skeleton className="mx-auto h-[36rem] w-full max-w-[210mm]" />
    </div>
  )
}
