import { Skeleton } from '@/components/ui/skeleton'

// Ladeanzeige in der Form des Formulars (Seitenmuster in docs/app-shell.md): Kopf, Karte „Rechnung“, Karte „Positionen“.
export default function RechnungSchreibenLaden() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-label="Formular wird geladen">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-9 w-40" />
    </div>
  )
}
