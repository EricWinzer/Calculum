import { Skeleton } from '@/components/ui/skeleton'

// Ladeanzeige in der Form des Kundenformulars (kunden-formular.tsx): schmal wie das Formular, Kopf, drei Gruppen
// ohne Karten (Kundenart, Name und Anschrift, Weitere Angaben) und die Knopfzeile.
export default function KundeBearbeitenLaden() {
  return (
    <div className="flex max-w-2xl flex-col gap-8" role="status" aria-label="Formular wird geladen">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-28" />
        <div className="flex gap-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-32" />
        </div>
      </div>
      <div className="flex flex-col gap-5">
        <Skeleton className="h-5 w-44" />
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-5">
        <Skeleton className="h-5 w-40" />
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-28" />
      </div>
    </div>
  )
}
