import { Skeleton } from '@/components/ui/skeleton'

// Ladeanzeige in der Form des Kundenformulars: Kopf und zwei Karten.
export default function KundeBearbeitenLaden() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Formular wird geladen">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
